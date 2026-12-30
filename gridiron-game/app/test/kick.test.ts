import { describe, expect, it } from 'vitest';
import { createLiveKick, kickAutopilot, NO_KICK_INPUT } from '../src/play/kick';
import type { KickInput, KickKind, KickSetup, LiveKick } from '../src/play/kick-types';
import { TICK } from '../src/play/body';
import { makeRng } from '../src/sim/rng';
import { applyPlay, newGame } from '../src/sim/rules';
import { kickSetup, measure, run, simulate, situation } from './kick-helpers';

const KINDS: KickKind[] = ['kickoff', 'onside', 'punt', 'field_goal', 'extra_point'];
const N = 2500;

/** A person who aims straight, presses at the top of the power sweep and in the middle of the sweet band. */
function perfect(k: LiveKick): KickInput {
  const m = k.view.meter, mid = (m.sweet[0] + m.sweet[1]) / 2;
  const kick = m.stage === 'aim' || (m.stage === 'power' && m.value > 0.975) || (m.stage === 'accuracy' && Math.abs(m.value - mid) < 0.012);
  return { ...NO_KICK_INPUT, kick };
}
function drive(k: LiveKick, input: (k: LiveKick, i: number) => KickInput, each?: () => void): LiveKick {
  for (let i = 0; i < 60 * 30 && k.view.phase !== 'dead'; i++) { k.step(TICK, input(k, i)); each?.(); }
  return k;
}

describe('rates beside the simulation', () => {
  it('field goals by distance', { timeout: 60000 }, () => {
    const live = measure('field_goal', 4000);
    for (const [band, v] of Object.entries(live.bands)) expect(Math.abs(v.made - v.sim), `${band} ${v.made} vs ${v.sim}`).toBeLessThan(0.06);
    expect(live.res.blocked ?? 0).toBeLessThan(0.03);
    expect(measure('extra_point', 1500).res.good).toBeGreaterThan(0.9);
  });
  it('punts', { timeout: 60000 }, () => {
    const live = measure('punt', N), sim = simulate('punt', N);
    expect(Math.abs(live.gross - sim.gross), `gross ${live.gross} vs ${sim.gross}`).toBeLessThan(3);
    expect(Math.abs(live.net - sim.net), `net ${live.net} vs ${sim.net}`).toBeLessThan(3);
    expect(Math.abs(live.ret - sim.ret)).toBeLessThan(4);
    expect(live.tdRate).toBeLessThan(0.015);
    expect(live.longest).toBeLessThanOrEqual(25);
  });
  it('kickoffs and onside kicks', { timeout: 60000 }, () => {
    const live = measure('kickoff', N), sim = simulate('kickoff', N);
    expect(Math.abs((live.res.touchback ?? 0) - sim.res.touchback!)).toBeLessThan(0.08);
    expect(Math.abs(live.ret - sim.ret), `return ${live.ret} vs ${sim.ret}`).toBeLessThan(4);
    expect(live.tdRate).toBeLessThan(0.015);
    expect(Math.abs(measure('onside', N).res.recovered! - simulate('onside', N).res.recovered!)).toBeLessThan(0.05);
  });
});

