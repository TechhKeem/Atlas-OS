// Retirement paycheck projection: one row per year of retirement, in today's
// dollars. Used by every screen, so all of them show the same numbers.
import { REAL_6040, CPI, LAST_YEAR } from './history.js';
import { benefitAtClaimAge } from './socialSecurity.js';
import { stateTax as stateIncomeTax } from './stateTax.js';
import { bracketTax, standardDeduction, taxableSocialSecurity, exclusionPerMonth, RMD_DIVISOR, rmdStartAge } from './tax.js';
import { PRODUCTS, productPayout, productInputs, incomeBaseAtStart, contractLedger } from './products.js';

export const SAMPLE_CLIENT = {
  name: 'Sample household',
  employer: 'private',
  takeHome: 8900, // monthly take-home pay today
  birthYear: 1961,
  retireAge: 65, // retirement and Social Security claiming age
  ssAtFra: 1900, // their Social Security at full retirement age, from the SSA statement
  spouseSsAtFra: 1100, // spouse's own Social Security at full retirement age (married only; same age assumed)
  ss: 2600, // household Social Security at the claiming age, per month (worked out from the lines above)
  pension: 1200, // pension, per month (0 if none)
  pensionCola: false, // does the pension rise with inflation?
  pensionSurvivorPct: 50, // share of the pension that keeps paying the surviving spouse
  invest: 800000, // 401(k), TSP, IRA, brokerage, total
  ppaAmount: 300000, // moved into the Private Pension Account
  ppaPayout: 1650, // its monthly payout, from a carrier quote
  ppaCola: false, // does the payout rise with inflation (an increasing-income rider)?
  ppaJoint: true, // joint life: the payout keeps paying the surviving spouse
  bills: 5200, // must-pay bills, per month, paid with after-tax money
  goal: 7000, // paycheck goal, per month, after taxes
  survivorBillsPct: 80, // the survivor's bills and goal, as % of the couple's
  filing: 'joint', // 'joint' (married filing jointly) or 'single'
  pretaxPct: 85, // share of investments in pre-tax accounts (401(k), TSP, traditional IRA)
  dollars: 'check', // how charts show amounts: 'check' = the dollars on each check, bills rising with prices; 'today' = today's dollars (buying power)
  ppaProduct: 'custom', // American Equity product, or 'custom' for a typed-in quote (engine/products.js)
  ppaPretax: true, // Private Pension Account bought with pre-tax (IRA/401(k)) money
  state: 'GA', // state of residence (two-letter code); '' = use the flat rate below
  stateTax: 4, // flat state rate, %, used only when no state is picked
  contrib: 0, // yearly contributions to the investment accounts until retirement, in today's dollars
  // Also in the proposed plan (0 / 'none' = not used):
  esAmount: 0, // EstateShield 10 bought today for family, moved from investments (held, no income taken)
  lifeType: 'none', // 'none' | 'term' | 'perm' (permanent: IUL or whole life, with cash value)
  lifeDb: 0, // death benefit
  lifePremium: 0, // yearly premium, level dollars, paid from investments in the proposed plan
  lifeYears: 20, // years of premiums from today (term: also the length of the coverage)
  lifeCv: 0, // permanent: cash value today
  lifeCvRate: 5, // permanent: cash value growth % a year, net of policy charges (from the carrier illustration)
};

/** The client's age this year (never past the retirement age: already retired = retiring now). */
export const ageToday = (c) => Math.min(c.retireAge, Math.max(18, new Date().getFullYear() - c.birthYear));

/** Is a life insurance premium due at this age (premiums run for lifeYears from today)? */
export const lifePremiumDue = (c, age) => c.lifeType !== 'none' && c.lifePremium > 0 && age < ageToday(c) + (c.lifeYears ?? 0);

