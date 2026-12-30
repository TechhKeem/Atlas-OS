import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Match as Drive, type MatchMode as DriveMode } from '../src/game/match';
import { Controls, modeOf } from '../src/game/controls';
import { formArt, playArt } from '../src/game/callsheet';
import type { PadState } from '../src/input/types';
import { autopilot, DEF_FORMATION_LIST, DEF_PLAYS, OFF_FORMATION_LIST, OFF_PLAYS, pickOff, type LiveView } from '../src/play';
import { makeRng, parseRoster } from '../src/sim';
import { kickAutopilot, NO_KICK_INPUT } from '../src/play/kick';

const teams = parseRoster(readFileSync(new URL('../../data/roster.csv', import.meta.url), 'utf8'));
const DT = 1 / 60;
const make = (mode: DriveMode, seed: number) => new Drive(mode, teams[0]!, teams[1]!, seed);

/** Plays until the drive ends or `maxPlays` are called; checks the situation makes sense all the way. */
function playOut(d: Drive, seed: number, maxPlays = 40, think = 4): { calls: number; phases: Set<string> } {
  const rng = makeRng(seed), phases = new Set<string>(); let calls = 0, wait = 0;
  for (let i = 0; i < 60 * 60 * 20 && d.phase !== 'over'; i++) {
    phases.add(d.phase);
    const s = d.state;
    expect(s.down).toBeGreaterThanOrEqual(1); expect(s.down).toBeLessThanOrEqual(4);
    expect(s.ballOn).toBeGreaterThan(0); expect(s.ballOn).toBeLessThanOrEqual(100);
    expect(d.clock).toBeGreaterThanOrEqual(0);
    if (d.ask === 'flag') d.decide(true); else if (d.phase === 'call') { wait += DT; if (wait > think) { if (calls >= maxPlays) break; wait = 0; calls++; d.call(pickOff(d.state, rng)); } }
    else if (d.phase === 'play') d.step(DT, d.kick ? kickAutopilot(d.kick) : { ...NO_KICK_INPUT, ...autopilot(d.play!) });
    else if (d.phase === 'after') { wait += DT; if (wait > 1.5) { wait = 0; d.next(); } }
    d.tick(DT);
  }
  return { calls, phases };
}

describe('a drive', () => {
  it('always reaches an ending, and says what happened', () => {
    let won = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const d = make('winning', seed); playOut(d, seed);
      expect(d.phase, `seed ${seed}`).toBe('over');
      expect(d.report!.big.length).toBeGreaterThan(3); expect(d.report!.small).not.toMatch(/undefined|NaN/);
      if (d.won) { won++; expect(d.report!.big).toBe('Touchdown'); }
    }
    expect(won).toBeGreaterThan(0); expect(won).toBeLessThan(24);
  });
  it('practice never ends and always hands the ball back', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const d = make('practice', seed); const { calls } = playOut(d, seed, 25);
      expect(calls).toBe(25); expect(d.phase).not.toBe('over'); expect(d.state.possession).toBe('home'); expect(d.state.phase).toBe('scrimmage');
    }
  });
  it('flags delay of game when nobody calls a play', () => {
    const d = make('winning', 3); const limit = d.state.playClock;
    for (let t = 0; t < limit + 0.5; t += DT) d.tick(DT);
    expect(d.state.ballOn).toBe(20); expect(d.state.down).toBe(1); expect(d.phase).toBe('call');
  });
  it('ends when the clock runs out between plays', () => {
    const d = make('winning', 3); d.state = { ...d.state, clock: 5, clockRunning: true };
    for (let t = 0; t < 6; t += DT) d.tick(DT);
    expect(d.phase).toBe('over'); expect(d.won).toBe(false); expect(d.report!.big).toBe('Time runs out');
  });
  it('stops at the two-minute warning and never shows time going back up', () => {
    const d = make('winning', 3); d.state = { ...d.state, clock: 126, clockRunning: true }; let last = d.clock;
    for (let t = 0; t < 15; t += DT) { d.tick(DT); expect(d.clock).toBeLessThanOrEqual(last); last = d.clock; }
    expect(d.clock).toBe(120); expect(d.state.warningDone).toBe(true); expect(d.state.clockRunning).toBe(false);
  });
  it('the scoreboard clock only ever counts down, over whole drives', () => {
    for (let seed = 30; seed < 54; seed++) {
      const d = make('winning', seed), rng = makeRng(seed); let last = d.clock, wait = 0;
      for (let i = 0; i < 60 * 60 * 10 && d.phase !== 'over'; i++) {
        if (d.ask === 'flag') d.decide(true); else if (d.phase === 'call') { wait += DT; if (wait > 6) { wait = 0; d.call(pickOff(d.state, rng)); } }
        else if (d.phase === 'play') d.step(DT, d.kick ? kickAutopilot(d.kick) : { ...NO_KICK_INPUT, ...autopilot(d.play!) });
        else if (d.phase === 'after') { wait += DT; if (wait > 1.5) { wait = 0; d.next(); } }
        d.tick(DT);
        const c = d.clock; expect(c, `seed ${seed}, frame ${i}`).toBeLessThanOrEqual(last); expect(last - c, `seed ${seed}, frame ${i}`).toBeLessThanOrEqual(2); last = c;
      }
    }
  });
  it('a timeout stops the clock and is spent', () => {
    const d = make('winning', 3); d.state = { ...d.state, clock: 60, clockRunning: true }; const had = d.state.timeouts.home;
    for (let t = 0; t < 4; t += DT) d.tick(DT);
    d.special('timeout');
    expect(d.state.timeouts.home).toBe(had - 1); expect(d.state.clockRunning).toBe(false); expect(d.state.clock).toBeLessThanOrEqual(57); expect(d.phase).toBe('call');
  });
  it('a spike costs a down and stops the clock', () => {
    const d = make('winning', 3); d.state = { ...d.state, clockRunning: true }; d.special('spike');
    expect(d.state.down).toBe(2); expect(d.state.clockRunning).toBe(false);
  });
  it('refuses a field goal from too far away', () => { const d = make('winning', 3); d.special('field_goal'); expect(d.phase).toBe('call'); expect(d.state.down).toBe(1); });
});

