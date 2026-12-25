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
import { describe, expect, it } from 'vitest';
import { SERIES } from '../data/series.js';
import { SOURCES } from '../data/sources.js';
import { PRODUCTS } from '../data/products.js';
import { buildPlan } from '../logic/plan.js';

const offPlan = SERIES.MMR.facts.filter((f) => f.offPlan);
const textOf = (label) => offPlan.find((f) => f.offPlan === label).points.join(' ');

describe('MMR minimum interval — 3 months applies only between two MMRV doses', () => {
  it('never says one MMRV dose is enough to trigger the 3-month minimum', () => {
    for (const fact of [...SERIES.MMR.facts, ...SERIES.VAR.facts, ...PRODUCTS.flatMap((p) => p.facts)]) {
      expect(fact.claim ?? fact.points.join(' ')).not.toMatch(/either dose/i);
    }
  });

  it('says 4 weeks, or 3 months between two MMRV doses, and quotes a source saying so', () => {
    expect(textOf('Minimum spacing')).toMatch(/4 weeks/);
    expect(textOf('Minimum spacing')).toMatch(/3 months between two ProQuad \(MMRV\) doses/);
    expect(offPlan.find((f) => f.offPlan === 'Minimum spacing').quote).toMatch(
      /minimum interval between MMRV doses is 3 months/
    );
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

  it('says in both situations that a dose before 12 months does not count', () => {
    for (const label of ['International travel', 'Local outbreak']) {
      expect(textOf(label)).toMatch(/does not count/);
    }
  });

  it('leaves doses before 12 months in an outbreak to the health department', () => {
    expect(textOf('Local outbreak')).toMatch(/health department/);
    expect(offPlan.find((f) => f.offPlan === 'Local outbreak').quote).toMatch(
      /Follow the guidance of your state or local health department/
    );
  });

  // Owner decision 2026-12-25: the outbreak advice is for any clinic, not one state.
  it('names no single state anywhere in the measles advice', () => {
    for (const fact of offPlan) {
      expect(`${fact.offPlan} ${fact.points.join(' ')} ${SOURCES[fact.source].label}`).not.toMatch(/washington/i);
    }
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
