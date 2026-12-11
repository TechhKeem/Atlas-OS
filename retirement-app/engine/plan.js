// Retirement paycheck projection: one row per year of retirement, in today's
// dollars. Used by every screen, so all of them show the same numbers.
import { REAL_6040, CPI, LAST_YEAR } from './history.js';
import { benefitAtClaimAge } from './socialSecurity.js';

export const SAMPLE_CLIENT = {
  name: 'Sample household',
  employer: 'private',
  takeHome: 8900, // monthly take-home pay today
  birthYear: 1961,
  retireAge: 65, // retirement and Social Security claiming age
  ssAtFra: 3000, // Social Security at full retirement age, from the SSA statement
  ss: 2600, // Social Security at the claiming age, per month (worked out from the two lines above)
  pension: 1200, // pension, per month (0 if none)
  pensionCola: false, // does the pension rise with inflation?
  invest: 800000, // 401(k), TSP, IRA, brokerage, total
  ppaAmount: 300000, // moved into the Private Pension Account
  ppaPayout: 1650, // its monthly payout, from a carrier quote
  ppaCola: false, // does the payout rise with inflation (an increasing-income rider)?
  bills: 5200, // must-pay bills, per month
  goal: 7000, // paycheck goal, per month
};

export const DEFAULT_MARKET = {
  start: 2000, // first calendar year of real history; 0 = steady average every year
  growth: 4, // real return used for steady years and years after the data ends, %
  inflation: 2.5, // inflation for steady years and years after the data ends, %
  drop: 0, // optional extra one-year drop, %
  dropAge: 65,
  method: 'pct', // 'pct' = take a % of each year's balance; 'fixed' = fill the gap to the goal
  rate: 4, // withdrawal %, for 'pct'
  startAge: 65,
  endAge: 95,
};

/** The market for one year of retirement: real return and inflation, in %. */
export function marketYear(market, i) {
  const age = market.startAge + i;
  const year = market.start ? market.start + i : null;
  const hist = year !== null && year <= LAST_YEAR;
  let ret = hist ? REAL_6040[year] : market.growth;
  let kind = hist ? 'history' : market.start ? 'projected' : 'average';
  if (market.drop > 0 && age === market.dropAge) {
    ret = -market.drop;
    kind = 'drop';
  }
  return { age, year, ret, kind, inflation: hist ? CPI[year] : market.inflation };
}

/**
 * Project one plan.
 * @param {object} p  guaranteed income and savings for this plan:
 *   { sources: [{ key, amount, cola }] monthly guaranteed income; cola = rises with inflation,
 *       otherwise fixed in dollars, so it loses value as prices rise.
 *     (or the shorthand { cola, fixed }: totals of each kind)
 *     invest: amount invested, bills, goal }
 */
export function project(p, marketIn = {}) {
  const m = { ...DEFAULT_MARKET, ...marketIn };
  const years = m.endAge - m.startAge + 1;
  const sources = p.sources ?? [
    { key: 'cola', amount: p.cola ?? 0, cola: true },
    { key: 'fixed', amount: p.fixed ?? 0, cola: false },
  ];
  const rows = [];
  let bal = p.invest;
  let priceLevel = 1; // prices relative to the first year of retirement
  let ranOutAt = null;
  for (let i = 0; i < years; i++) {
    const mk = marketYear(m, i);
    const by = {};
    let guaranteed = 0;
    for (const src of sources) {
      by[src.key] = src.cola ? src.amount : src.amount / priceLevel; // fixed dollars lose value as prices rise
      guaranteed += by[src.key];
    }
    let draw;
    if (m.method === 'pct') draw = (bal * m.rate) / 100;
    else {
      const need = Math.max(0, p.goal - guaranteed) * 12;
      draw = Math.min(need, bal);
      if (draw < need - 1 && ranOutAt === null) ranOutAt = mk.age;
    }
    bal = Math.max(0, (bal - draw) * (1 + mk.ret / 100));
    const income = guaranteed + draw / 12;
    rows.push({
      ...mk,
      sources: by,
      cola: sources.filter((x) => x.cola).reduce((a, x) => a + by[x.key], 0),
      fixed: sources.filter((x) => !x.cola).reduce((a, x) => a + by[x.key], 0),
      guaranteed,
      fromInvestments: draw / 12,
      income,
      shortfall: Math.max(0, p.bills - income),
      balance: bal,
    });
    priceLevel *= 1 + mk.inflation / 100;
  }
  const incomes = rows.map((r) => r.income);
  return {
    rows,
    summary: {
      guaranteedFirstYear: rows[0].guaranteed,
      guaranteedLastYear: rows[rows.length - 1].guaranteed,
      coveredPct: Math.round((rows[0].guaranteed / p.bills) * 100),
      coveredPctLastYear: Math.round((rows[rows.length - 1].guaranteed / p.bills) * 100),
      lowest: Math.min(...incomes),
      highest: Math.max(...incomes),
      yearsBelowBills: rows.filter((r) => r.income < p.bills - 0.5).length,
      investmentsRanOutAt: ranOutAt,
      endingBalance: bal,
      years,
    },
  };
}

/** Traditional (invest it all) vs Bulletproof Retirement Blueprint (part into a Private Pension Account). */
export function compare(clientIn = {}, marketIn = {}) {
  const c = { ...SAMPLE_CLIENT, ...clientIn };
  if (c.ssAtFra > 0) c.ss = Math.round(benefitAtClaimAge(c.ssAtFra, c.retireAge * 12, c.birthYear));
  const market = { ...marketIn, startAge: c.retireAge, dropAge: marketIn.dropAge ?? c.retireAge };
  const ppaAmount = Math.min(Math.max(0, c.ppaAmount), c.invest);
  const ppaPayout = ppaAmount > 0 ? c.ppaPayout : 0;
  const base = [
    { key: 'ss', amount: c.ss, cola: true },
    { key: 'pension', amount: c.pension, cola: !!c.pensionCola },
  ];
  const traditional = project({ sources: base, invest: c.invest, bills: c.bills, goal: c.goal }, market);
  const blueprint = project(
    {
      sources: [...base, { key: 'ppa', amount: ppaPayout, cola: !!c.ppaCola }],
      invest: c.invest - ppaAmount,
      bills: c.bills,
      goal: c.goal,
    },
    market,
  );
  return {
    client: { ...c, ppaAmount, ppaPayout },
    ppaAmountCapped: ppaAmount < c.ppaAmount,
    payoutRatePct: ppaAmount > 0 ? (ppaPayout * 12 * 100) / ppaAmount : 0,
    replacementPct: c.takeHome ? Math.round((c.goal / c.takeHome) * 100) : null,
    traditional,
    blueprint,
  };
}
