// Net worth by age for the two plans, from the client's age today to 95: what the household owns
// each year, and what family would receive at each age.
// Current plan: the investments. Proposed plan: the investments left after the Private Pension
// Account (and any EstateShield 10) is bought and life insurance premiums are paid, plus each
// contract's account value and a permanent policy's cash value. Lifetime income keeps being paid after
// an income contract's value reaches zero, so the proposed plan also reports the income paid so far.
// Before taxes owed on pre-tax money.
// Same rules as the income charts: the same years, withdrawals and growth, values at the end of each
// year, and the same "Show amounts as" choice: the dollars of each year (default) or today's dollars.
// Years before retirement use the steady growth and inflation assumptions; retirement years use the
// chosen market history.
import { compare, marketYear, DEFAULT_MARKET, lifePremiumDue } from './plan.js';
import { PRODUCTS, productInputs } from './products.js';

const ES = PRODUCTS.ES10;

/** Every year from today's age to the end age: market return (real, %) and inflation (%). */
function timeline(r, marketIn) {
  const c = r.client;
  const m = { ...DEFAULT_MARKET, ...marketIn, startAge: c.retireAge, dropAge: marketIn.dropAge ?? c.retireAge };
  const out = r.accumulation.map((a) => ({ age: a.age, year: a.year, ret: m.growth, inflation: m.inflation, pre: true }));
  for (let i = 0; i <= m.endAge - m.startAge; i++) out.push({ ...marketYear(m, i), pre: false });
  return out;
}

const indexCredit = (y, capPct) => Math.min(capPct / 100, Math.max(0, (1 + y.ret / 100) * (1 + y.inflation / 100) - 1));

/**
 * Year-end values of the Private Pension Account, in dollars of each year, from purchase today:
 * index credits (never below 0%, up to the cap), less the rider fee and the lifetime payouts.
 * Null for growth contracts (their balance is in the plan's rows) or no contract.
 */
export function ppaValues(r, marketIn = {}) {
  const c = r.client;
  const product = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const premium = c.ppaAmount;
  if (!premium || product.kind === 'growth') return null;
  const tl = timeline(r, marketIn);
  const out = [];
  let price = 1, paidNom = 0, priceAtStart = null;
  if (product.kind === 'quote') {
    // A typed-in quote: income only from retirement, with no cash value (like an immediate annuity).
    for (const y of tl) {
      if (!y.pre) { priceAtStart ??= price; paidNom += c.ppaPayout * 12 * (c.ppaCola ? price / priceAtStart : 1); }
      price *= 1 + y.inflation / 100;
      out.push({ age: y.age, valueNom: 0, deathNom: 0, paidNom, price });
    }
    return out;
  }
  const x = productInputs(c);
  const cap = product.capPct ?? product.spCapPct ?? 5;
  let av = premium, iav = premium;
  for (const y of tl) {
    const yearN = y.age - x.issueAge + 1; // contract year
    const incomeOn = y.age >= x.startAge && c.ppaPayout > 0;
    if (incomeOn) priceAtStart ??= price;
    const payout = incomeOn ? c.ppaPayout * 12 * (c.ppaCola ? price / priceAtStart : 1) : 0;
    const fee = product.riderFeePct ? (iav * product.riderFeePct) / 100 : 0;
    av = Math.max(0, (av - fee - Math.min(av, payout)) * (1 + indexCredit(y, cap)));
    if (product.kind === 'income' && !incomeOn && yearN <= (product.rollupYears ?? 0)) iav += (premium * product.rollupPct) / 100;
    paidNom += payout;
    price *= 1 + y.inflation / 100;
    out.push({ age: y.age, valueNom: av, deathNom: av, paidNom, price }); // family receives the account value
  }
  return out;
}

/**
 * EstateShield 10 bought today for family and left to grow (no income taken): account value with
 * capped index credits; Benefits Account = premium + 35%, plus 150% of the interest credited; the
 * enhanced death benefit (75% of the Benefits Account, within the contract limits).
 */
