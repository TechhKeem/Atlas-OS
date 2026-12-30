/** The formations a person can choose, the runs drawn for them, and flipping a call at the line. */
import { describe, expect, it } from 'vitest';
import { autopilot, createLivePlay, DEF_FORMATION_LIST, DEF_PLAYS, defSpots, NO_INPUT, OFF_FORMATION_LIST, OFF_PLAYS, pickDef, pickOff, runPath, type LivePlay, type LiveSetup } from '../src/play';
import { TICK } from '../src/play/body';
import { OFF_FORMATIONS, ROUTES } from '../src/play/playbook';
import { makeRng } from '../src/sim/rng';
import { lineups, playOut, scrimmage, setup } from './play-helpers';

const C = 53.333 / 2;
const OL = 5; // the first five bodies are the offensive line, the first eleven the offence
const by = <T extends { formation: string }>(list: T[], name: string): T[] => list.filter((p) => p.formation === name);
const spots = (p: LivePlay): string[] => p.view.players.map((q) => `${q.x.toFixed(4)},${q.z.toFixed(4)},${q.heading.toFixed(4)}`);

describe('formations', () => {
  it('the lists and the plays name the same ones, and every one has runs and passes or calls', () => {
    expect(OFF_FORMATION_LIST.map((f) => f.name).sort()).toEqual(Object.keys(OFF_FORMATIONS).sort());
    expect(new Set(OFF_PLAYS.map((p) => p.formation))).toEqual(new Set(OFF_FORMATION_LIST.map((f) => f.name)));
    expect(new Set(DEF_PLAYS.map((p) => p.formation))).toEqual(new Set(DEF_FORMATION_LIST.map((f) => f.name)));
    for (const f of OFF_FORMATION_LIST) for (const kind of ['run', 'pass'])
      expect(by(OFF_PLAYS, f.name).filter((p) => p.kind === kind).length, `${f.name} ${kind}`).toBeGreaterThanOrEqual(2);
    for (const f of DEF_FORMATION_LIST) expect(by(DEF_PLAYS, f.name).length, f.name).toBeGreaterThanOrEqual(2);
    for (const list of [OFF_PLAYS, DEF_PLAYS]) {
      expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
      expect(new Set(list.map((p) => p.name)).size).toBe(list.length);
    }
    for (const p of OFF_PLAYS) {
      const form = OFF_FORMATIONS[p.formation]!;
      for (const [slot, route] of Object.entries(p.routes ?? {})) expect(!!form[slot] && !!ROUTES[route], `${p.id} ${slot} ${route}`).toBe(true);
      if (p.ball) expect(form[p.ball], p.id).toBeDefined();
      if (p.kind === 'run' && p.concept !== 'QB Sneak') expect(form[p.ball ?? 'RB'], `${p.id} has a man to carry it`).toBeDefined();
      if (p.kind === 'pass') expect(p.reads!.length, p.id).toBeGreaterThanOrEqual(2);
    }
    expect(DEF_PLAYS[DEF_PLAYS.length - 1]!.id).toBe('goal');
  });

  it('every one is legal, both ways round, at every yard line', { timeout: 60000 }, () => {
    const offs = OFF_FORMATION_LIST.map((f) => by(OFF_PLAYS, f.name)[0]!), defs = DEF_FORMATION_LIST.map((f) => by(DEF_PLAYS, f.name)[0]!);
    for (let ballOn = 1; ballOn <= 99; ballOn++) for (let i = 0; i < offs.length; i++) for (const flip of [false, true]) {
      const offPlay = offs[i]!, defPlay = defs[(i + ballOn) % defs.length]!;
      const { players, losZ } = createLivePlay(setup(i, { state: scrimmage(ballOn), offPlay, defPlay, flip, flipDef: ballOn % 2 === 0 })).view;
      const tag = `${offPlay.formation} v ${defPlay.formation} at ${ballOn} flip ${flip}`;
      expect(players.length === 22 && new Set(players.map((p) => p.id)).size === 22, tag).toBe(true);
      const off = players.slice(0, 11), def = players.slice(11);
      expect(off.filter((p) => losZ - p.z <= 1).length, tag).toBe(7);
      const qb = Object.keys(OFF_FORMATIONS[offPlay.formation]!).indexOf('QB') + OL;
      for (let a = 0; a < 22; a++) {
        const p = players[a]!;
        if (p.x < 0.5 || p.x > 52.8 || p.z < 0 || p.z > 120 || (a < 11 ? p.z >= losZ : p.z <= losZ + 0.5)) throw new Error(`${tag}: ${a} at ${p.x},${p.z}`);
        for (let b = a + 1; b < 22; b++) {
          // the offence keeps 1.2 yards apart (but for the quarterback under his center); the defence only never stacks up
          const min = b < 11 ? (a === 2 && b === qb ? 0.7 : 1.2) : 0.6;
          const d = Math.hypot(p.x - players[b]!.x, p.z - players[b]!.z);
          if (d < min) throw new Error(`${tag}: ${a} and ${b} are ${d.toFixed(2)} apart`);
        }
      }
      expect(def.length).toBe(11);
    }
  });

  it('the CPU lines up in everyday sets most of the time', () => {
    const rng = makeRng(9), n: Record<string, number> = {};
    let prevent = 0;
    for (let i = 0; i < 20000; i++) {
      const s = scrimmage(rng.int(10, 80), rng.int(1, 3), rng.int(1, 10));
      const called = pickOff(s, rng).formation, f = OFF_FORMATION_LIST.find((x) => x.name === called)!;
      const group = f.name === 'Wildcat' ? 'Wildcat' : f.family === 'Three backs' ? 'three' : 'other';
      n[group] = (n[group] ?? 0) + 1;
      if (pickDef(s, rng).formation === 'Prevent') prevent++;
    }
    expect(n['three']! / 20000).toBeLessThan(0.05);
    expect((n['Wildcat'] ?? 0) / 20000).toBeLessThan(0.02);
    expect(prevent).toBe(0);
    const late = { ...scrimmage(30), quarter: 4, clock: 50, score: { home: 10, away: 17 } };
    let seen = 0;
    for (let i = 0; i < 1000; i++) if (pickDef(late, rng).formation === 'Prevent') seen++;
    expect(seen).toBeGreaterThan(300);
  });

  it('Prevent gives up the short ones and few long ones', { timeout: 60000 }, () => {
    const long = (ids: string[]) => {
      const passes = OFF_PLAYS.filter((p) => p.kind === 'pass');
      let big = 0, short = 0, n = 0;
      for (let seed = 0; seed < 1200; seed++) {
        const o = playOut(setup(seed, { offPlay: passes[seed % passes.length]!, defPlay: DEF_PLAYS.find((d) => d.id === ids[seed % ids.length])! })).result!.outcome;
        if (o.type !== 'pass' || o.turnover) continue;
        n++; if (o.yards! > 20) big++; else if (o.yards! > 0) short++;
      }
      return { big: big / n, short: short / n };
    };
    const prevent = long(['prev4', 'prev3']), base = long(['base3', 'base2', 'nick1']);
    console.log('over 20 and short gains', { prevent, base });
    expect(prevent.big).toBeLessThan(0.06);
    expect(prevent.big).toBeLessThan(base.big);
    expect(prevent.short).toBeGreaterThan(0.5);
  });
});

