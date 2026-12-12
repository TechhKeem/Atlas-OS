// Roth conversion planner: convert part of the pre-tax savings to Roth in the low-income years
// (after retirement, before required minimum distributions), paying the tax at today's lower rate
// so that less is forced out, and taxed, later. Compares "no conversions" with "convert up to the
// top of a tax bracket each year", on the Bulletproof Retirement Blueprint plan.
// Simplified: in today's dollars; the conversion tax is paid from after-tax/Roth savings; the
// survivor case and capital gains are left out. General information, not tax advice.
import { compare, yearTax, marketYear, DEFAULT_MARKET } from './plan.js';
import { BRACKETS, RMD_DIVISOR, rmdStartAge } from './tax.js';
import { PRODUCTS, productInputs, BONUS_PRODUCTS, BONUS_TERMS, bonusVestPct, is10PayoutPct } from './products.js';

// Medicare Part B/D surcharge (IRMAA) starts above this income, two years earlier (2026 premiums).
export const IRMAA_2026 = { single: 109000, joint: 218000 };
// Tax rate assumed for heirs who inherit pre-tax money (most must empty it within 10 years).
export const HEIR_TAX_PCT = 24;

export const DEFAULT_ROTH = { bracket: 22, startAge: null, endAge: null, irmaa: true, inPresentation: false, bonus: 'none' };

export function rothWindow(c) {
  const rmdAge = rmdStartAge(c.birthYear);
  return { first: c.retireAge, last: Math.max(c.retireAge, rmdAge - 1), rmdAge };
}

