import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REAL_6040, CPI, FIRST_YEAR, LAST_YEAR } from '../engine/history.js';
import { fullRetirementAgeMonths, benefitAtClaimAge } from '../engine/socialSecurity.js';
import { project, compare, SAMPLE_CLIENT } from '../engine/plan.js';

const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('history covers every year with known values', () => {
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    assert.equal(typeof REAL_6040[y], 'number', `return ${y}`);
    assert.equal(typeof CPI[y], 'number', `cpi ${y}`);
  }
  assert.equal(REAL_6040[2008], -14.0);
  assert.equal(REAL_6040[2022], -22.9);
});

test('Social Security full retirement age and claiming adjustments', () => {
  assert.equal(fullRetirementAgeMonths(1950), 792);
  assert.equal(fullRetirementAgeMonths(1957), 798);
  assert.equal(fullRetirementAgeMonths(1965), 804);
  // Born 1960+: claiming at 62 is 70% of the full benefit, at 70 it is 124%.
  near(benefitAtClaimAge(1000, 62 * 12, 1965), 700, 0.01);
  near(benefitAtClaimAge(1000, 70 * 12, 1965), 1240, 0.01);
  near(benefitAtClaimAge(1000, 65 * 12, 1965), 866.67, 0.01);
  near(benefitAtClaimAge(1000, 67 * 12, 1965), 1000, 0.01);
});

test('4% method with a steady return and no inflation keeps the balance flat at 4%', () => {
  const r = project({ cola: 3000, fixed: 0, invest: 1000000, bills: 5000, goal: 7000 }, { start: 0, growth: 4.1666667, inflation: 0 });
  near(r.rows[0].fromInvestments, 3333.33, 0.01);
  near(r.rows[30].fromInvestments, 3333.33, 1);
  assert.equal(r.summary.yearsBelowBills, 0);
});

test('fixed-dollar income loses value with inflation; COLA income does not', () => {
  const r = project({ cola: 1000, fixed: 1000, invest: 0, bills: 1, goal: 1 }, { start: 0, growth: 0, inflation: 3 });
  near(r.rows[0].fixed, 1000, 0.01);
  near(r.rows[1].fixed, 1000 / 1.03, 0.01);
  near(r.rows[30].fixed, 1000 / Math.pow(1.03, 30), 0.01);
  assert.equal(r.rows[30].cola, 1000);
});

test('fixed-paycheck method reports when investments run out', () => {
  const r = project({ cola: 3000, fixed: 0, invest: 200000, bills: 5000, goal: 7000 }, { start: 0, growth: 0, inflation: 0, method: 'fixed' });
  // 48,000 a year from 200,000: four full years (65-68), short from 69.
  assert.equal(r.summary.investmentsRanOutAt, 69);
});

test('extra drop overrides history in the chosen year', () => {
  const r = project({ cola: 0, fixed: 0, invest: 100000, bills: 1, goal: 1 }, { start: 2000, drop: 30, dropAge: 66 });
  assert.equal(r.rows[1].ret, -30);
  assert.equal(r.rows[1].kind, 'drop');
  assert.equal(r.rows[0].kind, 'history');
  assert.equal(r.rows[30].kind, 'projected');
});

test('compare caps the Private Pension amount at what the client has', () => {
  const c = compare({ invest: 100000, ppaAmount: 250000 });
  assert.equal(c.client.ppaAmount, 100000);
  assert.equal(c.ppaAmountCapped, true);
  near(c.blueprint.rows[0].balance, 0, 0.01);
});

test('sample household: guaranteed income and coverage in year one', () => {
  const c = compare(SAMPLE_CLIENT, { start: 1966, basis: 'before' });
  near(c.traditional.summary.guaranteedFirstYear, 3800, 0.01);
  near(c.blueprint.summary.guaranteedFirstYear, 5450, 0.01);
  assert.equal(c.traditional.summary.coveredPct, 73);
  assert.equal(c.blueprint.summary.coveredPct, 105);
  assert.equal(c.replacementPct, 79);
  near(c.payoutRatePct, 6.6, 0.01);
});

