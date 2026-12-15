// Net worth by age for the two plans, in today's dollars: what the household owns each year.
// Current plan: the investment balance. Proposed plan: the investments left after the Private
// Pension Account is bought, plus that contract's own value (cash value; for a growth contract its
// balance). Lifetime income keeps being paid after a contract's value reaches zero, so the proposed
// plan also reports the income it has paid so far. Before taxes owed on pre-tax money.
import { compare, marketYear, DEFAULT_MARKET } from './plan.js';
import { PRODUCTS, productInputs } from './products.js';

/**
 * Year-by-year value of the Private Pension Account (in today's dollars), using the same market
 * years as the plan: index credits are the market's nominal return, never below 0%, up to the cap.
 */
export function ppaValues(r, marketIn = {}) {
  const c = r.client;
  const product = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const m = { ...DEFAULT_MARKET, ...marketIn, startAge: c.retireAge, dropAge: marketIn.dropAge ?? c.retireAge };
  const years = m.endAge - m.startAge + 1;
  const premium = c.ppaAmount;
  const out = [];
  if (!premium || product.kind === 'growth') return null; // growth contracts are already in the plan's balance
  if (product.kind === 'quote') {
    // A typed-in quote: treated as income only, with no cash value (like an immediate annuity).
    let paid = 0, price = 1;
    for (let i = 0; i < years; i++) {
      const mk = marketYear(m, i);
      out.push({ age: mk.age, value: 0, paid });
      paid += (c.ppaPayout * 12) / (c.ppaCola ? 1 : price);
      price *= 1 + mk.inflation / 100;
    }
    return out;
  }
  const x = productInputs(c);
  const cap = (product.capPct ?? product.spCapPct ?? 5) / 100;
  let av = premium, iav = premium, price = 1, paid = 0;
  for (let i = 0; i < years; i++) {
    const mk = marketYear(m, i);
    const age = mk.age;
    const yearN = age - x.issueAge + 1; // contract year, if bought at today's age
    out.push({ age, value: av / price, paid });
    const incomeOn = age >= x.startAge && c.ppaPayout > 0;
    const payout = incomeOn ? (c.ppaPayout * 12 * (c.ppaCola ? price : 1)) : 0;
    const fee = product.riderFeePct ? (iav * product.riderFeePct) / 100 : 0;
    const nominal = (1 + mk.ret / 100) * (1 + mk.inflation / 100) - 1;
    const credit = Math.min(cap, Math.max(0, nominal));
    av = Math.max(0, (av - fee - Math.min(av, payout)) * (1 + credit));
    if (product.kind === 'income' && !incomeOn && yearN <= (product.rollupYears ?? 0)) iav += (premium * product.rollupPct) / 100;
    paid += payout / price;
    price *= 1 + mk.inflation / 100;
  }
  return out;
}

/** Rows for the 3D chart: current plan vs proposed plan, by age. */
export function netWorth(clientIn, marketIn = {}) {
  const r = compare(clientIn, { ...marketIn, deathAge: null });
  const ppa = ppaValues(r, marketIn);
  const t = r.traditional.rows, b = r.blueprint.rows;
  const rows = t.map((tr, i) => {
    const br = b[i];
    const invest = br.balance - (br.safeBalance ?? 0);
    const annuity = ppa ? ppa[i].value : br.safeBalance ?? 0;
    return { age: tr.age, year: tr.year, current: tr.balance, invest, annuity, proposed: invest + annuity, paid: ppa ? ppa[i].paid : 0 };
  });
  const at = (age) => rows.find((x) => x.age === age) ?? rows[rows.length - 1];
  return { r, rows, at, product: PRODUCTS[r.client.ppaProduct] ?? PRODUCTS.custom, cashValueKnown: !!ppa && (PRODUCTS[r.client.ppaProduct]?.kind ?? 'quote') !== 'quote' };
}
