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
  const c = compare(SAMPLE_CLIENT, { start: 1966 });
  near(c.traditional.summary.guaranteedFirstYear, 3800, 0.01);
  near(c.blueprint.summary.guaranteedFirstYear, 5450, 0.01);
  assert.equal(c.traditional.summary.coveredPct, 73);
  assert.equal(c.blueprint.summary.coveredPct, 105);
  assert.equal(c.replacementPct, 79);
  near(c.payoutRatePct, 6.6, 0.01);
});

test('Social Security in compare follows the claiming age', () => {
  assert.equal(compare({ ssAtFra: 3000, birthYear: 1961, retireAge: 62 }).client.ss, 2100);
  assert.equal(compare({ ssAtFra: 3000, birthYear: 1961, retireAge: 70 }).client.ss, 3720);
  const c = compare({ retireAge: 67 });
  assert.equal(c.traditional.rows[0].age, 67);
  assert.equal(c.traditional.rows.length, 29);
});

test('Private Pension payout without an inflation rider loses value; with one it keeps it', () => {
  const level = compare({}, { start: 1966 });
  const rising = compare({ ppaCola: true }, { start: 1966 });
  assert.ok(level.blueprint.rows[20].sources.ppa < 700);
  assert.equal(rising.blueprint.rows[20].sources.ppa, 1650);
});