test('Social Security in compare follows the claiming age', () => {
  assert.equal(compare({ ssAtFra: 3000, spouseSsAtFra: 0, birthYear: 1961, retireAge: 62 }).client.ss, 2100);
  assert.equal(compare({ ssAtFra: 3000, spouseSsAtFra: 0, birthYear: 1961, retireAge: 70 }).client.ss, 3720);
  const c = compare({ retireAge: 67 });
  assert.equal(c.traditional.rows[0].age, 67);
  assert.equal(c.traditional.rows.length, 29);
});

test('Private Pension payout without an inflation rider loses value; with one it keeps it', () => {
  const level = compare({}, { start: 1966 });
  const rising = compare({ ppaCola: true }, { start: 1966 });
  assert.ok(level.blueprint.rows[20].gross.sources.ppa < 700);
  assert.equal(rising.blueprint.rows[20].gross.sources.ppa, 1650);
});

import { bracketTax, standardDeduction, taxableSocialSecurity, rmdStartAge } from '../engine/tax.js';
import { yearTax } from '../engine/plan.js';

test('federal brackets and deductions (2026 tables)', () => {
  near(bracketTax(24800, 'joint'), 2480, 0.01);
  near(bracketTax(100800, 'joint'), 2480 + 76000 * 0.12, 0.01);
  near(bracketTax(50000, 'single'), 1240 + 37600 * 0.12, 0.01);
  assert.equal(standardDeduction('joint', 2), 35500);
  assert.equal(standardDeduction('single', 1), 18150);
});

test('taxable Social Security follows the Publication 915 worksheet', () => {
  assert.equal(taxableSocialSecurity(30000, 10000, 'joint'), 0); // provisional 25,000 under 32,000
  near(taxableSocialSecurity(30000, 25000, 'joint'), 4000, 0.01); // provisional 40,000: half of 8,000
  near(taxableSocialSecurity(30000, 60000, 'joint'), 25500, 0.01); // capped at 85%
  // Thresholds lose value with inflation: same income, more of it taxable later.
  assert.ok(taxableSocialSecurity(30000, 25000, 'joint', 1.5) > 4000);
});

test('RMD start age by birth year', () => {
  assert.equal(rmdStartAge(1955), 73);
  assert.equal(rmdStartAge(1961), 75);
});

test('yearTax splits the tax across income by taxable amount', () => {
  const t = yearTax([{ key: 'ss', amount: 2600, kind: 'ss' }, { key: 'pension', amount: 1200, kind: 'full' }, { key: 'inv', amount: 1500, kind: 'full' }], { filing: 'joint', stateTax: 0, deflator: 1, over65: 2 });
  assert.ok(t.monthly > 0);
  near(t.share.ss + t.share.pension + t.share.inv, t.monthly, 0.001);
});

test('after-tax income is lower than before-tax, and RMDs raise late withdrawals', () => {
  const after = compare({}, { start: 0 });
  const before = compare({}, { start: 0, basis: 'before' });
  assert.ok(after.traditional.rows[0].income < before.traditional.rows[0].income);
  near(after.traditional.rows[0].income + after.traditional.rows[0].tax, before.traditional.rows[0].income, 0.01);
  // Born 1961: RMDs from 75; at 85 the divisor (16.0) forces more than 4% out of pre-tax money.
  const r85 = before.traditional.rows.find((r) => r.age === 85);
  assert.ok(r85.rmdTopUp > 0);
});

test('fixed-paycheck method reaches the after-tax goal', () => {
  const c = compare({}, { start: 0, method: 'fixed' });
  near(c.traditional.rows[0].income, 7000, 1);
});

import { stateTax, STATES, stateSummary } from '../engine/stateTax.js';

