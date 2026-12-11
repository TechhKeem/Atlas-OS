// Social Security claiming-age math (SSA rules for retirement benefits).
// Input is the benefit at full retirement age (the "PIA" on the client's
// SSA statement); output is the monthly benefit at the age they claim.

/** Full retirement age in months, by birth year. */
export function fullRetirementAgeMonths(birthYear) {
  if (birthYear <= 1937) return 65 * 12;
  if (birthYear <= 1942) return 65 * 12 + (birthYear - 1937) * 2;
  if (birthYear <= 1954) return 66 * 12;
  if (birthYear <= 1959) return 66 * 12 + (birthYear - 1954) * 2;
  return 67 * 12;
}

/**
 * Monthly benefit when claiming at `claimAgeMonths`.
 * Early: 5/9 of 1% per month for the first 36 months early, 5/12 of 1% beyond.
 * Late: 2/3 of 1% per month (8% a year), no credit after 70.
 */
export function benefitAtClaimAge(benefitAtFra, claimAgeMonths, birthYear) {
  const fra = fullRetirementAgeMonths(birthYear);
  const claim = Math.min(Math.max(claimAgeMonths, 62 * 12), 70 * 12);
  if (claim < fra) {
    const early = fra - claim;
    const cut = Math.min(early, 36) * (5 / 9) + Math.max(0, early - 36) * (5 / 12);
    return benefitAtFra * (1 - cut / 100);
  }
  return benefitAtFra * (1 + ((claim - fra) * (2 / 3)) / 100);
}
