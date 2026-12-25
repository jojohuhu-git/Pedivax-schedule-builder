// @vitest-environment happy-dom
// Two things found on 2026-12-25 by checking the app against Washington DOH's
// measles documents (docs/updates/applied/2026-12-25-wa-doh-measles.md):
//
// 1. The rulebook said the 3-month minimum applies "if either dose is the
//    MMRV combination". AAP, CDC and DOH all say it applies only between two
//    MMRV doses; every other pairing is 4 weeks. Too strict a sentence could
//    delay an early second dose during an outbreak.
// 2. The app said nothing about international travel or a local outbreak,
//    the two situations that move measles doses earlier than the plan shows.
//    The note is information beside the plan. It must never move a dose.
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../ui/App.jsx';
import Rulebook from '../ui/Rulebook.jsx';
import { SERIES } from '../data/series.js';
import { SOURCES } from '../data/sources.js';
import { PRODUCTS } from '../data/products.js';
import { buildPlan } from '../logic/plan.js';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});

const offPlan = SERIES.MMR.facts.filter((f) => f.offPlan);

describe('MMR minimum interval — 3 months applies only between two MMRV doses', () => {
  const interval = SERIES.MMR.facts.find((f) => f.offPlan === 'Minimum spacing');

  it('never says one MMRV dose is enough to trigger the 3-month minimum', () => {
    for (const fact of [...SERIES.MMR.facts, ...SERIES.VAR.facts, ...PRODUCTS.flatMap((p) => p.facts)]) {
      expect(fact.claim).not.toMatch(/either dose/i);
    }
  });

  it('says 4 weeks, or 3 months when both doses are MMRV, and quotes a source saying so', () => {
    expect(interval.claim).toMatch(/4 weeks/);
    expect(interval.claim).toMatch(/3 months only when both doses are MMRV/);
    expect(interval.quote).toMatch(/minimum interval between MMRV doses is 3 months/);
  });
});

describe('measles travel and outbreak note', () => {
  it('covers travel, a local outbreak and the spacing both rely on, each sourced to an organization', () => {
    expect(offPlan.map((f) => f.offPlan)).toEqual([
      'International travel',
      'Local outbreak',
      'Minimum spacing',
    ]);
    for (const fact of offPlan) expect(SOURCES[fact.source].tier).toBe('organization');
  });

  it('defers to the health department on doses before 12 months, and says they do not count', () => {
    const { claim, quote } = offPlan.find((f) => f.offPlan === 'Local outbreak');
    expect(claim).toMatch(/follow the state or local health department/);
    expect(claim).toMatch(/does not count toward the 2-dose series/);
    expect(quote).toMatch(/Follow the guidance of your state or local health department/);
  });

  // Owner decision 2026-12-25: the outbreak advice is for any clinic, not one state.
  it('names no single state anywhere in the measles advice', () => {
    for (const fact of offPlan) {
      expect(`${fact.offPlan} ${fact.claim} ${SOURCES[fact.source].label}`).not.toMatch(/washington/i);
    }
    render(<App />);
    expect(screen.getByRole('note', { name: /measles/i })).not.toHaveTextContent(/washington/i);
  });

  it("shows on the plan screen, word for word from the data file, with a link to each source", () => {
    render(<App />);
    const note = screen.getByRole('note', { name: /measles/i });
    for (const fact of offPlan) {
      expect(note).toHaveTextContent(fact.claim);
      expect(within(note).getByRole('link', { name: SOURCES[fact.source].label })).toHaveAttribute(
        'href',
        SOURCES[fact.source].url
      );
    }
  });

  // The media query that hides the list on a phone lives in theme.css and is
  // not exercised here; this covers the button and the headline above it.
  it('names both situations in the headline and opens the details on tap', async () => {
    render(<App />);
    const note = screen.getByRole('note', { name: /measles/i });
    expect(note.querySelector('b')).toHaveTextContent(/international travel or a local outbreak/);
    const button = within(note).getByRole('button', { name: 'Show timing' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(within(note).getByRole('button', { name: 'Hide timing' })).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('measles-timing')).toHaveClass('open');
  });

  it('shows the same sentences in the rulebook', () => {
    render(<Rulebook />);
    for (const fact of offPlan) expect(screen.getByText(fact.claim)).toBeInTheDocument();
  });

  it('moves no dose: MMR stays at 12 months and 4 years whichever MMR product is stocked', () => {
    for (const name of ['M-M-R II', 'Priorix', 'ProQuad']) {
      const { visits } = buildPlan(new Set([name]));
      const ages = visits
        .filter((v) => v.injections.some((i) => i.covers.some((c) => c.seriesKey === 'MMR')))
        .map((v) => v.visit.id);
      expect(ages).toEqual(['m12', 'y4']);
    }
  });
});
