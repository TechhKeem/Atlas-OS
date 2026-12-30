import { describe, expect, it } from 'vitest';
import { autopilot, createLivePlay, DEF_PLAYS, OFF_PLAYS, pickDef, pickOff } from '../src/play';
import { makeRng } from '../src/sim/rng';
import { lineups, scrimmage, setup } from './play-helpers';

describe('line-ups', () => {
  it('has enough calls', () => {
    expect(OFF_PLAYS.filter((p) => p.kind === 'run').length).toBeGreaterThanOrEqual(5);
    expect(OFF_PLAYS.filter((p) => p.kind === 'pass').length).toBeGreaterThanOrEqual(7);
    expect(DEF_PLAYS.length).toBeGreaterThanOrEqual(6);
    const rng = makeRng(1);
    for (let i = 0; i < 500; i++) {
      const s = scrimmage(rng.int(1, 99), rng.int(1, 4), rng.int(1, 20));
      expect(pickOff(s, rng)).toBeDefined();
      expect(pickDef(s, rng)).toBeDefined();
    }
  });

  it('every play is legal at every spot, for several teams', { timeout: 60000 }, () => {
    for (const ballOn of [1, 2, 5, 25, 50, 90, 97, 99]) for (let oi = 0; oi < OFF_PLAYS.length; oi++) for (let di = 0; di < DEF_PLAYS.length; di++) {
      const offPlay = OFF_PLAYS[oi]!, defPlay = DEF_PLAYS[di]!, flip = (oi + di + ballOn) % 2 === 1;
      const play = createLivePlay(setup(oi * 31 + di, { state: scrimmage(ballOn), offPlay, defPlay, flip, off: lineups[(oi + di) % 32]! }));
      const tag = `${offPlay.id} v ${defPlay.id} at ${ballOn}`;
      const { players, losZ, receivers } = play.view;
      expect(losZ).toBe(10 + ballOn);
      expect(players.length).toBe(22);
      expect(new Set(players.map((p) => p.id)).size, tag).toBe(22);
      const off = players.slice(0, 11), def = players.slice(11);
      expect(off.every((p) => p.team === play.view.offTeam) && def.every((p) => p.team !== play.view.offTeam), tag).toBe(true);
      expect(off.filter((p) => losZ - p.z <= 1.0).length, tag).toBe(7);
      for (const p of off) if (!(p.z < losZ)) expect(p.z, tag).toBeLessThan(losZ);
      for (const p of def) if (!(p.z > losZ + 0.5)) expect(p.z, tag).toBeGreaterThan(losZ + 0.5);
      for (const p of players) if (!(p.x >= 0.5 && p.x <= 52.8 && p.z >= 0 && p.z <= 120)) expect.fail(`${tag} ${p.id} ${p.x},${p.z}`);
      // (a plain test first: an expect for each of 231 pairs on 80,000 line-ups would take most of a minute)
      for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) {
        const d = Math.hypot(players[i]!.x - players[j]!.x, players[i]!.z - players[j]!.z);
        if (!(d > 0.6)) expect(d, `${tag} ${i} ${j}`).toBeGreaterThan(0.6);
      }
      expect(receivers.length > 0, tag).toBe(offPlay.kind === 'pass');
    }
  });

  it('runs go to the offence\'s right (-x) as drawn, and left when flipped', () => {
    for (const offPlay of OFF_PLAYS.filter((p) => p.kind === 'run' && ['Outside Zone', 'Toss', 'Power'].includes(p.concept!))) for (const flip of [false, true]) {
      let across = 0;
      for (let seed = 0; seed < 20; seed++) {
        const play = createLivePlay(setup(seed, { offPlay, flip }));
        for (let i = 0; i < 150 && play.view.phase !== 'dead'; i++) play.step(1 / 60, autopilot(play));
        across += play.view.ball.x - 53.333 / 2;
      }
      expect(flip ? across / 20 : -across / 20, `${offPlay.id} flip ${flip}`).toBeGreaterThan(0.8);
    }
  });
});