export function estateValues(r, marketIn = {}) {
  const premium = r.client.esAmount;
  if (!premium) return null;
  const tl = timeline(r, marketIn);
  const out = [];
  let av = premium, bav = premium * (1 + ES.bavBonusPct / 100), price = 1;
  tl.forEach((y, i) => {
    const interest = av * indexCredit(y, ES.spCapPct);
    av += interest;
    bav += (interest * ES.bavMultiplierPct) / 100;
    const yearN = i + 1;
    const cash = av * (1 - (ES.surrender[yearN] ?? 0) / 100); // surrender charge for the coming year
    const limit = Math.min(2.5 * premium, Math.max(1.25 * cash, premium * Math.pow(1.1, yearN)));
    price *= 1 + y.inflation / 100;
    out.push({ age: y.age, valueNom: av, deathNom: Math.max(av, Math.min(0.75 * bav, limit)), price });
  });
  return out;
}

/**
 * Life insurance in the proposed plan. Term: death benefit while the term lasts, no cash value.
 * Permanent: cash value today plus each premium, growing at the net rate from the carrier
 * illustration; death benefit for life. Premiums are paid from the investments (see compare).
 */
export function lifeValues(r, marketIn = {}) {
  const c = r.client;
  if (c.lifeType === 'none' || !(c.lifeDb > 0)) return null;
  const tl = timeline(r, marketIn);
  const now = tl[0]?.age ?? c.retireAge;
  let cv = c.lifeType === 'perm' ? c.lifeCv ?? 0 : 0, price = 1, premiumsNom = 0;
  return tl.map((y) => {
    const due = lifePremiumDue(c, y.age);
    if (due) premiumsNom += c.lifePremium;
    if (c.lifeType === 'perm') cv = (cv + (due ? c.lifePremium : 0)) * (1 + (c.lifeCvRate ?? 0) / 100);
    const inForce = c.lifeType === 'perm' || y.age < now + (c.lifeYears ?? 0);
    price *= 1 + y.inflation / 100;
    return { age: y.age, valueNom: cv, deathNom: inForce ? Math.max(c.lifeDb, cv) : 0, premiumsNom, price };
  });
}

/** Rows for the 3D chart: current plan vs proposed plan, by age, from today to the end age. */
export function netWorth(clientIn, marketIn = {}) {
  const r = compare(clientIn, { ...marketIn, deathAge: null });
  const c = r.client;
  const ppa = ppaValues(r, marketIn), es = estateValues(r, marketIn), life = lifeValues(r, marketIn);
  const nominal = c.dollars !== 'today';
  const tl = timeline(r, marketIn);
  const pre = r.accumulation.length;
  let price = 1;
  const rows = tl.map((y, i) => {
    price *= 1 + y.inflation / 100; // prices at the end of this year, relative to today
    const k = nominal ? price : 1; // today's dollars -> shown dollars
    const show = (nom) => (nominal ? nom : nom / price); // dollars of that year -> shown dollars
    let currentReal, investReal, safeReal;
    if (y.pre) {
      const a = r.accumulation[i];
      currentReal = a.traditional; investReal = a.blueprint; safeReal = a.safe;
    } else {
      const tr = r.traditional.rows[i - pre], br = r.blueprint.rows[i - pre];
      currentReal = tr.balance; safeReal = br.safeBalance ?? 0; investReal = br.balance - safeReal;
    }
    const invest = investReal * k;
    const annuity = ppa ? show(ppa[i].valueNom) : safeReal * k;
    const estate = es ? show(es[i].valueNom) : 0;
    const cash = life ? show(life[i].valueNom) : 0;
    const current = currentReal * k;
    const family = {
      current,
      ppa: ppa ? show(ppa[i].deathNom) : safeReal * k,
      estate: es ? show(es[i].deathNom) : 0,
      life: life ? show(life[i].deathNom) : 0,
    };
    // A permanent policy's death benefit already includes its cash value: count it once.
    family.proposed = invest + family.ppa + family.estate + family.life;
    return {
      age: y.age, year: y.year, pre: y.pre, current, invest, annuity, estate, cash,
      proposed: invest + annuity + estate + cash, family,
      paid: ppa ? show(ppa[i].paidNom) : 0,
      premiums: life ? show(life[i].premiumsNom) : 0,
    };
  });
  const at = (age) => rows.find((x) => x.age === age) ?? rows[rows.length - 1];
  const product = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  return { r, rows, at, nominal, product, cashValueKnown: !!ppa && product.kind !== 'quote', hasEstate: !!es, life: life ? c.lifeType : null, ageToday: c.ageToday };
}
