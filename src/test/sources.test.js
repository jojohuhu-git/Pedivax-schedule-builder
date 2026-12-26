// CLAUDE.md / docs/data-design.md: every `source` key referenced by a fact
// must resolve in SOURCES; every source must carry enough to cite (label,
// edition, url, snapshot, tier); and "a package insert may fill a gap, never
// narrow a rule an organization has already made." That last rule is
// mechanical, not just a naming convention: cover.js's canCover() is the
// single place a product's age licence is enforced, and it reads
// `minAgeDays`/`maxAgeDays` only — never `insertMinAgeDays`/
// `insertMaxAgeDays`. Those insert-only fields exist purely so the rulebook
// can show the gap; this test proves they can never change a scheduling
// decision, for any product, at any dose it's licensed for.
import { describe, expect, it } from 'vitest';
import { SERIES } from '../data/series.js';
import { SEASONAL } from '../data/seasonal.js';
import { PRODUCTS } from '../data/products.js';
import { SOURCES } from '../data/sources.js';
import { VISITS } from '../data/visits.js';
import { canCover } from '../logic/cover.js';

function allFacts() {
  const entries = [];
  for (const series of Object.values(SERIES)) {
    series.facts.forEach((fact, i) => entries.push([`series ${series.key} fact ${i}`, fact]));
  }
  for (const product of PRODUCTS) {
    product.facts.forEach((fact, i) => entries.push([`product ${product.name} fact ${i}`, fact]));
  }
  SEASONAL.forEach((fact) => entries.push([`seasonal ${fact.offPlan}`, fact]));
  return entries;
}