test('state list and no-tax states', () => {
  assert.equal(STATES.length, 51);
  assert.equal(stateTax({ ssTaxableFederal: 20000, pension: 50000, ira: 50000 }, { code: 'TX', filing: 'joint', age: 65 }), 0);
  assert.equal(stateTax({ ssTaxableFederal: 20000, pension: 50000, ira: 50000 }, { code: 'WA', filing: 'joint', age: 65 }), 0);
});

test('state retirement exclusions', () => {
  const inc = { ssTaxableFederal: 20000, pension: 30000, ira: 40000 };
  assert.equal(stateTax(inc, { code: 'IL', filing: 'joint', age: 66 }), 0); // all retirement income exempt
  assert.equal(stateTax(inc, { code: 'GA', filing: 'joint', age: 66 }), 0); // 2 x $65,000 covers $70,000
  // Georgia under 65 gets no exclusion here: (70,000 - 24,000) x 5.19%
  near(stateTax(inc, { code: 'GA', filing: 'joint', age: 60 }), 46000 * 0.0519, 0.01);
  // North Carolina: flat 3.99% after the $25,500 joint standard deduction; Social Security not taxed.
  near(stateTax(inc, { code: 'NC', filing: 'joint', age: 66 }), (70000 - 25500) * 0.0399, 0.01);
  // New York: government pension exempt; $20,000 a person of IRA income exempt.
  near(stateTax(inc, { code: 'NY', filing: 'joint', age: 66, government: true }), 0, 0.01);
  assert.ok(stateSummary('GA').includes('$65,000'));
});

test('survivor: smaller Social Security check stops, pension drops to its survivor share, joint payout continues, filing turns single', () => {
  const c = compare({}, { start: 0, deathAge: 75, basis: 'before' });
  const t74 = c.traditional.rows.find((r) => r.age === 74), t75 = c.traditional.rows.find((r) => r.age === 75);
  assert.equal(c.client.ssOwn + c.client.ssSpouse, c.client.ss);
  assert.equal(t75.gross.sources.ss, Math.max(c.client.ssOwn, c.client.ssSpouse));
  assert.ok(t75.gross.sources.pension < t74.gross.sources.pension * 0.55);
  assert.equal(t75.widowed, true);
  assert.equal(t75.bills, 5200 * 0.8);
  const b75 = c.blueprint.rows.find((r) => r.age === 75);
  assert.ok(b75.gross.sources.ppa > 1000); // joint life keeps paying (level payout, after inflation)
  const single = compare({ ppaJoint: false }, { start: 0, deathAge: 75 });
  assert.equal(single.blueprint.rows.find((r) => r.age === 75).gross.sources.ppa, 0);
  assert.ok(c.blueprint.summary.survivor.incomeAfter < c.blueprint.summary.survivor.incomeBefore);
});

test('single filers ignore the survivor scenario', () => {
  const c = compare({ filing: 'single' }, { start: 0, deathAge: 75 });
  assert.equal(c.traditional.rows.some((r) => r.widowed), false);
  assert.equal(c.client.ssSpouse, 0);
});

// ---------- American Equity products (official rate sheets) ----------
import { productPayout, contractLedger, is10PayoutPct, es10PayoutPct } from '../engine/products.js';

test('IncomeShield payout table matches the rate sheet', () => {
  assert.equal(is10PayoutPct(60, 10, false), 8.43); // brochure example: issue 60, income at 70
  assert.equal(is10PayoutPct(65, 0, false), 7.04);
  assert.equal(is10PayoutPct(55, 10, true), 7.23); // brochure: Kevin & Kelsey, joint
  assert.equal(is10PayoutPct(40, 0, false), null); // income can't start before 50
});

test('IncomeShield: 10% simple roll-up and the table factor', () => {
  const now = new Date().getFullYear();
  const c = { ...SAMPLE_CLIENT, ppaProduct: 'IS10', birthYear: now - 60, retireAge: 65, ppaJoint: false };
  // 5 years at 10% simple: 300,000 x 1.5 = 450,000; issue 60, 5 completed years: 7.28% -> 2,730 a month
  assert.equal(Math.round(productPayout(300000, c) * 100) / 100, 2730);
  assert.equal(compare(c).client.ppaPayout, 2730);
});

