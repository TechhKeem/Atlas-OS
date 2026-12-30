import { describe, expect, it } from 'vitest';
import type { Lineup } from '../src/sim/lineup';
import { RATINGS, type Player } from '../src/sim/types';
import { called, playOut } from './play-helpers';

const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

function tally(plays: number, change?: { off?: number; def?: number }) {
  const shift = (l: Lineup, by: number): Lineup => {
    const one = (p: Player): Player => ({ ...p, r: Object.fromEntries(RATINGS.map((k) => [k, Math.max(20, Math.min(99, p.r[k] + by))])) as Player['r'] });
    return Object.fromEntries(Object.entries(l).map(([k, v]) => [k, Array.isArray(v) ? v.map(one) : one(v as Player)])) as unknown as Lineup;
  };
  const runs: number[] = [], gains: number[] = [];
  let att = 0, cmp = 0, ints = 0, drop = 0, sacks = 0, net = 0;
  for (let i = 0; i < plays; i++) {
    const s = called(i);
    if (change?.off) s.off = shift(s.off, change.off);
    if (change?.def) s.def = shift(s.def, change.def);
    const o = playOut(s).result!.outcome;
    if (o.type === 'presnap_penalty') continue; // no play happened
    const y = o.turnover?.type === 'fumble' ? o.turnover.at - s.state.ballOn : o.yards!;
    net += o.turnover ? y - 40 : y;
    if (s.offPlay.kind === 'run') { runs.push(y); continue; }
    drop++;
    if (o.type === 'sack') sacks++;
    if (o.type !== 'pass') continue;
    att++;
    if (o.turnover?.type === 'interception') ints++;
    else if (o.end !== 'incomplete') { cmp++; gains.push(y); }
  }
  return {
    runs: runs.length, runAvg: mean(runs), over20: runs.filter((y) => y >= 20).length, losses: runs.filter((y) => y < 0).length,
    throws: att, completion: (100 * cmp) / att, perCompletion: mean(gains), interceptions: (100 * ints) / att, sacks: (100 * sacks) / drop, net: net / plays,
  };
}

describe('balance, both sides on autopilot', () => {
  it('lands in wide football bands', { timeout: 60000 }, () => {
    const t = tally(1600);
    console.table(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 100) / 100])));
    expect(t.runAvg).toBeGreaterThan(3.6); expect(t.runAvg).toBeLessThan(5.2);
    expect(t.completion).toBeGreaterThan(56); expect(t.completion).toBeLessThan(72);
    expect(t.perCompletion).toBeGreaterThan(9); expect(t.perCompletion).toBeLessThan(13);
    expect(t.interceptions).toBeGreaterThan(1); expect(t.interceptions).toBeLessThan(4);
    expect(t.sacks).toBeGreaterThan(4); expect(t.sacks).toBeLessThan(10);
    expect(t.over20 / t.runs).toBeGreaterThanOrEqual(0.025); expect(t.over20 / t.runs).toBeLessThan(0.05); // runs of 20 or more
    expect(t.losses).toBeGreaterThan(20);
  });

  it('better players do better', { timeout: 60000 }, () => {
    const good = tally(900, { off: 6, def: -6 }), bad = tally(900, { off: -6, def: 6 });
    console.table({ better: good, worse: bad });
    expect(good.runAvg).toBeGreaterThan(bad.runAvg + 0.5);
    expect(good.completion).toBeGreaterThan(bad.completion + 5);
    expect(good.sacks).toBeLessThan(bad.sacks);
    expect(good.net).toBeGreaterThan(bad.net + 1);
  });
});
