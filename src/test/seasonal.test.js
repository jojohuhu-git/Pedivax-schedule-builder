// Flu, RSV and COVID-19 stay outside the plan (owner decision 2026-09-24), but
// saying only "not included" left out rules nobody would guess, above all that
// a young child can need 2 flu doses in one season (owner request 2026-12-25).
// The guidance is information beside the plan. It must never become a dose.
// How it shows on screen is covered by notices.test.jsx.
import { describe, expect, it } from 'vitest';
import { SEASONAL } from '../data/seasonal.js';
import { SERIES } from '../data/series.js';
import { PRODUCTS } from '../data/products.js';
import { SOURCES } from '../data/sources.js';

const fact = (label) => SEASONAL.find((f) => f.offPlan === label);
const textOf = (label) => fact(label).points.join(' ');

describe('seasonal guidance', () => {
  it('covers flu, RSV and COVID-19, each from an organization, never an insert alone', () => {
    expect(SEASONAL.map((f) => f.offPlan)).toEqual(['Flu', 'RSV', 'COVID-19']);
    for (const f of SEASONAL) expect(SOURCES[f.source].tier).toBe('organization');
  });

  it('flu: states who needs 2 doses, the spacing, and the turning-9 rule', () => {
    expect(textOf('Flu')).toMatch(/6 months–8 years/);
    expect(textOf('Flu')).toMatch(/2 doses, at least 4 weeks apart/);
    expect(textOf('Flu')).toMatch(/fewer than 2 flu doses in all past seasons/);
    expect(textOf('Flu')).toMatch(/unknown history/);
    expect(textOf('Flu')).toMatch(/turns 9 years old between the 2 doses/);
    expect(fact('Flu').quote).toMatch(/2 doses, separated by at least 4 weeks/);
  });

  it('RSV: is for infants under 8 months, and says when a vaccinated pregnancy makes it unnecessary', () => {
    expect(textOf('RSV')).toMatch(/under 8 months/);
    expect(textOf('RSV')).toMatch(/this pregnancy, at least 14 days before birth/);
    expect(textOf('RSV')).toMatch(/8–19 months, if high risk or American Indian or Alaska Native: 1 dose of Beyfortus/);
  });

  it('COVID-19: separates 6–23 months from 2–18 years', () => {
    expect(textOf('COVID-19')).toMatch(/6–23 months/);
    expect(textOf('COVID-19')).toMatch(/2–18 years/);
  });

  it('is never something the planner can schedule: no flu, RSV or COVID-19 series or product exists', () => {
    const names = [...Object.keys(SERIES), ...PRODUCTS.flatMap((p) => p.covers.map((c) => c.series))];
    expect(names.filter((n) => /flu|rsv|covid/i.test(n))).toEqual([]);
  });
});