test('EstateShield: income waits 10 years, then pays from the Benefits Account', () => {
  const now = new Date().getFullYear();
  const c = { ...SAMPLE_CLIENT, ppaProduct: 'ES10', birthYear: now - 65, retireAge: 65, ppaJoint: false, ppaCreditPct: 0 };
  // no interest: BAV = 300,000 x 1.35 = 405,000; income at 75: 5.5% -> 1,856.25 a month
  assert.equal(es10PayoutPct(75, false), 5.5);
  assert.equal(Math.round(productPayout(300000, c) * 100) / 100, 1856.25);
  const r = compare(c, { start: 2000 });
  assert.equal(r.blueprint.rows[0].gross.sources.ppa, 0); // nothing before 75
  assert.ok(r.blueprint.rows[10].gross.sources.ppa > 0);
});

test('AssetShield: no lifetime income, no losses, surrender schedule by state', () => {
  const r = compare({ ...SAMPLE_CLIENT, ppaProduct: 'AS7' }, { start: 2008 });
  assert.equal(r.client.ppaPayout, 0);
  assert.equal(r.blueprint.summary.guaranteedFirstYear, r.traditional.summary.guaranteedFirstYear);
  assert.ok(r.blueprint.rows[0].safeBalance >= 300000 * 0.96 * 0.95);
  const led = contractLedger(300000, { ...SAMPLE_CLIENT, ppaProduct: 'AS7' });
  assert.equal(led[0].surrenderPct, 9.2);
  assert.equal(Math.round(led[0].cashValue), 272400);
  assert.equal(led[7].surrenderPct, 0);
  assert.equal(contractLedger(300000, { ...SAMPLE_CLIENT, ppaProduct: 'AS10', state: 'GA' })[0].surrenderPct, 12);
  assert.equal(contractLedger(300000, { ...SAMPLE_CLIENT, ppaProduct: 'AS10', state: 'TX' })[0].surrenderPct, 9.2);
});

test('hiding inflation risk shows a level payout at its check amount every year', () => {
  const shown = compare({ ...SAMPLE_CLIENT }, { start: 2000, basis: 'before' });
  const hidden = compare({ ...SAMPLE_CLIENT, showInflation: false }, { start: 2000, basis: 'before' });
  const last = (r) => r.blueprint.rows[r.blueprint.rows.length - 1].sources.ppa;
  assert.ok(last(shown) < 1650 * 0.7);
  assert.equal(Math.round(last(hidden)), 1650);
});

// ---------- Roth conversions ----------
import { rothPlan, rothWindow, IRMAA_2026 } from '../engine/roth.js';

test('Roth conversions only happen inside the chosen window', () => {
  const win = rothWindow(SAMPLE_CLIENT);
  const p = rothPlan(SAMPLE_CLIENT, { ...SAMPLE_CLIENT.market, start: 2000 }, { bracket: 12 });
  assert.ok(p.convYears.length > 0);
  for (const r of p.with.rows) if (r.conversion > 0) assert.ok(r.age >= win.first && r.age <= win.last, `age ${r.age}`);
  assert.ok(p.without.rows.every((r) => !r.conversion));
});

test('Roth conversions reduce the first required withdrawal', () => {
  const p = rothPlan(SAMPLE_CLIENT, { ...SAMPLE_CLIENT.market, start: 2000 }, { bracket: 22 });
  assert.ok(p.with.rmdFirst < p.without.rmdFirst);
  assert.ok(p.with.converted > 0 && p.taxNow > 0);
});

test('Medicare surcharge guard keeps conversion-year income under the IRMAA line', () => {
  const big = { ...SAMPLE_CLIENT, invest: 3000000, ppaAmount: 0 };
  const p = rothPlan(big, { ...big.market, start: 2000 }, { bracket: 24, irmaa: true });
  for (const r of p.with.rows) if (r.conversion > 0 && r.age >= 63) assert.ok(r.incomeYearly <= IRMAA_2026[big.filing] + 1, `age ${r.age}: ${r.incomeYearly}`);
  assert.equal(p.with.irmaaYears, 0);
});

