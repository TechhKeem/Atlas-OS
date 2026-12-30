import { describe, expect, it } from 'vitest';
import { autopilot, createLivePlay } from '../src/play';
import { applyPlay } from '../src/sim/rules';
import { called, lineups, playOut, run, scrimmage, setup } from './play-helpers';

describe('whole snaps', () => {
  it('same seed and inputs, same play', () => {
    for (let seed = 0; seed < 25; seed++) {
      const a = playOut(called(seed)), b = createLivePlay(called(seed));
      // fed in uneven frame lengths
      for (let i = 0; i < 3000 && b.view.phase !== 'dead'; i++) b.step(i % 2 ? 1 / 120 : 1 / 40, autopilot(b));
      const c = playOut(called(seed));
      expect(c.result).toEqual(a.result);
      expect(c.view.players).toEqual(a.view.players);
      expect(b.result).not.toBeNull();
    }
  });

  it('keeps 22 sane people, ends in time, and the rules accept the result', { timeout: 60000 }, () => {
    let frames = 0, overlaps = 0, top = 0;
    const spots = [1, 3, 25, 60, 92, 99];
    for (let seed = 0; seed < 900; seed++) {
      const ballOn = spots[seed % spots.length]!;
      const s = seed % 3 ? called(seed) : setup(seed, { state: scrimmage(ballOn), user: (['none', 'offence', 'defence'] as const)[seed % 9 / 3 | 0]! });
      const play = createLivePlay(s);
      const last = play.view.players.map((p) => ({ x: p.x, z: p.z }));
      run(play, () => {
        frames++;
        const ps = play.view.players;
        for (let i = 0; i < 22; i++) {
          const p = ps[i]!;
          if (![p.x, p.z, p.heading, p.speed].every(Number.isFinite)) throw new Error(`seed ${seed}: not a number`);
          if (p.x < -0.01 || p.x > 53.34 || p.z < -0.3 || p.z > 120.3) throw new Error(`seed ${seed}: ${p.id} off the field ${p.x},${p.z}`);
          const step = Math.hypot(p.x - last[i]!.x, p.z - last[i]!.z) * 60;
          if (step > top) top = step;
          last[i]!.x = p.x; last[i]!.z = p.z;
          for (let j = i + 1; j < 22; j++) if (p.anim !== 'fall' && p.anim !== 'tackle' && ps[j]!.anim !== 'fall' && ps[j]!.anim !== 'tackle' && Math.hypot(p.x - ps[j]!.x, p.z - ps[j]!.z) < 0.4) overlaps++;
        }
        const b = play.view.ball;
        if (![b.x, b.y, b.z].every(Number.isFinite)) throw new Error(`seed ${seed}: ball`);
      });
      expect(play.view.phase, `seed ${seed}`).toBe('dead');
      expect(play.view.elapsed, `seed ${seed}`).toBeLessThanOrEqual(15);
      const o = play.result!.outcome;
      expect(Number.isInteger(o.yards), `seed ${seed}`).toBe(true);
      if (o.turnover) expect(Number.isInteger(o.turnover.at)).toBe(true);
      const after = applyPlay(s.state, o);
      expect(after.played, `seed ${seed}`).toBe(true);
      for (let i = 0; i < 90; i++) play.step(1 / 60, autopilot(play)); // lying there afterwards changes nothing
      expect(play.result!.outcome).toBe(o);
    }
    console.log(`frames ${frames}, close overlaps per frame ${(overlaps / frames).toFixed(4)}, fastest one-frame speed ${top.toFixed(1)} yd/s`);
    expect(overlaps / frames).toBeLessThan(0.05);
    expect(top).toBeLessThan(14); // a shove apart can add to a sprint for one frame
  });

  it('can score, give up a safety and turn the ball over', { timeout: 60000 }, () => {
    let td = 0, safety = 0, picks = 0, fumbles = 0;
    for (let seed = 0; seed < 1200; seed++) {
      const ballOn = seed % 2 ? 98 : 1;
      const s = setup(seed, { state: scrimmage(ballOn) });
      const r = playOut(s).result!.outcome;
      const after = applyPlay(s.state, r);
      if (after.events.some((e) => e.type === 'touchdown')) td++;
      if (after.events.some((e) => e.type === 'safety')) safety++;
      if (r.turnover?.type === 'interception') picks++;
      if (r.turnover?.type === 'fumble') fumbles++;
    }
    console.log({ td, safety, picks, fumbles });
    expect(td).toBeGreaterThan(50);
    expect(safety).toBeGreaterThan(0);
    expect(picks).toBeGreaterThan(0);
    expect(fumbles).toBeGreaterThan(0);
    expect(lineups.length).toBe(32);
  });
});