export function rothPlan(clientIn, marketIn = {}, optsIn = {}) {
  const r = compare(clientIn, { ...marketIn, deathAge: null });
  const c = r.client;
  const o = { ...DEFAULT_ROTH, ...(clientIn.roth || {}), ...optsIn };
  const win = rothWindow(c);
  const startAge = o.startAge ?? win.first;
  const endAge = o.endAge ?? win.last;
  const m = { ...DEFAULT_MARKET, ...marketIn, startAge: c.retireAge, dropAge: marketIn.dropAge ?? c.retireAge };
  const product = PRODUCTS[c.ppaProduct] ?? PRODUCTS.custom;
  const growth = product.kind === 'growth';
  // Same split of savings as the Blueprint plan.
  const pretaxDollars = (c.invest * Math.min(100, Math.max(0, c.pretaxPct))) / 100;
  const ppaAmount = growth ? 0 : r.client.ppaAmount;
  const rest = c.invest - ppaAmount;
  const restPretax = c.ppaPretax && !growth ? Math.max(0, pretaxDollars - ppaAmount) : Math.min(rest, pretaxDollars);
  const ppaStart = !growth && (product.kind === 'income' || product.kind === 'legacy') ? productInputs(c).startAge : c.retireAge;
  const top = BRACKETS[c.filing].find(([, rate]) => Math.round(rate * 100) === o.bracket)?.[0] ?? 0;
  const years = m.endAge - m.startAge + 1;

  // bonusKey: each year's conversion buys a new Roth bonus annuity (BONUS_PRODUCTS), credited with
  // its first-year premium bonus, growing at capped index credits (never below 0%), less any rider fee.
  function run(convert, bonusKey = null) {
    const bp = BONUS_PRODUCTS[bonusKey] ?? null;
    let P = restPretax, F = rest - restPretax, price = 1;
    const contracts = [];
    const B = () => contracts.reduce((a, k) => a + k.nom, 0) / price; // contracts are kept in dollars of each year
    let lifetimeTax = 0, converted = 0;
    const rows = [];
    for (let i = 0; i < years; i++) {
      const mk = marketYear(m, i);
      const age = mk.age;
      const fixed = (x) => (c.showInflation === false ? x : x / price);
      const ss = c.ss;
      const pension = c.pensionCola ? c.pension : fixed(c.pension);
      const ppa = age >= ppaStart ? (c.ppaCola ? r.client.ppaPayout : fixed(r.client.ppaPayout)) : 0;
      const t = { filing: c.filing, state: c.state, stateTax: c.stateTax, age, deflator: price, over65: age >= 65 ? (c.filing === 'joint' ? 2 : 1) : 0, government: ['federal', 'state', 'teacher'].includes(c.employer), military: c.employer === 'military' };
      const total = P + F + B();
      const draw = m.method === 'pct' ? (total * m.rate) / 100 : Math.min(total, Math.max(0, c.goal - ss - pension - ppa) * 12);
      let pDraw = total > 0 ? (draw * P) / total : 0;
      const rmd = age >= win.rmdAge && RMD_DIVISOR[Math.min(age, 100)] ? P / RMD_DIVISOR[Math.min(age, 100)] : 0;
      pDraw = Math.min(P, Math.max(pDraw, rmd));
      const fDraw = Math.min(F, Math.max(0, draw - pDraw));
      const bNow = B();
      const bDraw = Math.min(bNow, Math.max(0, draw - pDraw - fDraw));
      const taxFor = (x) => yearTax([
        { key: 'ss', amount: ss, kind: 'ss' },
        { key: 'pension', amount: pension, kind: 'full' },
        { key: 'ppa', amount: ppa, kind: c.ppaPretax ? 'full' : 'none' },
        { key: 'inv', amount: pDraw / 12, kind: 'full' },
        { key: 'conv', amount: x / 12, kind: 'full' },
      ], t);
      const base = taxFor(0);
      let x = 0;
      if (convert && age >= startAge && age <= endAge && P - pDraw > 1 && base.taxableYearly < top) {
        const ok = (amt) => {
          const tx = taxFor(amt);
          if (tx.taxableYearly > top + 1) return false;
          if (o.irmaa && age >= 63 && tx.incomeYearly > IRMAA_2026[c.filing]) return false;
          return (tx.monthly - base.monthly) * 12 <= F - fDraw; // tax paid from after-tax money
        };
        let lo = 0, hi = P - pDraw;
        if (ok(hi)) lo = hi;
        else for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
        x = Math.floor(lo / 100) * 100;
      }
      const tx = x ? taxFor(x) : base;
      const yearTaxTotal = tx.monthly * 12;
      const extra = yearTaxTotal - base.monthly * 12;
      lifetimeTax += yearTaxTotal;
      converted += x;
      rows.push({ age, year: mk.year, pretax: P, roth: F + bNow, annuity: bNow, bonus: bp && x ? (x * bp.bonusPct) / 100 : 0, rmd, conversion: x, tax: yearTaxTotal, conversionTax: extra, incomeYearly: tx.incomeYearly, irmaaRisk: age >= 63 && tx.incomeYearly > IRMAA_2026[c.filing] });
      const g = 1 + mk.ret / 100;
      P = Math.max(0, (P - pDraw - x) * g);
      if (bp) {
        const nominal = (1 + mk.ret / 100) * (1 + mk.inflation / 100) - 1;
        const credit = Math.min(bp.capPct / 100, Math.max(0, nominal));
        const joint = c.filing === 'joint' && !!c.ppaJoint;
        let freed = 0, income = 0;
        for (const k of contracts) {
          if (k.done) continue;
          const y = age - k.age + 1; // contract year now
          k.nom = Math.max(0, k.nom - (bNow > 0 ? (bDraw * price * k.nom) / (bNow * price) : 0));
          if (bp.type === 'income' && y > bp.rollupYears) {
            // Lifetime income from the Income Account Value, tax-free inside a Roth; paid by the
            // insurer for life even after the contract value reaches zero.
            const pay = (k.iav * (is10PayoutPct(Math.min(80, Math.max(40, k.age)), bp.rollupYears, joint) ?? 0)) / 100;
            income += pay;
            k.paid = (k.paid ?? 0) + pay / price;
            if (!k.firstPay) k.firstPay = pay / price;
            k.nom = Math.max(0, k.nom - pay);
          }
          const fee = bp.type === 'income' ? (k.iav * bp.feePct) / 100 : y <= BONUS_TERMS.feeYears ? (k.nom * bp.feePct) / 100 : 0;
          const interest = Math.max(0, k.nom - fee) * credit;
          k.nom = Math.max(0, k.nom - fee + interest);
          if (bp.type === 'income' && y <= bp.rollupYears) k.iav += (k.premNom * bp.bonusPct) / 100;
          if (bp.type === 'legacy') k.bav += (interest * bp.multiplierPct) / 100;
          // A cash-bonus contract's value moves back to the investment mix after its 10-year term.
          if (bp.type === 'cash' && y >= BONUS_TERMS.years) { freed += k.nom / price; k.nom = 0; k.done = true; }
        }
        if (x) {
          const premNom = x * price;
          contracts.push({
            age, year: mk.year, premium: x, premNom,
            bonus: bp.type === 'cash' ? (x * bp.bonusPct) / 100 : bp.type === 'legacy' ? (x * bp.bonusPct) / 100 : x * (bp.bonusPct / 100) * bp.rollupYears,
            nom: premNom * (1 + (bp.type === 'cash' ? bp.bonusPct / 100 : 0)),
            iav: premNom, bav: premNom * (1 + bp.bonusPct / 100),
          });
        }
        F = Math.max(0, (F - fDraw - extra) * g) + freed + income / (price * (1 + mk.inflation / 100));
      } else F = Math.max(0, (F - fDraw + x - extra) * g);
      price *= 1 + mk.inflation / 100;
    }
    const heirTax = (P * HEIR_TAX_PCT) / 100;
    // What the bonus contracts pass to family: the contract value with no surrender charge (a cash
    // bonus fully vested), or EstateShield's enhanced death benefit when it is larger.
    for (const k of contracts) {
      if (k.done) continue;
      let toFamily = k.nom;
      if (bp?.type === 'legacy') {
        const y = years - (k.age - m.startAge);
        const limit = Math.min(2.5 * k.premNom, Math.max(1.25 * k.nom, k.premNom * Math.pow(1.1, y - 1)));
        toFamily = Math.max(k.nom, Math.min(0.75 * k.bav, limit));
      }
      k.toFamily = toFamily / price;
      F += k.toFamily;
    }
    const rmdAt = (a) => rows.find((row) => row.age === a)?.rmd ?? 0;
    return {
      rows, lifetimeTax, heirTax, totalTax: lifetimeTax + heirTax, converted,
      endPretax: P, endRoth: F, leftForFamily: F + P - heirTax,
      rmdFirst: rmdAt(win.rmdAge), rmd80: rmdAt(80), rmd85: rmdAt(85),
      irmaaYears: rows.filter((row) => row.irmaaRisk).length,
      contracts: contracts.map((k) => ({
        age: k.age, year: k.year, premium: k.premium, bonus: k.bonus, vestedAge: k.age + BONUS_TERMS.years,
        incomeAge: k.age + (bp?.rollupYears ?? 0), incomeYearly: k.firstPay ?? 0,
        incomePaid: k.paid ?? 0, toFamily: k.toFamily ?? 0,
      })),
      bonusTotal: contracts.reduce((a, k) => a + k.bonus, 0),
    };
  }

  const bonusKey = BONUS_PRODUCTS[o.bonus] ? o.bonus : null;
  const without = run(false), withConv = run(true, bonusKey);
  const plainConv = bonusKey ? run(true) : withConv;
  const convYears = withConv.rows.filter((row) => row.conversion > 0);
  return {
    client: c,
    opts: { ...o, startAge, endAge },
    window: win,
    bracketTop: top,
    without,
    with: withConv,
    convYears,
    avgConversion: convYears.length ? withConv.converted / convYears.length : 0,
    taxNow: convYears.reduce((a, row) => a + row.conversionTax, 0),
    savings: without.totalTax - withConv.totalTax,
    familyGain: withConv.leftForFamily - without.leftForFamily,
    startPretax: restPretax,
    bonus: bonusKey ? (() => {
      const taxNow = convYears.reduce((a, row) => a + row.conversionTax, 0);
      const total = withConv.bonusTotal;
      const bp = BONUS_PRODUCTS[bonusKey];
      const vestedBy = (age) => (bp.type === 'cash' ? withConv.contracts.reduce((a, k) => a + (k.bonus * bonusVestPct(age - k.age + 1)) / 100, 0) : 0);
      return {
        key: bonusKey, ...BONUS_PRODUCTS[bonusKey], terms: BONUS_TERMS,
        contracts: withConv.contracts, total, taxNow,
        netCost: taxNow - total,
        netCostPct: withConv.converted ? ((taxNow - total) / withConv.converted) * 100 : 0,
        taxPct: withConv.converted ? (taxNow / withConv.converted) * 100 : 0,
        vestedBy, fullyVestedAge: Math.max(...withConv.contracts.map((k) => k.vestedAge)),
        familyGainVsPlain: withConv.leftForFamily - plainConv.leftForFamily,
        plainFamily: plainConv.leftForFamily,
        incomeYearly: withConv.contracts.reduce((a, k) => a + k.incomeYearly, 0),
        incomeFromAge: withConv.contracts.length ? Math.min(...withConv.contracts.map((k) => k.incomeAge)) : null,
        legacyToFamily: withConv.contracts.reduce((a, k) => a + k.toFamily, 0),
      };
    })() : null,
  };
}