test('Roth bonus annuity: a new contract and bonus for each conversion year, tax unchanged', async () => {
  const { BONUS_TERMS } = await import('../engine/products.js');
  const c = { ...SAMPLE_CLIENT, ppaProduct: 'IS10' };
  const m = { ...c.market, start: 2000 };
  const plain = rothPlan(c, m, { bracket: 12 });
  const b = rothPlan(c, m, { bracket: 12, bonus: 'ASB10' });
  assert.equal(b.bonus.contracts.length, b.convYears.length);
  assert.ok(Math.abs(b.taxNow - plain.taxNow) < 1, 'the bonus does not change the tax owed');
  assert.ok(Math.abs(b.bonus.total - plain.with.converted * 0.17) < 1);
  assert.equal(b.bonus.vestedBy(b.convYears[0].age), 0, 'nothing vested in year 1');
  assert.ok(Math.abs(b.bonus.vestedBy(b.bonus.fullyVestedAge) - b.bonus.total) < 1);
  assert.deepEqual(BONUS_TERMS.surrender, [9.1, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  const e = rothPlan(c, m, { bracket: 12, bonus: 'ASB10E' });
  assert.ok(Math.abs(e.bonus.total - plain.with.converted * 0.24) < 1);
});

test('Roth bonus options: 10% income roll-up and 35% legacy bonus are not cash', () => {
  const c = { ...SAMPLE_CLIENT, ppaProduct: 'IS10' };
  const m = { ...c.market, start: 0 };
  const inc = rothPlan(c, m, { bracket: 12, bonus: 'IS10' });
  assert.equal(inc.bonus.type, 'income');
  assert.ok(Math.abs(inc.bonus.total - inc.with.converted) < 1, '10% a year for 10 years doubles the income account');
  assert.ok(inc.bonus.incomeYearly > 0 && inc.bonus.incomeFromAge === inc.convYears[0].age + 10);
  assert.equal(inc.bonus.vestedBy(90), 0);
  const leg = rothPlan(c, m, { bracket: 12, bonus: 'ES10' });
  assert.equal(leg.bonus.type, 'legacy');
  assert.ok(Math.abs(leg.bonus.total - leg.with.converted * 0.35) < 1);
  for (const k of leg.bonus.contracts) assert.ok(k.toFamily <= k.premium * 2.5 + 1, 'death benefit capped at 250% of premium');
});

test('Net worth: proposed plan counts the Private Pension Account value', async () => {
  const { netWorth } = await import('../engine/networth.js');
  const m = { ...SAMPLE_CLIENT.market, start: 0 };
  const is = netWorth({ ...SAMPLE_CLIENT, ppaProduct: 'IS10' }, m);
  assert.equal(is.rows.length, 31);
  assert.ok(is.rows[0].annuity > 0 && is.rows[0].annuity <= SAMPLE_CLIENT.ppaAmount * 1.06, 'first year ends near the premium');
  const flat = netWorth({ ...SAMPLE_CLIENT, ppaProduct: 'IS10', showInflation: false }, m);
  assert.ok(flat.at(80).current > is.at(80).current, 'inflation switch off: dollars of each year, like the income charts');
  assert.ok(is.at(95).annuity < is.rows[0].annuity, 'income payouts draw the contract value down');
  assert.ok(is.at(95).paid > 0);
  const quote = netWorth({ ...SAMPLE_CLIENT, ppaProduct: 'custom' }, m);
  assert.ok(quote.rows.every((x) => x.annuity === 0), 'a typed-in quote has no cash value');
  const growth = netWorth({ ...SAMPLE_CLIENT, ppaProduct: 'AS10' }, m);
  for (const x of growth.rows) assert.ok(Math.abs(x.proposed - (x.invest + x.annuity)) < 0.01);
});