export const DEFAULT_MARKET = {
  start: 2000, // first calendar year of real history; 0 = steady average every year
  growth: 4, // real return used for steady years and years after the data ends, %
  inflation: 2.5, // inflation for steady years and years after the data ends, %
  drop: 0, // optional extra one-year drop, %
  dropAge: 65,
  method: 'pct', // 'pct' = take a % of each year's balance; 'fixed' = fill the gap to the goal
  basis: 'after', // 'after' = show income after taxes, 'before' = before taxes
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
 * Taxes for one year. `parts`: monthly gross amounts and how each is taxed:
 * [{ key, amount, kind: 'ss' | 'full' | 'none', exempt? (monthly tax-free part) }].
 * Returns monthly total tax and each part's share of it (split by taxable amount).
 */
export function yearTax(parts, t) {
  const yearly = (x) => x * 12;
  const taxablePart = {};
  let other = 0;
  for (const p of parts) {
    if (p.kind === 'full') { taxablePart[p.key] = yearly(Math.max(0, p.amount - (p.exempt ?? 0))); other += taxablePart[p.key]; }
    else if (p.kind === 'none') taxablePart[p.key] = 0;
  }
  const ss = parts.find((p) => p.kind === 'ss');
  if (ss) taxablePart[ss.key] = taxableSocialSecurity(yearly(ss.amount), other, t.filing, t.deflator);
  const gross = Object.values(taxablePart).reduce((a, x) => a + x, 0);
  const taxable = Math.max(0, gross - standardDeduction(t.filing, t.over65));
  const federal = bracketTax(taxable, t.filing);
  let state;
  if (t.state) {
    const pension = taxablePart.pension ?? 0;
    const ira = Object.entries(taxablePart).filter(([k]) => k !== 'pension' && (!ss || k !== ss.key)).reduce((a, [, v]) => a + v, 0);
    state = stateIncomeTax({ ssTaxableFederal: ss ? taxablePart[ss.key] : 0, pension, ira }, { code: t.state, filing: t.filing, age: t.age, people: t.filing === 'joint' ? 2 : 1, government: t.government, military: t.military });
  } else state = Math.max(0, taxable - (ss ? taxablePart[ss.key] : 0)) * ((t.stateTax ?? 0) / 100);
  const total = federal + state;
  const share = {};
  for (const p of parts) share[p.key] = gross > 0 ? (total * taxablePart[p.key]) / gross / 12 : 0;
  return { monthly: total / 12, federal: federal / 12, state: state / 12, share, effectivePct: gross > 0 ? (total / gross) * 100 : 0, taxableYearly: taxable, incomeYearly: gross };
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
  const tax = p.tax ?? { filing: 'joint', stateTax: 0, pretaxPct: 0, rmdAge: 200, people: 2 };
  const pretax = (tax.pretaxPct ?? 0) / 100;
  const basis = m.basis ?? 'after';
  const rows = [];
  let bal = p.invest;
  // A safe-growth contract (AssetShield): index credits never below 0%, up to a yearly cap.
  let safe = p.safe?.balance ?? 0;
  let priceLevel = p.price0 ?? 1; // prices relative to today (1 when retiring now)
  let ranOutAt = null;
  for (let i = 0; i < years; i++) {
    const mk = marketYear(m, i);
    // After the first spouse dies: each source pays its survivor amount, the survivor files single
    // and the household's bills change.
    const widowed = !!(p.deathAge && mk.age >= p.deathAge && tax.filing === 'joint');
    const bills = widowed ? (p.bills * (p.survivorBillsPct ?? 100)) / 100 : p.bills;
    const goal = widowed ? (p.goal * (p.survivorBillsPct ?? 100)) / 100 : p.goal;
    const by = {};
    let guaranteed = 0;
    for (const src of sources) {
      // A source that starts later (EstateShield income after 10 years) pays nothing before then.
      const amount = src.startAge && mk.age < src.startAge ? 0 : widowed ? src.afterDeath ?? src.amount : src.amount;
      // Fixed dollars lose buying power as prices rise; with inflation risk hidden, show the check amount.
      by[src.key] = src.cola || m.inflationRisk === false ? amount : amount / priceLevel;
      guaranteed += by[src.key];
    }
    const filing = widowed ? 'single' : tax.filing;
    const t = { filing, stateTax: tax.stateTax ?? 0, state: tax.state, age: mk.age, government: tax.government, military: tax.military, deflator: priceLevel, over65: mk.age >= 65 ? (filing === 'joint' ? 2 : 1) : 0 };
    const parts = (drawYear) => [
      ...sources.map((src) => ({ key: src.key, amount: by[src.key], kind: src.tax ?? 'none', exempt: src.exemptMonthly && i < src.exemptYears ? src.exemptMonthly / priceLevel : 0 })),
      { key: 'inv', amount: (drawYear / 12) * pretax, kind: 'full' },
      { key: 'safe', amount: safeDraw / 12, kind: p.safe?.pretax ? 'full' : 'none' },
    ];
    let safeDraw = 0;
    // Required minimum distribution from the pre-tax part of the investments.
    const rmd = mk.age >= (tax.rmdAge ?? 200) && RMD_DIVISOR[Math.min(mk.age, 100)] ? (bal * pretax) / RMD_DIVISOR[Math.min(mk.age, 100)] : 0;
    let draw;
    if (m.method === 'pct') {
      draw = (bal * m.rate) / 100;
      safeDraw = (safe * m.rate) / 100;
    }
    else {
      // Fill the gap to the goal: after taxes when showing after-tax income.
      const gap = Math.max(0, goal - guaranteed) * 12;
      let need = gap;
      if (basis === 'after') {
        for (let k = 0; k < 8; k++) { const tx = yearTax(parts(need), t); need = Math.max(0, (goal - guaranteed + tx.monthly) * 12); }
      }
      draw = Math.min(need, bal);
      safeDraw = Math.min(safe, need - draw);
      if (draw + safeDraw < need - 1 && ranOutAt === null) ranOutAt = mk.age;
    }
    const rmdTopUp = Math.max(0, rmd - draw * pretax);
    draw = Math.min(bal, draw + rmdTopUp);
    const tx = yearTax(parts(draw), t);
    // Other money out of the investments that isn't spending (life insurance premiums), in today's dollars.
    const out = p.outflow ? p.outflow(mk.age) / priceLevel : 0;
    bal = Math.max(0, (bal - draw - out) * (1 + mk.ret / 100));
    if (p.safe) {
      // Index credit: the nominal market return, floored at 0% and capped, then back to today's dollars.
      const nominal = (1 + mk.ret / 100) * (1 + mk.inflation / 100) - 1;
      const credited = Math.min(p.safe.capPct / 100, Math.max(0, nominal));
      safe = Math.max(0, (safe - safeDraw) * ((1 + credited) / (1 + mk.inflation / 100)));
    }
    const drawn = draw + safeDraw;
    const gross = guaranteed + drawn / 12;
    const net = {};
    for (const src of sources) net[src.key] = by[src.key] - (tx.share[src.key] ?? 0);
    const netInv = drawn / 12 - (tx.share.inv ?? 0) - (tx.share.safe ?? 0);
    const netGuaranteed = guaranteed - sources.reduce((a, src) => a + (tx.share[src.key] ?? 0), 0);
    const after = basis === 'after';
    const income = after ? gross - tx.monthly : gross;
    rows.push({
      ...mk,
      basis,
      widowed,
      bills,
      gross: { sources: by, guaranteed, fromInvestments: drawn / 12, income: gross },
      tax: tx.monthly,
      taxRatePct: tx.effectivePct,
      rmd: rmd / 12,
      rmdTopUp: rmdTopUp / 12,
      sources: after ? net : by,
      cola: sources.filter((x) => x.cola).reduce((a, x) => a + by[x.key], 0),
      fixed: sources.filter((x) => !x.cola).reduce((a, x) => a + by[x.key], 0),
      guaranteed: after ? netGuaranteed : guaranteed,
      fromInvestments: after ? netInv : drawn / 12,
      income,
      shortfall: Math.max(0, bills - income),
      balance: bal + safe,
      safeBalance: safe,
      price: priceLevel, // prices this year, relative to today: today's dollars x price = dollars of that year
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
      yearsBelowBills: rows.filter((r) => r.income < r.bills - 0.5).length,
      survivor: (() => {
        const before = rows.filter((r) => !r.widowed), after = rows.filter((r) => r.widowed);
        if (!after.length || !before.length) return null;
        const b = before[before.length - 1], a = after[0];
        return { age: a.age, incomeBefore: b.income, incomeAfter: a.income, guaranteedBefore: b.guaranteed, guaranteedAfter: a.guaranteed, bills: a.bills, coveredPct: Math.round((a.guaranteed / a.bills) * 100), taxBefore: b.tax, taxAfter: a.tax };
      })(),
      investmentsRanOutAt: ranOutAt,
      taxFirstYear: rows[0].tax,
      taxRateFirstYearPct: rows[0].taxRatePct,
      rmdFromAge: rows.find((r) => r.rmdTopUp > 0.5)?.age ?? null,
      endingBalance: bal + safe,
      years,
    },
  };
}

/** Traditional (invest it all) vs Bulletproof Retirement Blueprint (part into a Private Pension Account). */
export function compare(clientIn = {}, marketIn = {}) {
  const c = { ...SAMPLE_CLIENT, ...clientIn };
  const married = c.filing === 'joint';
  const own = c.ssAtFra > 0 ? Math.round(benefitAtClaimAge(c.ssAtFra, c.retireAge * 12, c.birthYear)) : 0;
  const spouse = married && c.spouseSsAtFra > 0 ? Math.round(benefitAtClaimAge(c.spouseSsAtFra, c.retireAge * 12, c.birthYear)) : 0;
  if (c.ssAtFra > 0) c.ss = own + spouse;
  // Survivor keeps the larger of the two checks (simplified survivor-benefit rule).
  const ssAfterDeath = c.ssAtFra > 0 ? Math.max(own, spouse) : c.ss;
  const deathAge = married && marketIn.deathAge ? marketIn.deathAge : null;
  const market = { ...marketIn, startAge: c.retireAge, dropAge: marketIn.dropAge ?? c.retireAge };
  const ppaAmount = Math.min(Math.max(0, c.ppaAmount), c.invest);
  const product = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const growth = product.kind === 'growth';
  const quoted = productPayout(ppaAmount, c);
  const ppaPayout = ppaAmount > 0 && !growth ? Math.round(quoted ?? c.ppaPayout) : 0;
  const base = [
    { key: 'ss', amount: c.ss, afterDeath: ssAfterDeath, cola: true, tax: 'ss' },
    { key: 'pension', amount: c.pension, afterDeath: (c.pension * (c.pensionSurvivorPct ?? 0)) / 100, cola: !!c.pensionCola, tax: 'full' },
  ];
  const pretaxDollars = (c.invest * Math.min(100, Math.max(0, c.pretaxPct))) / 100;
  const esAmount = Math.min(Math.max(0, c.esAmount ?? 0), c.invest - ppaAmount);
  const restToday = c.invest - ppaAmount - esAmount;
  // A Private Pension bought with pre-tax money comes out of the pre-tax accounts.
  const restPretaxToday = Math.min(restToday, c.ppaPretax ? Math.max(0, pretaxDollars - ppaAmount) : pretaxDollars);
  // From today to retirement: investments grow at the steady return, with yearly contributions, and the
  // proposed plan pays its life insurance premiums from them. A safe-growth contract (AssetShield) bought
  // today earns capped index credits, never below 0%. All in today's dollars.
  const m0 = { ...DEFAULT_MARKET, ...marketIn };
  const now = ageToday(c);
  const g = m0.growth / 100, inf = m0.inflation / 100, nomCredit = (1 + g) * (1 + inf) - 1;
  const lifePremium = (age) => (lifePremiumDue(c, age) ? c.lifePremium : 0); // level dollars of that year
  let tBal = c.invest, bBal = restToday, safe0 = growth ? ppaAmount : 0, price0 = 1;
  const accumulation = [];
  for (let age = now; age < c.retireAge; age++) {
    tBal = (tBal + (c.contrib ?? 0)) * (1 + g);
    bBal = Math.max(0, (bBal + (c.contrib ?? 0) - lifePremium(age) / price0) * (1 + g));
    if (growth) safe0 *= (1 + Math.min((product.capPct ?? 0) / 100, Math.max(0, nomCredit))) / (1 + inf);
    price0 *= 1 + inf;
    accumulation.push({ age, year: new Date().getFullYear() + age - now, traditional: tBal, blueprint: bBal, safe: safe0, price: price0 });
  }
  const tShare = c.invest ? pretaxDollars / c.invest : 0, bShare = restToday ? restPretaxToday / restToday : 0;
  const rest = bBal, restPretax = bBal * bShare;
  const taxFor = (pretaxPct) => ({ filing: c.filing, state: c.state, stateTax: c.stateTax, government: ['federal', 'state', 'teacher'].includes(c.employer), military: c.employer === 'military', pretaxPct, rmdAge: rmdStartAge(c.birthYear) });
  const exempt = !c.ppaPretax && ppaPayout > 0 ? exclusionPerMonth(ppaAmount, c.retireAge) : 0;
  const ppaStart = product.kind === 'income' || product.kind === 'legacy' ? productInputs(c).startAge : null;
  const ppa = { key: 'ppa', startAge: ppaStart && ppaStart > c.retireAge ? ppaStart : null, amount: ppaPayout, afterDeath: c.ppaJoint ? ppaPayout : 0, cola: !!c.ppaCola, tax: 'full', exemptMonthly: exempt, exemptYears: exempt ? Math.round(ppaAmount / (exempt * 12)) : 0 };
  const survivor = { deathAge, survivorBillsPct: c.survivorBillsPct ?? 100 };
  const traditional = project({ ...survivor, price0, sources: base, invest: tBal, bills: c.bills, goal: c.goal, tax: taxFor(tShare * 100) }, market);
  const blueprint = project(
    { ...survivor, price0, outflow: lifePremium, sources: growth ? base : [...base, ppa], invest: rest, safe: growth && ppaAmount > 0 ? { balance: safe0, capPct: product.capPct, pretax: !!c.ppaPretax } : null, bills: c.bills, goal: c.goal, tax: taxFor(bShare * 100) },
    market,
  );
  return {
    client: { ...c, ppaAmount, ppaPayout, esAmount, ssOwn: own, ssSpouse: spouse, ssAfterDeath, ageToday: now, investAtRetire: tBal, investPretaxAtRetire: tBal * tShare },
    accumulation,
    price0,
    atRetirement: { traditional: tBal, traditionalPretax: tBal * tShare, blueprint: rest, blueprintPretax: restPretax, safe: safe0 },
    ppaAmountCapped: ppaAmount < c.ppaAmount,
    payoutRatePct: ppaAmount > 0 ? (ppaPayout * 12 * 100) / ppaAmount : 0,
    product: { key: c.ppaProduct in PRODUCTS ? c.ppaProduct : 'custom', ...product, inputs: productInputs(c), incomeBase: incomeBaseAtStart(ppaAmount, c), ledger: contractLedger(ppaAmount, c) },
    replacementPct: c.takeHome ? Math.round((c.goal / c.takeHome) * 100) : null,
    traditional,
    blueprint,
  };
}
