// Flu, RSV and COVID-19 follow the season, not a well-child age, so they stay
// outside the plan (docs/decisions.md, 2026-09-24). These facts say who needs
// what, for the band above the plan and the end of the rulebook.
//
// Kept apart from series.js on purpose: the planner walks every entry in
// SERIES, and nothing here may ever become a planned dose.
//
// Same shape as a series fact, plus `offPlan`, the label it prints under, and an
// optional `short`: one sentence that shows even while the details are closed,
// for a rule nobody would think to go looking for.
// Re-read every autumn: AAP revises all three for each new season.
export const SEASONAL = [
  {
    offPlan: 'Flu',
    short: 'Children 6 months through 8 years may need 2 flu doses in one season.',
    claim:
      'Every year from 6 months of age. Ages 6 months through 8 years need 2 doses, at ' +
      'least 4 weeks apart, if they had fewer than 2 flu doses in total before this ' +
      'season (counting up to July 1) or their history is unknown. Give dose 2 even if ' +
      'the child turns 9 in between. All other children need 1 dose.',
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
    claim:
      '1 dose of RSV antibody (Beyfortus or Enflonsia) for infants under 8 months born ' +
      'during or entering their first RSV season, October through March in most of the ' +
      'continental US. Born in season: within 1 week of birth. Born outside it: shortly ' +
      'before or during the season. Not needed if the RSV vaccine was given during this ' +
      'pregnancy, at least 14 days before birth. High-risk children 8-19 months, ' +
      'including all American Indian and Alaska Native children: 1 dose of Beyfortus ' +
      'before their second season.',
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
    claim:
      'Ages 6-23 months: 2 doses of Spikevax, 4-8 weeks apart, if never vaccinated; 1 ' +
      'dose of Spikevax, at least 8 weeks after the last dose, if the first series is ' +
      'complete. Ages 2-18 years: 1 dose for a child who is at high risk, never ' +
      'vaccinated against COVID-19, living in a group setting, or living with someone at ' +
      'high risk. Offer 1 dose to any other child whose family wants it. Use the most ' +
      'recently updated vaccine.',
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