describe('runs as drawn', () => {
  it('the man at the start of the line carries it, and crosses the line about where it does', { timeout: 60000 }, () => {
    const bad: string[] = [];
    for (const offPlay of OFF_PLAYS.filter((p) => p.kind === 'run')) for (const flip of [false, true]) {
      const path = runPath(offPlay), m = flip ? -1 : 1;
      const i = path.findIndex((q) => q[1] >= 0), [ax, ay] = path[i - 1]!, [bx, bgy] = path[i]!;
      const want = m * (ax + (bx - ax) * (-ay / (bgy - ay || 1)));
      const slot = offPlay.ball ?? (offPlay.concept === 'QB Sneak' ? 'QB' : 'RB');
      const index = Object.keys(OFF_FORMATIONS[offPlay.formation]!).indexOf(slot) + OL;
      let across = 0, n = 0, carried = 0;
      for (let seed = 0; seed < 24; seed++) {
        const play = createLivePlay(setup(seed, { offPlay, flip }));
        const man = play.view.players[index]!;
        expect(Math.abs(C - man.x - m * path[0]![0]), `${offPlay.id} starts`).toBeLessThan(0.01);
        let had = false;
        for (let k = 0; k < 400 && play.view.phase !== 'dead'; k++) {
          play.step(TICK, autopilot(play));
          if (play.view.carrier === man.id) had = true;
          if (had && man.z >= play.view.losZ) { across += C - man.x; n++; break; }
        }
        if (had) carried++;
      }
      // a read is kept now and then, and a man can be stopped before he gets the ball
      if (carried < (offPlay.concept === 'Read Option' ? 6 : 18)) bad.push(`${offPlay.id} carried ${carried}`);
      if (n >= 6 && (Math.abs(across / n - want) > 4.5 || (Math.abs(want) >= 2.5 && Math.sign(across / n) !== Math.sign(want))))
        bad.push(`${offPlay.id} flip ${flip}: drawn ${want.toFixed(1)}, ran ${(across / n).toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('flipping at the line', () => {
  const start = (s: LiveSetup, flips: number[], frames = 400): { play: LivePlay; biggest: number } => {
    const play = createLivePlay(s), last = play.view.players.map((p) => ({ x: p.x, z: p.z }));
    let biggest = 0;
    for (let k = 0; k < frames; k++) {
      play.step(TICK, { ...NO_INPUT, flipPlay: flips.includes(k) });
      play.view.players.forEach((p, i) => { biggest = Math.max(biggest, Math.hypot(p.x - last[i]!.x, p.z - last[i]!.z)); last[i]!.x = p.x; last[i]!.z = p.z; });
      if (play.view.phase !== 'presnap') break;
    }
    return { play, biggest };
  };
  const routesAndSpots = (play: LivePlay): unknown => [spots(play), play.view.receivers.map((r) => r.id)];
  const finish = (play: LivePlay): unknown => {
    play.step(TICK, { ...NO_INPUT, snap: true });
    for (let k = 0; k < 2000 && play.view.phase !== 'dead'; k++) play.step(TICK, autopilot(play));
    return [play.result, spots(play)];
  };

  it('is the same as having called it that way, for every play, and twice is where it started', { timeout: 60000 }, () => {
    OFF_PLAYS.forEach((offPlay, i) => {
      const s = setup(i, { offPlay, defPlay: DEF_PLAYS[i % DEF_PLAYS.length]!, user: 'offence' });
      const a = start(s, [5]), b = start({ ...s, flip: true }, []), back = start(s, [5, 60]), plain = start(s, []);
      expect(a.play.view.flipped, offPlay.id).toBe(true);
      expect(a.play.view.shifting, offPlay.id).toBe(false);
      expect(routesAndSpots(a.play), offPlay.id).toEqual(routesAndSpots(b.play));
      expect(routesAndSpots(back.play), offPlay.id).toEqual(routesAndSpots(plain.play));
      expect(Math.max(a.biggest, back.biggest), offPlay.id).toBeLessThan(0.5);
      if (i % 4 === 0) {
        expect(finish(a.play), offPlay.id).toEqual(finish(b.play));
        expect(finish(back.play), offPlay.id).toEqual(finish(plain.play));
      }
    });
  });

  it('the snap waits until they are set, and a flip after it does nothing', () => {
    const offPlay = OFF_PLAYS.find((p) => p.id === 'flood')!;
    const play = createLivePlay(setup(4, { offPlay, user: 'offence' }));
    play.step(TICK, { ...NO_INPUT, flipPlay: true });
    play.step(TICK, { ...NO_INPUT, snap: true });
    let frames = 2;
    while (play.view.phase === 'presnap' && frames < 600) { expect(play.view.shifting).toBe(true); play.step(TICK, NO_INPUT); frames++; }
    expect(play.view.phase).toBe('live');
    expect(frames * TICK).toBeGreaterThan(1.4);
    expect(frames * TICK).toBeLessThan(3.6);
    play.step(TICK, { ...NO_INPUT, flipPlay: true });
    expect(play.view.flipped).toBe(true);
    expect(play.view.shifting).toBe(false);
  });

  it('on defence it mirrors the call, and leaves a man the person has moved where he put him', () => {
    for (const [i, defPlay] of DEF_PLAYS.entries()) {
      const s = setup(i, { defPlay, offPlay: OFF_PLAYS.find((p) => p.id === 'slants')!, user: 'defence' });
      const a = createLivePlay(s), b = createLivePlay({ ...s, flipDef: true });
      a.step(TICK, { ...NO_INPUT, flipPlay: true });
      for (let k = 0; k < 84; k++) a.step(TICK, NO_INPUT); // before the CPU's earliest snap
      for (let k = 0; k < 85; k++) b.step(TICK, NO_INPUT);
      if (a.view.phase !== 'presnap' || a.view.shifting) continue;
      expect(spots(a), defPlay.id).toEqual(spots(b));
    }
    const s = setup(1, { defPlay: DEF_PLAYS.find((d) => d.id === 'base3')!, user: 'defence' });
    const play = createLivePlay(s);
    const me = () => play.view.players.find((p) => p.id === play.view.controlled)!;
    for (let k = 0; k < 20; k++) play.step(TICK, { ...NO_INPUT, moveZ: 1 });
    const put = { x: me().x, z: me().z };
    play.step(TICK, { ...NO_INPUT, flipPlay: true });
    for (let k = 0; k < 60; k++) play.step(TICK, NO_INPUT);
    expect({ x: me().x, z: me().z }).toEqual(put);
  });

  it('flipping over and over on defence does not stop the ball being snapped', () => {
    for (let seed = 0; seed < 12; seed++) {
      const play = createLivePlay(setup(seed, { user: 'defence' }));
      let k = 0;
      for (; k < 60 * 12 && play.view.phase === 'presnap'; k++) play.step(TICK, { ...NO_INPUT, flipPlay: k % 20 === 0 });
      expect(play.view.phase, `seed ${seed}`).toBe('live'); expect(k * TICK).toBeLessThan(6);
      expect(play.view.shifting).toBe(false);
      for (let j = 0; j < 2000 && play.view.phase !== 'dead'; j++) play.step(TICK, NO_INPUT);
      expect(play.result).toBeTruthy();
    }
  });
  it('the cards can draw the mirrored defence', () => {
    for (const d of DEF_PLAYS) {
      const flipped = defSpots(d, true);
      const play = createLivePlay(setup(3, { state: scrimmage(40), defPlay: d, flipDef: true, offPlay: OFF_PLAYS.find((p) => p.id === 'slants')! }));
      const real = play.view.players.slice(11).map((p) => `${(C - p.x).toFixed(1)},${(p.z - play.view.losZ).toFixed(1)}`);
      expect(Object.values(flipped).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`), d.id).toEqual(real);
    }
  });

  it('same seed and inputs, same play, however the frames fall', () => {
    for (let seed = 0; seed < 20; seed++) {
      const go = (): unknown => {
        const play = createLivePlay(setup(seed * 7, { user: seed % 2 ? 'offence' : 'defence', off: lineups[seed]! }));
        for (let k = 0; k < 2500 && play.view.phase !== 'dead'; k++) play.step(TICK, { ...autopilot(play), flipPlay: k === 3 || k === 30 || k === 50 });
        return [play.result, spots(play)];
      };
      expect(go()).toEqual(go());
    }
  });
});
