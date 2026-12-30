/** Holes a person could lean on from the defensive side: one call every down, one walk at the passer, one run from an empty set. */
import { describe, expect, it } from 'vitest';
import { createLivePlay, DEF_PLAYS, NO_INPUT, OFF_PLAYS, pickDef, pickOff, type DefPlay, type LivePlay, type PlayInput } from '../src/play';
import { TICK } from '../src/play/body';
import { makeRng } from '../src/sim/rng';
import { called, scrimmage, setup } from './play-helpers';

const play = (p: LivePlay, hand: (p: LivePlay) => Partial<PlayInput>): LivePlay => {
  for (let i = 0; i < 60 * 40 && p.view.phase !== 'dead'; i++) p.step(TICK, { ...NO_INPUT, ...hand(p) });
  return p;
};
/** One call every down from the own 25, against whatever the computer calls, the person's hands off. */
export function everyDown(defPlay: DefPlay, difficulty: 1 | 3, plays = 200) {
  let yards = 0, sacks = 0, n = 0;
  for (let seed = 0; seed < plays; seed++) {
    const state = scrimmage(25), { off, def } = called(seed);
    const p = play(createLivePlay(setup(seed, { state, off, def, defPlay, offPlay: pickOff(state, makeRng(seed + 11)), flip: seed % 2 === 1, user: 'defence', difficulty })), () => ({}));
    const o = p.result!.outcome;
    if (o.type === 'presnap_penalty') continue;
    n++; yards += o.turnover?.type === 'fumble' ? o.turnover.at - 25 : o.yards!;
    if (o.type === 'sack') sacks++;
  }
  return { yards: yards / n, sacks: (100 * sacks) / n };
}
/** The person walks his man straight at the quarterback on every passing down and presses nothing else (or dives once he is near). */
export function walkIn(plays: number, sprint: boolean, walk: boolean, pick = 0, dive = false) {
  let sacks = 0, n = 0;
  const passes = OFF_PLAYS.filter((p) => p.kind === 'pass');
  for (let seed = 0; seed < plays; seed++) {
    const p = createLivePlay(called(seed, { user: 'defence', difficulty: 1, offPlay: passes[seed % passes.length]! }));
    for (let i = 0; i < pick; i++) p.step(TICK, { ...NO_INPUT, switchPlayer: true });
    let tick = 0;
    play(p, (q) => {
      tick++;
      const me = q.view.players.find((x) => x.id === q.view.controlled), c = q.view.players.find((x) => x.id === q.view.carrier);
      if (!walk || q.view.phase !== 'live' || !me || !c || c.team !== q.view.offTeam) return {};
      const dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz) || 1;
      return { moveX: dx / d, moveZ: dz / d, sprint, dive: dive && d < 3.5 && tick % 8 === 0 };
    });
    const o = p.result!.outcome;
    if (o.type === 'presnap_penalty') continue;
    n++; if (o.type === 'sack') sacks++;
  }
  return (100 * sacks) / n;
}
/** A person who takes the snap in an empty set and runs for it, every time. */
export function emptyRun(plays: number) {
  let yards = 0, n = 0;
  // (its pass plays only: the set now has designed quarterback runs too, and those are held to the limits on runs)
  const empty = OFF_PLAYS.filter((p) => p.formation === 'Shotgun Empty' && p.kind === 'pass');
  for (let seed = 0; seed < plays; seed++) {
    const state = scrimmage(25), { off, def } = called(seed);
    const p = createLivePlay(setup(seed, { state, off, def, offPlay: empty[seed % empty.length]!, defPlay: pickDef(state, makeRng(seed + 5)), flip: seed % 2 === 1, user: 'offence', difficulty: 1 }));
    p.step(TICK, { ...NO_INPUT, snap: true });
    play(p, () => ({ moveZ: 1, sprint: true }));
    const o = p.result!.outcome;
    if (o.type === 'presnap_penalty') continue;
    n++; yards += o.turnover?.type === 'fumble' ? o.turnover.at - 25 : o.yards!;
  }
  return yards / n;
}

describe('leaning on one thing', () => {
  it('no defence called every down smothers the offence', { timeout: 110000 }, () => {
    const rows = DEF_PLAYS.map((d) => ({ id: d.id, one: everyDown(d, 1), three: everyDown(d, 3) }));
    console.log(rows.map((r) => `${r.id} ${r.one.yards.toFixed(1)}/${r.one.sacks.toFixed(0)} ${r.three.yards.toFixed(1)}/${r.three.sacks.toFixed(0)}`).join(' | '));
    for (const r of rows) for (const t of [r.one, r.three]) {
      expect(t.yards, r.id).toBeGreaterThanOrEqual(3);
      expect(t.sacks, r.id).toBeLessThanOrEqual(14);
    }
  });
  it('walking a man at the quarterback pays only a little', { timeout: 100000 }, () => {
    const cpu = walkIn(1000, false, false), walk = walkIn(1000, false, true), run = walkIn(1000, true, true);
    const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => walkIn(800, true, true, k)); // (250 plays each was within luck of the limit)
    const dives = [0, 1, 2].map((k) => walkIn(800, true, true, k, true));
    console.log(`sacks: cpu ${cpu.toFixed(1)} walk ${walk.toFixed(1)} sprint ${run.toFixed(1)} other men ${others.map((x) => x.toFixed(1)).join(',')} diving ${dives.map((x) => x.toFixed(1)).join(',')}`);
    expect(walk).toBeLessThanOrEqual(9);
    expect(run).toBeLessThanOrEqual(9);
    for (const x of others) expect(x).toBeLessThanOrEqual(9);
    for (const x of dives) expect(x).toBeLessThanOrEqual(11);
  });
  it('running out of an empty set is a fair gain and no more', { timeout: 60000 }, () => {
    const y = emptyRun(800);
    console.log(`empty-set quarterback run ${y.toFixed(2)}`);
    expect(y).toBeLessThan(6.5);
    expect(y).toBeGreaterThan(4);
  });
});
