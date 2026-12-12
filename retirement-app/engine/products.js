// American Equity products Hakeem offers, with the contract features the app models.
//
// IMPORTANT: every figure below comes from third-party reviews and an older agent product sheet,
// gathered 2026-12-12, not from American Equity's current rate sheets. Rates change often and vary
// by state and product version. Confirm each one against the current American Equity rate sheet
// and contract before showing a client. Every product field can be overridden on the client screen.

export const PRODUCTS_AS_OF = '2026-12-12';

export const PRODUCTS = {
  custom: {
    name: 'My own carrier quote',
    kind: 'quote',
    plain: 'Type in the monthly payout from a carrier quote.',
  },
  IS10: {
    name: 'IncomeShield 10',
    kind: 'income',
    plain: 'Built for a paycheck for life. The income amount grows each year until income starts.',
    years: 10,
    surrender: null, // 10-year schedule: not found in public sources; enter from the contract
    freeWithdrawalPct: 10,
    riderFeePct: 1.2, // yearly, charged on the income amount (income account value)
    rollupPct: 8, // simple, yearly; sources report 8% to 10% depending on version
    rollupYears: 10,
    creditPct: 3, // assumed yearly index credit for the account value; never below 0
    facts: [
      'Income amount grows by a simple roll-up each year until income starts (reported 8% to 10%, up to 10 years)',
      'Income rider fee about 1.20% a year, charged on the income amount',
      '10-year surrender period; 10% a year can be taken out free after year 1',
      'Money is never in the market: index credits are 0% in a down year',
    ],
    sources: [
      'myannuitystore.com/annuity-review/american-equity-incomeshield-10/',
      'annuityrateshq.com/providers/american-equity/fia/american-equity-incomeshield-10',
      'taxfreewealthplan.com/annuities/reviews/american-equity-incomeshield-10',
    ],
  },
  ES10: {
    name: 'EstateShield 10',
    kind: 'legacy',
    plain: 'Built to leave more to family, with the option of lifetime income.',
    years: 10,
    surrender: null, // 10-year schedule: enter from the contract
    freeWithdrawalPct: 10,
    riderFeePct: null, // not found in public sources
    bavBonusPct: 35, // Benefits Account Value bonus (product sheet dated 2024-01-01)
    bavMultiplierPct: 150, // BAV gets 150% of each index credit
    creditPct: 3,
    facts: [
      'A separate Benefits Account starts 35% higher and gets 150% of each index credit (2024 product sheet)',
      'Family gets 75% of the Benefits Account at once, or 100% over 5 years',
      'Lifetime income can be taken from the Benefits Account instead',
      'No surrender charge on the death benefit',
    ],
    sources: [
      'american-equity.com/professionals/American-Equity-EstateShield',
      'iamsinc.com/wp-content/uploads/American-Equity-EstateShield-10.pdf',
      'annuityexpertadvice.com/american-equity-estateshield-10/',
    ],
  },
  AS7: {
    name: 'AssetShield 7',
    kind: 'growth',
    plain: 'Built for safe growth: no market losses, no lifetime income rider.',
    years: 7,
    surrender: [9.2, 9, 8, 7, 6, 4, 2],
    freeWithdrawalPct: 10,
    riderFeePct: 0,
    creditPct: 3,
    capPct: 6, // assumed yearly cap on index credits
    facts: [
      'Growth tied to an index, never below 0% in a down year',
      'Surrender charges 9.2% in year 1, down to 2% in year 7, then none',
      '10% a year can be taken out free after year 1 (a market value adjustment may apply above that)',
      'No lifetime income by itself',
    ],
    sources: ['myannuitystore.com/annuity-review/american-equity-assetshield-7-review/', 'annuityeducator.com AssetShield 7 review'],
  },
  AS10: {
    name: 'AssetShield 10',
    kind: 'growth',
    plain: 'Built for safe growth over 10 years: no market losses, no lifetime income rider.',
    years: 10,
    surrender: [12, 12, 11, 10, 9, 8, 7, 5, 4, 2],
    freeWithdrawalPct: 10,
    riderFeePct: 0,
    creditPct: 3,
    capPct: 6,
    facts: [
      'Growth tied to an index, never below 0% in a down year',
      'Surrender charges 12% in years 1 and 2, down to 2% in year 10, then none',
      '10% a year can be taken out free after year 1',
      'No lifetime income by itself',
    ],
    sources: ['annuityeducator.com/reviews/american-equity-investment-life-insurance-company/fixed-index/assetshield-10'],
  },
};