describe('sources — every fact cites a real, complete source', () => {
  const entries = allFacts();

  it('has facts to check at all', () => {
    expect(entries.length).toBeGreaterThan(50);
  });

  it.each(entries)('%s cites a source key that exists in SOURCES', (_label, fact) => {
    expect(SOURCES[fact.source]).toBeDefined();
  });

  it.each(Object.entries(SOURCES))('SOURCES.%s has everything needed to cite it', (_key, source) => {
    expect(source.label).toBeTruthy();
    expect(source.edition).toBeTruthy();
    expect(source.url).toMatch(/^https?:\/\//);
    expect(source.snapshot).toBeTruthy();
    expect(['organization', 'insert']).toContain(source.tier);
  });
});

// Owner decision 2026-09-29: `retired` is a FLAG, never a date. It was
// `'2024-04-30'` for four sessions, on the strength of a Medline PDF behind
// an active bot wall that no tool could read. Re-reading the sources live
// settled it: no organization source gives PCV13 a retirement date at all.
// immunize.org says only that it "is FDA-licensed and may still be available
// in some clinics. It is no longer routinely recommended." The one source
// naming a year (2024) is Pfizer's own marketing page, and that sentence is
// about adults while this app plans children. "Withdrawn on a date" is
// therefore a stronger claim than anything supports; "no longer recommended"
// is exactly what the source says, and is also the real reason the planner
// refuses the product. These tests keep a date from creeping back in.
describe('a withdrawn product states its status, never a date no source gives', () => {
  const retiredProducts = PRODUCTS.filter((p) => p.retired);

  it('has a withdrawn product to check at all', () => {
    expect(retiredProducts.length).toBeGreaterThan(0);
  });

  it.each(retiredProducts.map((p) => [p.name, p]))(
    "%s's `retired` is a plain flag, carrying no year or date",
    (_name, product) => {
      expect(product.retired).toBe(true);
    }
  );

  it.each(retiredProducts.map((p) => [p.name, p]))(
    '%s explains its withdrawal in a fact citing an organization source',
    (_name, product) => {
      const retirementFacts = product.facts.filter((f) =>
        /no longer|retire|withdraw/i.test(f.claim)
      );
      expect(retirementFacts.length).toBeGreaterThan(0);
      for (const fact of retirementFacts) {
        expect(SOURCES[fact.source].tier).toBe('organization');
      }
    }
  );

  it('no fact anywhere states a retirement date for a withdrawn product', () => {
    for (const product of retiredProducts) {
      for (const fact of product.facts) {
        expect(fact.claim).not.toMatch(
          /(retired|withdrawn|discontinued)\s+(on\s+)?(in\s+)?\d{4}/i
        );
      }
    }
  });
});

// One dose per (product, series-coverage) pair, from either the plain
// `doses[]` or every variant's `doses[]` — a flat pool is fine here since
// we're only asking "does mutating the insert-only fields change the
// outcome for this dose number at this visit," not resolving which variant
// actually applies.
function candidateDoses(seriesKey) {
  const series = SERIES[seriesKey];
  return series.variants ? series.variants.flatMap((v) => v.doses) : series.doses;
}

describe('sources — a package insert can fill a gap but never narrow an organization rule', () => {
  const withInsertAges = PRODUCTS.filter(
    (p) => p.insertMinAgeDays != null || p.insertMaxAgeDays != null
  );

  it('has products with a recorded insert age to check at all', () => {
    expect(withInsertAges.length).toBeGreaterThan(5);
  });

  it.each(withInsertAges.map((p) => [p.name, p]))(
    "%s's insert-only ages never change what canCover() allows",
    (_name, product) => {
      // A hostile mutation: an insert that claimed to start almost 3000
      // years from now and end at birth. If canCover() ever consulted these
      // fields, this product would stop covering everything it covers today.
      const mutated = { ...product, insertMinAgeDays: 999_999, insertMaxAgeDays: 0 };
      let checked = 0;
      for (const coverage of product.covers) {
        for (const dose of candidateDoses(coverage.series)) {
          if (dose.n < coverage.doses[0] || dose.n > coverage.doses[1]) continue;
          for (const visitId of dose.at) {
            const visit = VISITS.find((v) => v.id === visitId);
            const ticked = new Set([product.name]);
            const args = (p) => ({
              product: p,
              ticked,
              seriesKey: coverage.series,
              dose,
              visit,
              prevVisit: null,
            });
            const before = canCover(args(product));
            const after = canCover(args(mutated));
            expect(after).toEqual(before);
            checked++;
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
    }
  );
});

// 2026-12-25: six label links opened copies posted by companies that repackage
// vaccines. The Engerix-B copy was from 2010 and did not even contain the
// sentence quoted from it. DailyMed lists those copies beside the
// manufacturer's own label, so each label now records who published it.
describe('sources — every package insert is the manufacturer\'s own label', () => {
  const MANUFACTURERS = [
    'GlaxoSmithKline Biologicals SA',
    'Merck Sharp & Dohme LLC',
    'MSP Vaccine Company',
    'Sanofi Vaccines US Inc.',
    'Wyeth Pharmaceutical Division of Wyeth Holdings LLC',
  ];
  const REPACKAGER_COPIES = [
    '4d930f24-4ddb-488d-9e79-3f495972733b', // Engerix-B, Dispensing Solutions, 2010
    '135ff1b4-c21f-4df1-97be-9475680e9e44', // Havrix, Dispensing Solutions, 2013
    'f1ad4bca-839d-41cd-a132-a6984780912e', // Recombivax HB, A-S Medication
    'c3c03458-942c-4565-8a9c-1901bb0d2db0', // Boostrix, A-S Medication
    'dd047022-e51c-4aa1-bd68-bc23161c3ce3', // Pediarix, A-S Medication
    '252968ca-c714-4c1c-9e60-0b699cb9362f', // M-M-R II, A-S Medication
  ];
  const inserts = Object.entries(SOURCES).filter(([, s]) => s.tier === 'insert');

  it('has labels to check at all', () => {
    expect(inserts.length).toBeGreaterThan(20);
  });

  it.each(inserts)('%s names its manufacturer and does not link to a repackager', (_key, source) => {
    expect(MANUFACTURERS).toContain(source.publisher);
    for (const id of REPACKAGER_COPIES) expect(source.url).not.toContain(id);
  });
});
