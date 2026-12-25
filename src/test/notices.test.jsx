// @vitest-environment happy-dom
// The two notices above the plan: flu/RSV/COVID-19, and measles. Owner request
// 2026-12-25: short, easy to scan, and both open and close from the headline.
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../ui/App.jsx';
import Rulebook from '../ui/Rulebook.jsx';
import { SEASONAL } from '../data/seasonal.js';
import { SERIES } from '../data/series.js';
import { SOURCES } from '../data/sources.js';

const NOTICES = [
  ['Flu, RSV and COVID-19', SEASONAL],
  ['Measles', SERIES.MMR.facts.filter((f) => f.offPlan)],
];

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});

describe.each(NOTICES)('%s notice', (name, facts) => {
  const headline = () => screen.getByRole('button', { name: new RegExp(`^${name}`) });

  it('starts closed, opens to every line and source, and closes again', async () => {
    render(<App />);
    expect(headline()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(facts[0].points[0])).not.toBeInTheDocument();

    await userEvent.click(headline());
    expect(headline()).toHaveAttribute('aria-expanded', 'true');
    const note = headline().closest('.note');
    for (const fact of facts) {
      for (const point of fact.points) expect(within(note).getByText(point)).toBeInTheDocument();
      // One link per source, however many lines rest on it.
      expect(within(note).getByRole('link', { name: SOURCES[fact.source].label })).toHaveAttribute(
        'href',
        SOURCES[fact.source].url
      );
    }

    await userEvent.click(headline());
    expect(screen.queryByText(facts[0].points[0])).not.toBeInTheDocument();
  });

  it('keeps every line short enough to scan', () => {
    for (const fact of facts) {
      expect(fact.points.length).toBeLessThanOrEqual(4);
      for (const point of fact.points) expect(point.length).toBeLessThanOrEqual(130);
    }
  });

  it('prints the same lines in the rulebook, each with its quote', () => {
    const { container } = render(<Rulebook />);
    for (const fact of facts) {
      for (const point of fact.points) expect(screen.getByText(point)).toBeInTheDocument();
      expect(container.textContent).toContain(fact.quote);
    }
  });
});

describe('the notices together', () => {
  it('open independently', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /^Flu, RSV/ }));
    expect(screen.getByRole('button', { name: /^Measles/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('the rulebook jump bar reaches the flu, RSV and COVID-19 section', () => {
    const { container } = render(<Rulebook />);
    expect(container.querySelector('.rule-jump a[href="#seasonal"]')).not.toBeNull();
    expect(container.querySelector('#seasonal')).not.toBeNull();
  });
});