describe('a kick', () => {
  it('is the same for the same seed and inputs, however the frames fall', () => {
    for (let seed = 0; seed < 100; seed++) {
      const kind = KINDS[seed % 5]!;
      const a = run(createLiveKick(kickSetup(seed, kind))), b = createLiveKick(kickSetup(seed, kind));
      for (let i = 0; i < 4000 && b.view.phase !== 'dead'; i++) b.step(i % 2 ? 1 / 120 : 1 / 40, NO_KICK_INPUT);
      expect(b.result).toEqual(a.result);
    }
  });

  it('survives any input, spot and side, ends in 25 s, and the rules take the result', { timeout: 60000 }, () => {
    const spots = [1, 4, 20, 35, 50, 70, 97, 99];
    for (let seed = 0; seed < 1500; seed++) {
      const rng = makeRng(seed + 77), kind = KINDS[seed % 5]!;
      let state = situation(kind, spots[(seed / 5 | 0) % spots.length]!);
      if (kind === 'extra_point') state = { ...state, ballOn: 85, tryOffset: seed % 2 ? 5 : -5 };
      if ((kind === 'kickoff' || kind === 'punt') && seed % 11 === 0) state = { ...newGame({ quarterMinutes: 15, playoff: false }), phase: 'freekick', possession: 'home', ballOn: 20 };
      const s: KickSetup = kickSetup(seed, kind, { state, user: (['kicking', 'receiving', 'none'] as const)[seed % 3]!, kickingSide: 'home',
        wind: { x: rng.normal(0, 4), z: rng.normal(0, 4) } });
      let held = { ...NO_KICK_INPUT };
      const k = drive(createLiveKick(s), (_, i) => {
        if (i % 20 === 0) held = { ...NO_KICK_INPUT, moveX: rng.next() * 2 - 1, moveZ: rng.next() * 2 - 1, aimX: rng.next() * 2 - 1, sprint: rng.chance(0.5) };
        return { ...held, kick: rng.chance(0.02), fairCatch: rng.chance(0.005), dive: rng.chance(0.005), spin: rng.chance(0.01),
          juke: rng.chance(0.01) ? 1 : 0, tackle: rng.chance(0.02), switchPlayer: rng.chance(0.01), hurdle: rng.chance(0.01) };
      });
      expect(k.result, `seed ${seed} ${kind}`).not.toBeNull();
      expect(k.view.total).toBeLessThanOrEqual(25);
      expect(k.view.players).toHaveLength(22);
      expect(new Set(k.view.players.map((p) => p.id + p.team)).size).toBe(22);
      for (const p of k.view.players) expect(Number.isFinite(p.x + p.z + p.heading)).toBe(true);
      expect(() => applyPlay(state, k.result!.outcome), `seed ${seed} ${JSON.stringify(k.result!.outcome)}`).not.toThrow();
    }
  });

  it('rewards good timing: 95% or better from 35 yards', () => {
    let good = 0;
    for (let seed = 0; seed < 600; seed++) {
      const s = kickSetup(seed, 'field_goal', { state: situation('field_goal', 82), user: 'kicking', difficulty: 2 });
      const k = drive(createLiveKick(s), (p) => perfect(p));
      expect(k.view.meter.distance).toBe(35);
      if (k.result!.outcome.kick!.result === 'good') good++;
    }
    expect(good / 600).toBeGreaterThanOrEqual(0.95);
  });

  it('still goes, weakly, if the person never presses', () => {
    for (const kind of KINDS) {
      const k = drive(createLiveKick(kickSetup(3, kind, { user: 'kicking' })), () => NO_KICK_INPUT);
      expect(k.result).not.toBeNull();
      if (kind === 'punt' || kind === 'kickoff') expect(k.view.meter.power).toBeLessThan(0.5);
    }
  });

  it('winds up before the foot meets the ball and the returner reaches for it early', () => {
    const k = createLiveKick(kickSetup(4, 'punt'));
    let kickAnim = -1, left = -1, caught = -1;
    drive(k, () => NO_KICK_INPUT, () => {
      const anims = k.view.players.map((p) => p.anim);
      if (kickAnim < 0 && anims.includes('punt')) kickAnim = k.view.total;
      if (kickAnim >= 0 && left < 0 && !k.view.ball.heldBy && k.view.ball.y > 1.5) left = k.view.total;
      if (caught < 0 && anims.includes('catch') && left > 0) caught = k.view.total;
    });
    expect(left - kickAnim).toBeGreaterThan(0.25);
    expect(left - kickAnim).toBeLessThan(0.6); // the swing itself is 0.48 s
    expect(caught).toBeGreaterThan(left);
  });

  it('lets the person return a kickoff', () => {
    let gained = 0, returns = 0;
    for (let seed = 0; seed < 200; seed++) {
      const k = drive(createLiveKick(kickSetup(seed, 'kickoff', { user: 'receiving' })), (p) => kickAutopilot(p));
      if (k.result!.outcome.kick!.result !== 'returned') continue;
      returns++; gained += k.result!.outcome.kick!.returnYards!;
    }
    expect(gained / returns).toBeGreaterThan(18);
  });
});

describe('a returner who leaves the ball', () => {
  /** Stick upfield and sprinting from the moment of the kick. */
  const bolt = (k: LiveKick): KickInput => (k.view.phase === 'presnap' ? NO_KICK_INPUT : { ...NO_KICK_INPUT, moveZ: -1, sprint: true });

  function returns(kind: KickKind, input: (k: LiveKick) => KickInput) {
    let td = 0, n = 0, yards = 0, jump = 0, high = 0, lost = 0;
    for (let seed = 0; seed < 800; seed++) {
      const s = kickSetup(seed, kind, { user: 'receiving' });
      const k = createLiveKick(s);
      let { x, y, z } = k.view.ball;
      drive(k, input, () => {
        const b = k.view.ball;
        jump = Math.max(jump, Math.hypot(b.x - x, b.y - y, b.z - z)); high = Math.max(high, b.y);
        ({ x, y, z } = b);
      });
      const o = k.result!.outcome, r = applyPlay(s.state, o);
      if (r.events.some((e) => e.type === 'touchdown' && e.side === 'away')) td++;
      if (o.turnover) lost++;
      if (o.kick!.result === 'returned' && !o.turnover) { n++; yards += o.kick!.returnYards!; }
      expect(k.result!.detail.returnYards ?? 0, `seed ${seed}`).toBe(o.kick!.returnYards ?? 0);
    }
    return { td: td / 800, lost: lost / 800, n, average: yards / (n || 1), perKick: yards / 800, jump, high };
  }

  it.each(['kickoff', 'punt'] as const)('gains nothing by it on a %s, and the ball never jumps', { timeout: 50000 }, (kind) => {
    const habit = returns(kind, bolt), proper = returns(kind, (k) => kickAutopilot(k));
    expect(habit.td).toBeLessThan(0.02);
    // over every kick, not only the ones brought back: running off under a punt gives about 8 returns in 800, too few to average
    expect(habit.perKick, `${habit.perKick} vs ${proper.perKick}`).toBeLessThanOrEqual(proper.perKick);
    if (habit.n > 50) expect(habit.average, `${habit.average} vs ${proper.average}`).toBeLessThanOrEqual(proper.average);
    for (const r of [habit, proper]) {
      expect(r.jump).toBeLessThan(3);
      expect(r.high).toBeLessThanOrEqual(32);
    }
  });
});
