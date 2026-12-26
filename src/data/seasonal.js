// Flu, RSV and COVID-19 follow the season, not a well-child age, so they stay
// outside the plan (docs/decisions.md, 2026-09-24). These facts say who needs
// what, for the band above the plan and the end of the rulebook.
//
// Kept apart from series.js on purpose: the planner walks every entry in
// SERIES, and nothing here may ever become a planned dose.
//
// Same shape as a series fact, except for two fields: `offPlan`, the label it
// prints under, and `points`, short lines in place of one long `claim` (owner
// request 2026-12-25: succinct and easy to scan). The quote carries the detail.
// Re-read every autumn: AAP revises all three for each new season.
export const SEASONAL = [
  {
    offPlan: 'Flu',
    points: [
      'Every year from 6 months of age.',
      'Ages 6 months–8 years: 2 doses, at least 4 weeks apart, if fewer than 2 flu doses in all past seasons, or unknown history.',
      'If the child turns 9 years old between the 2 doses, still give dose 2.',
      'Everyone else: 1 dose.',
    ],
    source: 'aapSeasonal2026',
    verified: '2026-12-25',
    quote:
      'Age 6 months–8 years who have received fewer than 2 influenza vaccine doses ' +
      'before July 1, 2026, or whose influenza vaccination history is unknown: 2 doses, ' +
      'separated by at least 4 weeks. Administer dose 2 even if the child turns 9 years ' +
      'between receipt of dose 1 and dose 2. ... at least 2 influenza vaccine doses ' +
      'before July 1, 2026: 1 dose. Age 9 years or older: 1 dose.',
  },
  {
    offPlan: 'RSV',
    points: [
      '1 antibody dose for infants under 8 months in their first RSV season (October–March in most of the US).',
      'Born in season: give it within 1 week of birth.',
      'Not needed if the RSV vaccine was given in this pregnancy, at least 14 days before birth.',
      'Ages 8–19 months, if high risk or American Indian or Alaska Native: 1 dose of Beyfortus before the second season.',
    ],
    source: 'aapSeasonal2026',
    verified: '2026-12-25',
    quote:
      'Infants <8 months of age born during or entering their first RSV season if: ' +
      'pregnant parent did not receive RSV vaccine during this pregnancy, pregnant ' +
      'parent’s RSV vaccine status is unknown, or infant was born <14 days after the ' +
      'pregnant parent’s RSV vaccination. Born during RSV season: administer 1 dose ' +
      'clesrovimab or nirsevimab within 1 week of birth ... Born outside of RSV season: ' +
      'administer 1 dose clesrovimab or nirsevimab shortly before or during the RSV ' +
      'season ... Age 8–19 months of age at high risk of severe RSV disease and entering ' +
      'their second RSV season ... administer 1 dose nirsevimab ... American Indian or ' +
      'Alaska Native children are included in the high-risk category',
  },
  {
    offPlan: 'COVID-19',
    points: [
      'Ages 6–23 months, never vaccinated: 2 doses, 4–8 weeks apart. First series already complete: 1 dose.',
      'Ages 2–18 years: 1 dose if never vaccinated or in an AAP risk group. Offer 1 dose to everyone else.',
    ],
    source: 'aapSeasonal2026',
    verified: '2026-12-25',
    quote:
      'Everyone age 6–23 months: Unvaccinated: 2 doses Moderna Spikevax 0, 4–8 weeks ... ' +
      'Completed initial vaccination series: 1 dose Moderna Spikevax at least 8 weeks ' +
      'after the most recent dose ... Age 2–18 years in the following risk groups: ' +
      'persons at high risk of severe COVID-19, residents of long-term care facilities or ' +
      'other congregate settings, persons who have never been vaccinated against COVID-19, ' +
      'persons whose household contacts are at high risk ... Children 2 through 18 years of age not included in ' +
      'the risk groups above whose parent or guardian desires their protection from ' +
      'COVID-19 should be offered a single dose of age-appropriate COVID-19 vaccine.',
  },
];