/**
 * Placeholder payout percentage by age at income start: an ESTIMATE from third-party reviews
 * (about 7.9% at 70, single life). Replace with the current rate sheet's table.
 */
export function estimatedPayoutPct(age, joint) {
  const single = Math.min(10, Math.max(4.5, 7 + (age - 65) * 0.18));
  return Math.round((joint ? single - 0.5 : single) * 100) / 100;
}

/** Client inputs for the product, with product defaults filled in. */
export function productInputs(c) {
  const p = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const currentAge = new Date().getFullYear() - c.birthYear;
  const startAge = c.retireAge;
  const deferYears = Math.max(0, startAge - currentAge);
  const joint = c.filing === 'joint' && !!c.ppaJoint;
  return {
    product: p,
    deferYears,
    startAge,
    joint,
    // Only IncomeShield gets an estimated payout %; EstateShield's table differs, so it needs the rate sheet.
    payoutPct: c.ppaPayoutPct > 0 ? c.ppaPayoutPct : p.kind === 'income' ? estimatedPayoutPct(startAge, joint) : 0,
    payoutPctIsEstimate: !(c.ppaPayoutPct > 0),
    rollupPct: c.ppaRollupPct ?? p.rollupPct ?? 0,
    creditPct: c.ppaCreditPct ?? p.creditPct ?? 0,
    capPct: p.capPct,
  };
}

/** The base lifetime income is figured on when income starts. */
export function incomeBaseAtStart(premium, c) {
  const x = productInputs(c), p = x.product;
  if (p.kind === 'income') return premium * (1 + (x.rollupPct / 100) * Math.min(x.deferYears, p.rollupYears));
  if (p.kind === 'legacy') return premium * (1 + p.bavBonusPct / 100) * Math.pow(1 + (x.creditPct * p.bavMultiplierPct) / 10000, x.deferYears);
  return 0;
}

/** Monthly lifetime payout the product gives (0 for growth products). */
export function productPayout(premium, c) {
  const p = PRODUCTS[c.ppaProduct];
  if (!p || p.kind === 'quote' || p.kind === 'growth' || premium <= 0) return null;
  const x = productInputs(c);
  return (incomeBaseAtStart(premium, c) * x.payoutPct) / 100 / 12;
}

/**
 * Year-by-year contract ledger at an assumed steady index credit (not a carrier illustration).
 * Values are in dollars of the year shown (nominal), from purchase to `years` later.
 */
export function contractLedger(premium, c, years = 15) {
  const x = productInputs(c), p = x.product;
  if (!p || p.kind === 'quote' || premium <= 0) return [];
  const credit = x.creditPct / 100;
  const payoutYear = (productPayout(premium, c) ?? 0) * 12;
  const currentAge = x.startAge - x.deferYears;
  let av = premium;
  let base = p.kind === 'legacy' ? premium * (1 + p.bavBonusPct / 100) : premium;
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const age = currentAge + y - 1;
    const incomeOn = age >= x.startAge && payoutYear > 0;
    const fee = p.riderFeePct ? (base * p.riderFeePct) / 100 : 0;
    const out = incomeOn ? Math.min(av, payoutYear) : 0;
    const surrenderPct = p.surrender ? p.surrender[y - 1] ?? 0 : y <= p.years ? null : 0;
    rows.push({
      year: y,
      age,
      accountValue: av,
      incomeBase: p.kind === 'growth' ? null : base,
      riderFee: fee,
      payout: incomeOn ? payoutYear : 0,
      surrenderPct,
      cashValue: surrenderPct === null ? null : av * (1 - surrenderPct / 100),
      deathBenefit: p.kind === 'legacy' ? Math.max(av, base * 0.75) : av,
    });
    av = Math.max(0, (av - fee - out) * (1 + credit));
    if (p.kind === 'income') {
      if (!incomeOn && y <= p.rollupYears) base += (premium * x.rollupPct) / 100;
      if (incomeOn) base = Math.max(0, base); // income amount stays level once income starts
    } else if (p.kind === 'legacy') {
      base = incomeOn ? Math.max(0, base - payoutYear) : base * (1 + (credit * p.bavMultiplierPct) / 100);
    }
  }
  return rows;
}
