// Federal income tax for a retiree household, in today's dollars.
// Tables: tax year 2026 (IRS Rev. Proc. 2025-32, after the 2025 tax law). Update every year.
// Brackets and the standard deduction rise with inflation, so in today's dollars they stay put.
// The Social Security thresholds ($25k/$34k single, $32k/$44k joint) are NOT indexed, so the
// projection shrinks them each year by inflation.
// Left out on purpose (conservative): the temporary $6,000 senior deduction (2025-2028),
// capital gains on taxable brokerage accounts, and the Medicare IRMAA surcharge.

export const TAX_YEAR = 2026;

export const BRACKETS = {
  single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
  joint: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
};

const STANDARD = { single: 16100, joint: 32200 };
const EXTRA_65 = { single: 2050, joint: 1650 }; // per person aged 65 or over
const SS_THRESHOLDS = { single: [25000, 34000], joint: [32000, 44000] };

/** Standard deduction; `over65` is how many people on the return are 65 or older. */
export function standardDeduction(status, over65) {
  return STANDARD[status] + EXTRA_65[status] * over65;
}

/** Federal tax on taxable income (after deductions), using the bracket table. */
export function bracketTax(taxableIncome, status) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of BRACKETS[status]) {
    if (taxableIncome <= lower) break;
    tax += (Math.min(taxableIncome, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/**
 * Taxable part of yearly Social Security (IRS Publication 915 worksheet).
 * `otherIncome`: all other income that counts (pensions, taxable withdrawals and payouts).
 * `deflator`: price level since the thresholds were set; the thresholds lose value with inflation.
 */
export function taxableSocialSecurity(ssYearly, otherIncome, status, deflator = 1) {
  const [base1, base2] = SS_THRESHOLDS[status].map((t) => t / deflator);
  const provisional = otherIncome + ssYearly / 2;
  if (provisional <= base1) return 0;
  const tier1 = Math.min((provisional - base1) / 2, (base2 - base1) / 2, ssYearly / 2);
  if (provisional <= base2) return tier1;
  return Math.min(0.85 * ssYearly, 0.85 * (provisional - base2) + Math.min(tier1, (base2 - base1) / 2));
}

// IRS Table V (single life expected return multiples) for the exclusion ratio of a
// non-qualified annuity bought with after-tax money.
const TABLE_V = { 60: 24.2, 61: 23.3, 62: 22.5, 63: 21.6, 64: 20.8, 65: 20.0, 66: 19.2, 67: 18.4, 68: 17.6, 69: 16.8, 70: 16.0, 71: 15.3, 72: 14.6, 73: 13.9, 74: 13.2, 75: 12.5 };

/** Monthly tax-free part of a payout bought with after-tax money, until the premium is returned. */
export function exclusionPerMonth(premium, startAge) {
  const years = TABLE_V[Math.min(75, Math.max(60, startAge))];
  return premium / (years * 12);
}

// IRS Uniform Lifetime Table (2022 onward): divisor for required minimum distributions.
export const RMD_DIVISOR = { 72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4 };

/** Age required minimum distributions start (SECURE 2.0): 73 if born 1951-1959, 75 if born 1960 or later. */
export function rmdStartAge(birthYear) {
  if (birthYear >= 1960) return 75;
  if (birthYear >= 1951) return 73;
  return 72;
}
