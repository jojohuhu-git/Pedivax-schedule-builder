// @vitest-environment happy-dom
// Flu, RSV and COVID-19 stay outside the plan (owner decision 2026-09-24), but
// saying only "not included" left out rules nobody would guess, above all that
// a young child can need 2 flu doses in one season (owner request 2026-12-25).
// The guidance is information beside the plan. It must never become a dose.
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../ui/App.jsx';
import Rulebook from '../ui/Rulebook.jsx';
import { SEASONAL } from '../data/seasonal.js';
import { SERIES } from '../data/series.js';
import { PRODUCTS } from '../data/products.js';
import { SOURCES } from '../data/sources.js';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});

const byLabel = (label) => SEASONAL.find((f) => f.offPlan === label);

describe('seasonal guidance — the facts', () => {
  it('covers flu, RSV and COVID-19, each from an organization, never an insert alone', () => {
    expect(SEASONAL.map((f) => f.offPlan)).toEqual(['Flu', 'RSV', 'COVID-19']);
    for (const fact of SEASONAL) expect(SOURCES[fact.source].tier).toBe('organization');
  });

  it('flu: states who needs 2 doses, the spacing, and the turning-9 rule', () => {
    const { claim, quote } = byLabel('Flu');
    expect(claim).toMatch(/6 months through 8 years/);
    expect(claim).toMatch(/2 doses, at least 4 weeks apart/);
    expect(claim).toMatch(/fewer than 2 flu doses in total/);
    expect(claim).toMatch(/history is unknown/);
    expect(claim).toMatch(/turns 9/);
    expect(quote).toMatch(/2 doses, separated by at least 4 weeks/);
  });

  it('RSV: is for infants under 8 months, and says when a vaccinated pregnancy makes it unnecessary', () => {
    const { claim } = byLabel('RSV');
    expect(claim).toMatch(/under 8 months/);
    expect(claim).toMatch(/during this pregnancy, at least 14 days before birth/);
  });

  it('COVID-19: separates 6-23 months from 2-18 years', () => {
    const { claim } = byLabel('COVID-19');
    expect(claim).toMatch(/6-23 months/);
    expect(claim).toMatch(/2-18 years/);
  });
});

describe('seasonal guidance — where it shows', () => {
  it('prints on the plan screen word for word from the data file, with its source', () => {
    render(<App />);
    const note = screen.getByRole('note', { name: /flu, RSV and COVID-19/i });
    for (const fact of SEASONAL) {
      expect(note).toHaveTextContent(fact.claim);
      expect(
        within(note).getAllByRole('link', { name: SOURCES[fact.source].label })[0]
      ).toHaveAttribute('href', SOURCES[fact.source].url);
    }
  });

  it('keeps the 2-dose flu rule visible while the details are closed', () => {
    render(<App />);
    const { short } = byLabel('Flu');
    expect(short).toMatch(/2 flu doses in one season/);
    expect(screen.getByText(short).closest('.note-list')).toBeNull();
  });

  it('opens on its own button, leaving the measles note closed', async () => {
    render(<App />);
    const seasonal = screen.getByRole('note', { name: /flu, RSV and COVID-19/i });
    const measles = screen.getByRole('note', { name: /measles/i });
    await userEvent.click(within(seasonal).getByRole('button', { name: 'Show doses' }));
    expect(within(seasonal).getByRole('button', { name: 'Hide doses' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(measles).getByRole('button', { name: 'Show timing' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('prints the same sentences in the rulebook, and the jump bar reaches them', () => {
    const { container } = render(<Rulebook />);
    for (const fact of SEASONAL) expect(screen.getByText(fact.claim)).toBeInTheDocument();
    expect(container.querySelector('.rule-jump a[href="#seasonal"]')).not.toBeNull();
    expect(container.querySelector('#seasonal')).not.toBeNull();
  });

  it('is never something the planner can schedule: no flu, RSV or COVID-19 series or product exists', () => {
    const names = [...Object.keys(SERIES), ...PRODUCTS.flatMap((p) => p.covers.map((c) => c.series))];
    expect(names.filter((n) => /flu|rsv|covid/i.test(n))).toEqual([]);
  });
});