const pad = (over: { pressed?: string[]; released?: string[]; held?: string[]; heldMs?: Record<string, number>; left?: [number, number]; right?: [number, number] } = {}): PadState => {
  const flags = (on: string[] = []) => new Proxy({}, { get: (_t, k) => on.includes(String(k)) }), ms = new Proxy({}, { get: (_t, k) => over.heldMs?.[String(k)] ?? 0 });
  const [lx, ly] = over.left ?? [0, 0], [rx, ry] = over.right ?? [0, 0];
  return { held: flags(over.held), pressed: flags(over.pressed), released: flags(over.released), heldMs: ms, left: { x: lx, y: ly }, right: { x: rx, y: ry }, l2: 0, r2: 0, source: 'gamepad', lost: false } as unknown as PadState;
};
const view = (phase: 'presnap' | 'live' | 'dead', receivers: number): LiveView => ({ phase, players: [], ball: null, controlled: 'q', carrier: 'q', receivers: Array.from({ length: receivers }, (_, i) => ({ id: `r${i}`, open: 1 })), losZ: 35, firstDownZ: 45, elapsed: 0 }) as unknown as LiveView;

describe('controls', () => {
  it('the button that snaps the ball does not also throw it', () => {
    const c = new Controls();
    expect(c.read(pad({ pressed: ['cross'], held: ['cross'] }), view('presnap', 5), true).snap).toBe(true);
    expect(c.read(pad({ released: ['cross'], heldMs: { cross: 200 } }), view('live', 5), true).throwTo).toBeNull();
  });
  it('square flips the play before the snap, on either side of the ball, and never after it', () => {
    const c = new Controls(), sq = pad({ pressed: ['square'] }), theirs = (phase: 'presnap' | 'live') => ({ ...view(phase, 0), offTeam: 1, carrier: 'x' }) as unknown as LiveView;
    const a = { ...c.read(sq, view('presnap', 5), true) }; expect([a.flipPlay, a.snap]).toEqual([true, false]);
    expect(modeOf(theirs('presnap'))).toBe('align'); const b = { ...c.read(sq, theirs('presnap'), false) }; expect([b.flipPlay, b.dive]).toEqual([true, false]);
    const d = { ...c.read(sq, theirs('live'), false) }; expect([d.flipPlay, d.dive]).toEqual([false, true]);
    expect(c.read(sq, view('live', 0), false).flipPlay).toBe(false);
  });
  it('on defence circle switches player before and after the snap, square dives and cross tackles', () => {
    const theirs = (phase: 'presnap' | 'live') => ({ ...view(phase, 0), offTeam: 1, carrier: 'x' }) as unknown as LiveView;
    for (const phase of ['presnap', 'live'] as const) {
      const press = (b: string) => { const o = new Controls().read(pad({ pressed: [b] }), theirs(phase), false); return [o.switchPlayer, o.dive, o.tackle]; };
      expect(press('circle'), phase).toEqual([true, false, false]);
      expect(press('square'), phase).toEqual([false, phase === 'live', false]);
      expect(press('cross'), phase).toEqual([false, false, phase === 'live']);
    }
  });
  it('a stick held while waiting for a kick means upfield as soon as the camera has turned', () => {
    const wait = { ...view('live', 0), offTeam: 1, carrier: null, kind: 'kickoff', meter: { stage: 'done' }, ball: { x: 26, y: 9, z: 100 } } as unknown as LiveView;
    const c = new Controls(), up = pad({ left: [0, -1] });
    expect(c.read(up, wait, false).moveZ).toBe(1);
    c.read(up, wait, false, 0, true);
    expect(c.read(up, { ...wait, carrier: 'q' } as LiveView, false, 0, true).moveZ).toBe(-1); // he has it: up is toward the other goal line
  });
  it('tap lobs, hold fires', () => {
    const c = new Controls(), v = view('live', 5); c.read(pad(), v, true);
    c.read(pad({ pressed: ['square'] }), v, true); const lob = { ...c.read(pad({ released: ['square'], heldMs: { square: 60 } }), v, true) };
    c.read(pad({ pressed: ['r1'] }), v, true); const bullet = { ...c.read(pad({ released: ['r1'], heldMs: { r1: 500 } }), v, true) };
    expect([lob.throwTo, lob.throwPower]).toEqual([2, 0]); expect([bullet.throwTo, bullet.throwPower]).toEqual([4, 1]);
  });
  it('ignores a button with no receiver behind it', () => {
    const c = new Controls(), v = view('live', 3); c.read(pad(), v, true); c.read(pad({ pressed: ['r1'] }), v, true);
    expect(c.read(pad({ released: ['r1'], heldMs: { r1: 100 } }), v, true).throwTo).toBeNull();
  });
  it('stick right on screen is -x on the field, up is upfield', () => {
    const o = new Controls().read(pad({ left: [1, -1] }), view('live', 0), false);
    expect(o.moveX).toBe(-1); expect(o.moveZ).toBe(1);
  });
  it('when the camera turns round mid-run, a held stick keeps its meaning until it is let go or swung', () => {
    const c = new Controls(), v = view('live', 0), down = pad({ left: [0, 1] });
    expect(c.read(down, v, false).moveZ).toBe(-1);
    expect(c.read(down, v, false, 0, true).moveZ).toBe(-1);                       // still running the same way
    expect(c.read(pad(), v, false, 0, true).moveZ).toBeCloseTo(0);
    expect(c.read(pad({ left: [0, -1] }), v, false, 0, true).moveZ).toBe(-1);     // up is now that way
    expect(c.read(pad({ left: [1, 0] }), v, false, 0, true).moveX).toBe(1);
  });
  it('one flick is one juke', () => {
    const c = new Controls(), v = view('live', 0); c.read(pad(), v, false);
    expect(c.read(pad({ right: [1, 0] }), v, false).juke).toBe(-1); expect(c.read(pad({ right: [1, 0] }), v, false).juke).toBe(0);
  });
  it('a quarterback slides, everyone else dives', () => {
    const c = new Controls(), v = view('live', 0); c.read(pad(), v, true);
    const q = { ...c.read(pad({ pressed: ['cross'] }), v, true) }, r = { ...c.read(pad({ pressed: ['cross'] }), v, false) };
    expect([q.slide, q.dive, r.slide, r.dive]).toEqual([true, false, false, true]);
  });
  it('knows which mode it is in', () => { expect([modeOf(view('presnap', 5)), modeOf(view('live', 5)), modeOf(view('live', 0)), modeOf(view('dead', 0))]).toEqual(['presnap', 'pass', 'run', 'watch']); });
});

it('every formation on the call sheet has a drawing and plays of its own', () => {
  for (const [list, plays, def] of [[OFF_FORMATION_LIST, OFF_PLAYS, false], [DEF_FORMATION_LIST, DEF_PLAYS, true]] as const) {
    const names = list.map((f) => f.name); expect(new Set(names).size).toBe(names.length);
    for (const n of names) { expect(formArt(n, def), n).not.toMatch(/NaN|undefined/); expect(plays.some((p) => p.formation === n), n).toBe(true); }
    for (const p of plays) expect(names, p.name).toContain(p.formation); // nothing is unreachable from the Formations page
  }
});
it('every play on the call sheet has a drawing', () => { for (const p of OFF_PLAYS) { const a = playArt(p); expect(a, p.name).toContain('class="one"'); expect(a).not.toMatch(/NaN|undefined/); } });
