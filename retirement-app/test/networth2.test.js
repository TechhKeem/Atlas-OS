import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, SAMPLE_CLIENT } from '../engine/plan.js';
import { netWorth } from '../engine/networth.js';

const young = { ...SAMPLE_CLIENT, birthYear: new Date().getFullYear() - 55, retireAge: 65, contrib: 20000 };

test('savings grow from today to retirement, with contributions', () => {
  const r = compare(young, { start: 0 });
  assert.equal(r.accumulation.length, 10);
  assert.ok(r.atRetirement.traditional > young.invest + 10 * 20000, 'grows past what was put in');
  assert.ok(r.price0 > 1.2, 'ten years of inflation before retirement');
  const n = netWorth(young, { start: 0 });
  assert.equal(n.rows[0].age, 55);
  assert.ok(n.at(64).current > n.at(55).current);
});

test('retiring now: no accumulation years, same as before', () => {
  const r = compare(SAMPLE_CLIENT, { start: 2000 });
  assert.equal(r.accumulation.length, 0);
  assert.equal(r.price0, 1);
});

test('EstateShield and life insurance: in the proposed plan only, paid from investments', () => {
  const base = netWorth(young, { start: 0 });
  const c = { ...young, esAmount: 100000, lifeType: 'term', lifeDb: 500000, lifePremium: 3000, lifeYears: 20 };
  const n = netWorth(c, { start: 0 });
  assert.equal(n.at(60).current, base.at(60).current, 'traditional plan unchanged');
  assert.ok(n.at(60).invest < base.at(60).invest, 'EstateShield and premiums come out of the investments');
  assert.ok(n.at(60).family.estate >= n.at(60).estate, 'EstateShield death benefit at least its account value');
  assert.ok(n.at(60).family.life === 500000 && n.at(80).family.life === 0, 'term coverage ends after 20 years');
  const perm = netWorth({ ...c, lifeType: 'perm', lifeCv: 10000, lifeCvRate: 4 }, { start: 0 });
  assert.ok(perm.at(80).family.life >= 500000 && perm.at(80).cash > 10000, 'permanent: death benefit for life, cash value grows');
});
