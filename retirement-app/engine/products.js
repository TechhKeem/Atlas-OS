// American Equity products Hakeem offers, from American Equity's own agent rate sheets and brochures
// (downloaded 2026-12-12 from american-equity.com). Rates are set at issue and change often: update
// this file when American Equity publishes new sheets. "For agent use only": the client report shows
// the resulting numbers, not the rate sheets themselves.
import { IS10_PAYOUT_FACTORS } from './is10PayoutFactors.js';

export const PRODUCTS_AS_OF = '2026-12-12';

// States where AssetShield 10 uses the 9.2%-to-1% schedule (rate sheet, effective 10.14.26).
const AS10_ALT_STATES = ['AK', 'CT', 'DE', 'FL', 'ID', 'IL', 'IN', 'KY', 'MA', 'MD', 'MN', 'MO', 'MS', 'MT', 'NC', 'NJ', 'NM', 'NV', 'OH', 'OK', 'OR', 'PA', 'SC', 'TX', 'UT', 'VA', 'VT', 'WA'];

export const PRODUCTS = {
  custom: {
    name: 'My own carrier quote',
    kind: 'quote',
    plain: 'Type in the monthly payout from a carrier quote.',
  },
  IS10: {
    name: 'IncomeShield 10',
    kind: 'income',
    plain: 'Built for a paycheck for life. The income amount grows 10% a year (simple) for up to 10 years until income starts.',
    issueAges: [40, 80],
    years: 10,
    surrender: [9.2, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    freeWithdrawalPct: 10,
    riderFeePct: 1.2, // yearly, on the Income Account Value, taken from the contract value
    rollupPct: 10, // simple, yearly
    rollupYears: 10,
    creditPct: 3,
    spCapPct: 5.75, // S&P 500 1-year point-to-point cap
    facts: [
      'Income Account Value grows 10% a year, simple interest, for up to 10 years until income starts',
      'Payout % set by age at purchase and years waited (payout factor table effective 11/04/2026)',
      'Lifetime income rider fee 1.20% a year of the Income Account Value, taken from the contract value',
      'Surrender charges 9.2% in year 1, down to 1% in year 10, then none; 10% a year free after year 1',
      'Wellbeing Benefit: income doubles (single) or rises 50% (joint) for up to 5 years if unable to do 2 of 6 daily activities',
      'Never loses value from a market drop: index credits are 0% in a down year (S&P 500 1-year cap 5.75%)',
    ],
    sources: [
      'American Equity IncomeShield 10 Rate Sheet, form 01RS1164-10, rates effective 05.06.26',
      'IncomeShield 10 Lifetime Payout Factors, form 01RS1164-LPF-10, effective 11.04.26',
      'IncomeShield 10 Sales Brochure, form 01SB1164-10',
    ],
  },
  ES10: {
    name: 'EstateShield 10',
    kind: 'legacy',
    plain: 'Built to leave more to family. Lifetime income is available after 10 years, from a Benefits Account that starts 35% higher.',
    issueAges: [40, 75],
    years: 10,
    surrender: [9.2, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    freeWithdrawalPct: 10,
    riderFeePct: 0, // no-fee LIBR and enhanced death benefit
    bavBonusPct: 35,
    bavMultiplierPct: 150, // interest credited to the contract value x 150% goes to the BAV
    incomeWaitYears: 10,
    creditPct: 3,
    spCapPct: 4.25,
    facts: [
      'Benefits Account starts 35% above the premium; each year it adds 150% of the interest credited',
      'Lifetime income can start after the 10th contract anniversary; payout 4.5% to 6.0% by age (single), 4.0% to 5.5% (joint)',
      'No fee for the income rider or the enhanced death benefit',
      'Family gets 75% of the Benefits Account at once, or 100% over 5 years (within the contract limits)',
      'Surrender charges 9.2% in year 1, down to 1% in year 10, then none; 10% of premiums a year free after year 1',
    ],
    sources: [
      'American Equity EstateShield 10 Rate Sheet, form 01RS1167-10, rates effective 05.06.26',
      'EstateShield 10 Sales Brochure, form 01SB1167-10 (09/2026): payout factors by age',
    ],
  },
  AS7: {
    name: 'AssetShield 7',
    kind: 'growth',
    plain: 'Built for safe growth: no market losses, no lifetime income rider.',
    issueAges: [18, 85],
    years: 7,
    surrender: [9.2, 9, 8, 7, 6, 4, 2],
    freeWithdrawalPct: 10,
    riderFeePct: 0,
    creditPct: 3,
    capPct: 9.25, // S&P 500 1-year point-to-point cap, used for the projection's yearly credits
    facts: [
      'Growth tied to an index, never below 0% in a down year (S&P 500 1-year cap 9.25%, fixed rate 4.50%)',
      'Surrender charges 9.2% in year 1, down to 2% in year 7, then none',
      '10% of the contract value a year can be taken out free after year 1',
      'No lifetime income by itself',
    ],
    sources: ['American Equity AssetShield 7 Rate Sheet, rates effective 10.14.26'],
  },
  AS10: {
    name: 'AssetShield 10',
    kind: 'growth',
    plain: 'Built for safe growth over 10 years: no market losses, no lifetime income rider.',
    issueAges: [18, 80],
    years: 10,
    surrender: [12, 12, 11, 10, 9, 8, 7, 5, 4, 2],
    surrenderAlt: { states: AS10_ALT_STATES, schedule: [9.2, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
    freeWithdrawalPct: 10,
    riderFeePct: 0,
    creditPct: 3,
    capPct: 9.5,
    facts: [
      'Growth tied to an index, never below 0% in a down year (S&P 500 1-year cap 9.50%, fixed rate 4.60%)',
      'Surrender charges 12% in years 1 and 2, down to 2% in year 10 (9.2% to 1% in some states, including FL, TX, PA and VA)',
      '10% of the contract value a year can be taken out free after year 1',
      'No lifetime income by itself',
    ],
    sources: ['American Equity AssetShield 10 Rate Sheet, rates effective 10.14.26'],
  },
};

/**
 * Bonus annuities for Roth conversions: each year's conversion buys a new Roth contract, so every
 * conversion gets the first-year premium bonus. American Equity AssetShield BONUS 10 rate sheet,
 * form 01RS1165-10B, rates effective 10.14.26, and its sales brochure and EBLR flyer.
 */
// type 'cash': bonus added to the contract value (vests). 'income': roll-up on the Income Account
// Value, which only sets lifetime income. 'legacy': bonus on the Benefits Account Value, which only
// sets lifetime income after 10 years and the enhanced death benefit. Only 'cash' bonuses can be withdrawn.
export const BONUS_PRODUCTS = {
  ASB10: { type: 'cash', name: 'AssetShield BONUS 10', short: '17% bonus · AssetShield BONUS 10', bonusPct: 17, feePct: 0, freePct: 10, capPct: 6 },
  ASB10E: { type: 'cash', name: 'AssetShield BONUS 10 with EBLR', short: '24% bonus · AssetShield BONUS 10 + EBLR', bonusPct: 24, feePct: 0.95, freePct: 12, capPct: 6 },
  IS10: { type: 'income', name: 'IncomeShield 10', short: '10% income roll-up · IncomeShield 10', bonusPct: 10, rollupYears: 10, feePct: 1.2, freePct: 10, capPct: 5.75, surrender: [9.2, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
  ES10: { type: 'legacy', name: 'EstateShield 10', short: '35% legacy bonus · EstateShield 10', bonusPct: 35, multiplierPct: 150, feePct: 0, freePct: 10, capPct: 4.25, surrender: [9.2, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
};
export const BONUS_TERMS = {
  years: 10,
  surrender: [9.1, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  vestPct: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], // by contract year 1..11+
  feeYears: 10,
  asOf: '10.14.26',
  source: 'American Equity AssetShield BONUS 10 Rate Sheet, form 01RS1165-10B, rates effective 10.14.26; sales brochure and Enhanced Bonus & Liquidity Rider flyer',
};
export const bonusVestPct = (contractYear) => BONUS_TERMS.vestPct[Math.max(0, Math.min(10, contractYear - 1))];

/** EstateShield 10 payout % by age when income starts (sales brochure 01SB1167-10). */
export function es10PayoutPct(age, joint) {
  const single = age >= 80 ? 6 : age >= 70 ? 5.5 : age >= 60 ? 5 : age >= 50 ? 4.5 : null;
  return single === null ? null : joint ? single - 0.5 : single;
}

/** IncomeShield 10 payout % from the official table: issue age x completed contract years. */
export function is10PayoutPct(issueAge, years, joint) {
  const row = IS10_PAYOUT_FACTORS[joint ? 'joint' : 'single'][issueAge];
  return row ? row[Math.min(20, Math.max(0, years))] ?? null : null;
}

/** Client inputs for the product, with product defaults filled in. */
export function productInputs(c) {
  const p = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const issueAge = Math.max(0, new Date().getFullYear() - c.birthYear);
  let deferYears = Math.max(0, c.retireAge - issueAge);
  if (p.incomeWaitYears) deferYears = Math.max(deferYears, p.incomeWaitYears);
  const startAge = issueAge + deferYears;
  const joint = c.filing === 'joint' && !!c.ppaJoint;
  const available = !p.issueAges || (issueAge >= p.issueAges[0] && issueAge <= p.issueAges[1]);
  const creditPct = c.ppaCreditPct ?? p.creditPct ?? 0;
  let tablePct = null;
  if (p.kind === 'income') tablePct = is10PayoutPct(issueAge, deferYears, joint);
  if (p.kind === 'legacy') tablePct = es10PayoutPct(startAge, joint);
  const override = c.ppaPayoutPct > 0 ? c.ppaPayoutPct : null;
  return {
    product: p,
    issueAge,
    deferYears,
    startAge,
    joint,
    available,
    tablePct,
    payoutPct: available ? override ?? tablePct ?? 0 : 0,
    payoutPctOverridden: override !== null,
    creditPct,
    capPct: p.capPct,
    surrender: p.surrenderAlt && p.surrenderAlt.states.includes(c.state) ? p.surrenderAlt.schedule : p.surrender,
  };
}

/** The value lifetime income is figured on when income starts. */
export function incomeBaseAtStart(premium, c) {
  const x = productInputs(c), p = x.product;
  if (p.kind === 'income') return premium * (1 + (p.rollupPct / 100) * Math.min(x.deferYears, p.rollupYears));
  if (p.kind === 'legacy') {
    // BAV = premium + 35% bonus, plus 150% of the interest credited to the contract value.
    const av = premium * Math.pow(1 + x.creditPct / 100, x.deferYears);
    return premium * (1 + p.bavBonusPct / 100) + (p.bavMultiplierPct / 100) * (av - premium);
  }
  return 0;
}

/** Monthly lifetime payout the product gives (null for growth products and typed-in quotes). */
export function productPayout(premium, c) {
  const p = PRODUCTS[c.ppaProduct];
  if (!p || p.kind === 'quote' || p.kind === 'growth' || premium <= 0) return null;
  const x = productInputs(c);
  return (incomeBaseAtStart(premium, c) * x.payoutPct) / 100 / 12;
}

/**
 * Year-by-year contract table at a steady assumed index credit (not a carrier illustration),
 * in dollars of each year, from purchase for `years` years.
 */
export function contractLedger(premium, c, years = 15) {
  const x = productInputs(c), p = x.product;
  if (!p || p.kind === 'quote' || premium <= 0) return [];
  const credit = x.creditPct / 100;
  const payoutYear = (productPayout(premium, c) ?? 0) * 12;
  let av = premium;
  let iav = premium; // IncomeShield Income Account Value
  let bav = premium * (1 + (p.bavBonusPct ?? 0) / 100); // EstateShield Benefits Account Value
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const age = x.issueAge + y - 1;
    const incomeOn = age >= x.startAge && payoutYear > 0;
    const fee = p.riderFeePct ? (iav * p.riderFeePct) / 100 : 0;
    const out = incomeOn ? Math.min(av, payoutYear) : 0;
    const surrenderPct = x.surrender[y - 1] ?? 0;
    const cashValue = av * (1 - surrenderPct / 100);
    let toFamily = av;
    if (p.kind === 'legacy') {
      // Enhanced death benefit: 75% of the BAV in a lump sum, limited to the greater of 125% of the
      // surrender value and premiums at 10% a year, and never more than 250% of premiums.
      const limit = Math.min(2.5 * premium, Math.max(1.25 * cashValue, premium * Math.pow(1.1, y - 1)));
      toFamily = Math.max(av, Math.min(0.75 * bav, limit));
    }
    rows.push({
      year: y,
      age,
      accountValue: av,
      incomeBase: p.kind === 'income' ? iav : p.kind === 'legacy' ? bav : null,
      riderFee: fee,
      payout: incomeOn ? payoutYear : 0,
      surrenderPct,
      cashValue,
      deathBenefit: toFamily,
    });
    const interest = Math.max(0, av - fee - out) * credit;
    if (p.kind === 'income' && !incomeOn && y <= p.rollupYears) iav += (premium * p.rollupPct) / 100;
    if (p.kind === 'legacy') bav = Math.max(0, bav + (interest * p.bavMultiplierPct) / 100 - out);
    av = Math.max(0, av - fee - out + interest);
  }
  return rows;
}
