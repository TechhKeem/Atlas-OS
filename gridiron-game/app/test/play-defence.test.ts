/** A person on defence, and the flags. */
import { describe, expect, it } from 'vitest';
import { autopilot as auto, createLivePlay, DEF_PLAYS, NO_INPUT, type LivePlay, type LiveSetup, type PlayInput } from '../src/play';
import { TICK } from '../src/play/body';
import { called, ruled, setup } from './play-helpers';

type Hand = (play: LivePlay, frame: number) => Partial<PlayInput>;
const nothing: Hand = () => ({});
const at = (play: LivePlay, id: string | null) => play.view.players.find((p) => p.id === id);
/** Stick at the ball, sprint, and tackle once the man with it is close. */
const hunt = (near: number): Hand => (play) => {
  const me = at(play, play.view.controlled), car = at(play, play.view.carrier);
  if (play.view.phase !== 'live' || !me) return {};
  const b = car && car !== me ? car : play.view.ball, dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 1;
  return { moveX: dx / d, moveZ: dz / d, sprint: true, tackle: !!car && car.team !== me.team && d < near };
};
function defend(seed: number, hand: Hand, over: Partial<LiveSetup> = {}): { s: LiveSetup; play: LivePlay } {
  const s = called(seed, { user: 'defence', difficulty: 1, ...over }), play = createLivePlay(s);
  for (let i = 0; i < 60 * 40 && play.view.phase !== 'dead'; i++) play.step(TICK, { ...NO_INPUT, ...hand(play, i) });
  return { s, play };
}
function allowed(plays: number, hand: Hand, over: Partial<LiveSetup> = {}) {
  let yards = 0, n = 0, sacks = 0, takeaways = 0;
  for (let seed = 0; seed < plays; seed++) {
    const { s, play } = defend(seed, hand, over), o = play.result!.outcome;
    if (o.type === 'presnap_penalty') continue;
    yards += o.turnover?.type === 'fumble' ? o.turnover.at - s.state.ballOn : o.yards!; n++;
    if (o.type === 'sack') sacks++;
    if (o.turnover) takeaways++;
  }
  return { yards: yards / n, sacks: (100 * sacks) / n, takeaways: (100 * takeaways) / n };
}

describe('a person on defence', () => {
  it('holding the stick at the ball and tackling is about as good as the CPU, and letting go is safe', { timeout: 100000 }, () => {
    const cpu = allowed(1500, nothing, { user: 'none' }), idle = allowed(1500, nothing), keen = allowed(1500, hunt(1.8)), early = allowed(600, hunt(4.5));
    console.table({ cpu, idle, keen, early });
    expect(idle.yards).toBeLessThan(cpu.yards * 1.1);
    expect(keen.yards).toBeLessThan(cpu.yards * 1.12);
    expect(keen.yards).toBeGreaterThan(cpu.yards * 0.7);
  });

  it('the CPU snaps 1.5 to 4 seconds after lining up, by the seed', () => {
    const times = new Set<number>();
    for (let seed = 0; seed < 60; seed++) {
      const play = createLivePlay(setup(seed, { user: 'defence' }));
      let n = 0;
      while (play.view.phase === 'presnap') { play.step(TICK, NO_INPUT); n++; }
      expect(n * TICK).toBeGreaterThan(1.45); expect(n * TICK).toBeLessThan(4.05);
      times.add(n);
    }
    expect(times.size).toBeGreaterThan(30);
  });

  it('can pick any of the eleven before the snap, and being over the line is offside', () => {
    const play = createLivePlay(setup(2, { user: 'defence', defPlay: DEF_PLAYS[0]! }));
    const seen = new Set<string>();
    for (let i = 0; i < 11; i++) { play.step(TICK, { ...NO_INPUT, switchPlayer: true }); seen.add(play.view.controlled!); }
    expect(seen.size).toBe(11);
    while (play.view.phase === 'presnap') play.step(TICK, { ...NO_INPUT, moveZ: -1, sprint: true });
    for (let i = 0; i < 2000 && play.view.phase !== 'dead'; i++) play.step(TICK, NO_INPUT);
    const o = play.result!.outcome;
    if (o.type !== 'presnap_penalty') expect(o.penalties?.some((p) => p.code === 'offside' && p.on === 'defense')).toBe(true);
  });

  it('switching moves to another man who is on his feet', { timeout: 60000 }, () => {
    let switches = 0;
    for (let seed = 0; seed < 200; seed++) {
      let last: string | null = null, pressed = false, before = new Map<string, string>();
      defend(seed, (play, i) => {
        const id = play.view.controlled;
        if (pressed && id && id !== last) { switches++; expect(['fall', 'getup'], `seed ${seed}`).not.toContain(before.get(id)); }
        pressed = play.view.phase === 'live' && i % 20 === 0; last = id;
        before = new Map(play.view.players.map((p) => [p.id, p.anim]));
        return { switchPlayer: pressed };
      });
    }
    expect(switches).toBeGreaterThan(500);
  });

  it('same seed and inputs, same play', () => {
    const busy: Hand = (play, i) => ({ ...hunt(2)(play, i), switchPlayer: i % 45 === 0, swat: i % 33 === 0, spin: i % 50 === 0, stiffArm: i % 70 === 0, dive: i % 90 === 0 });
    for (let seed = 0; seed < 40; seed++) {
      const a = defend(seed, busy).play, b = defend(seed, busy).play;
      expect(b.result).toEqual(a.result);
      expect(b.view.players).toEqual(a.view.players);
      expect(a.view.phase).toBe('dead');
    }
  });

  it('after a takeaway the person has the returner', { timeout: 60000 }, () => {
    let takeaways = 0;
    for (let seed = 0; seed < 1500 && takeaways < 8; seed++) {
      const { play } = defend(seed, nothing);
      const { outcome, detail } = play.result!;
      if (outcome.turnover?.type === 'interception') { takeaways++; expect(play.view.controlled, `seed ${seed}`).toBe(detail.interceptor!.id); }
    }
    expect(takeaways).toBeGreaterThan(0);
  });
});

describe('flags', () => {
  it('come at a believable rate, with codes the rules accept', { timeout: 100000 }, () => {
    const count: Record<string, number> = {};
    let flags = 0;
    const snaps = 3000;
    for (let seed = 0; seed < snaps; seed++) {
      const play = createLivePlay(called(seed, { user: 'none' }));
      for (let i = 0; i < 2400 && play.view.phase !== 'dead'; i++) play.step(TICK, auto(play));
      const o = play.result!.outcome;
      for (const p of o.penalties ?? []) { flags++; count[p.code] = (count[p.code] ?? 0) + 1; }
      expect(() => ruled(called(seed).state, o)).not.toThrow();
    }
    const perGame = (flags / snaps) * 130; // about 130 snaps from scrimmage in a game
    console.log('flags a game', perGame.toFixed(1), count);
    expect(perGame).toBeGreaterThan(9); expect(perGame).toBeLessThan(15);
    for (const code of ['offside', 'false_start', 'holding', 'pass_interference', 'face_mask']) expect(count[code] ?? 0, code).toBeGreaterThan(0);
  });
});
