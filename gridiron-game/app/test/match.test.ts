import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Match, type MatchMode } from '../src/game/match';
import { autopilot, pickDef, pickOff } from '../src/play';
import { kickAutopilot, NO_KICK_INPUT } from '../src/play/kick';
import { acceptPenalty, callOffence, lineup, makeRng, other, parseRoster } from '../src/sim';

const teams = parseRoster(readFileSync(new URL('../../data/roster.csv', import.meta.url), 'utf8'));
const DT = 1 / 60;
const make = (seed: number, minutes = 4, mode: MatchMode = 'game') => new Match(mode, teams[seed % 32]!, teams[(seed + 5) % 32]!, seed, 1, minutes);

/** A sensible person: calls plays as the simulation's coach would and lets the autopilot play them. */
export function playMatch(m: Match, seed: number, each?: (m: Match) => void, think = 3): Match {
  const rng = makeRng(seed), line = lineup(m.home, { injuries: 'off' }); let wait = 0;
  for (let i = 0; i < 60 * 60 * 90 && m.phase !== 'over'; i++) {
    if (m.phase === 'call') {
      if (m.ask && (wait += DT) > think) {
        wait = 0;
        if (m.ask === 'flag') m.decide(acceptPenalty(m.state));
        else if (m.ask === 'defence') m.defend(pickDef(m.state, rng));
        else {
          const c = m.goingForTwo ? { type: 'pass' as const } : callOffence(m.state, line, rng);
          if (c.type === 'run' || c.type === 'pass') m.call(pickOff(m.state, rng)); else m.special(c.type);
        }
      }
    } else if (m.phase === 'play') m.step(DT, m.kick ? kickAutopilot(m.kick) : { ...NO_KICK_INPUT, ...autopilot(m.play!) });
    else if ((wait += DT) > 1.5) { wait = 0; m.next(); }
    m.tick(DT);
    each?.(m);
  }
  return m;
}

const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1);
describe('a whole game', () => {
  it.each(SEEDS)('runs from kickoff to the final whistle, seed %i', (seed) => {
    const seen = new Set<string>(), said = new Set<string>(); let last = Infinity, q = 0;
    const m = playMatch(make(seed), seed, (g) => {
      const s = g.state, c = g.clock; if (g.ask) seen.add(g.ask); if (g.report) said.add(g.report.big);
      if (s.quarter !== q) { q = s.quarter; last = Infinity; }
      expect(c, `clock went up in quarter ${q}, phase ${g.phase}, state ${s.phase}`).toBeLessThanOrEqual(last);
      last = c;
    });
    expect(m.phase).toBe('over');
    expect(seen).toContain('offence'); expect(seen).toContain('defence'); expect(seen).toContain('kickoff');
    expect([...said].join()).not.toMatch(/undefined|NaN/); expect(said).toContain('Halftime');
    const box = m.log.box(), s = m.state;
    for (const side of ['home', 'away'] as const) {
      expect(box.teams[side].points).toBe(s.score[side]);
      expect(s.byQuarter[side].reduce((a, b) => a + b, 0)).toBe(s.score[side]);
      expect(box.teams[side].plays).toBeGreaterThan(8);
    }
    for (const e of m.log.entries) expect(e.text).not.toMatch(/undefined|NaN|someone/);
    expect(m.won).toBe(s.score.home > s.score.away);
  });

  it('somebody who only snaps the ball still reaches the end, with defences sent in by the coach', () => {
    const m = make(9, 1);
    for (let i = 0; i < 60 * 60 * 60 && m.phase !== 'over'; i++) {
      if (m.phase === 'play') m.step(DT, { ...NO_KICK_INPUT, snap: true }); else if (m.phase === 'after') m.next();
      else if (m.ask === 'kickoff') m.special('kickoff'); else if (m.ask === 'try') m.special('extra_point'); else if (m.ask === 'flag') m.decide(true);
      else if (m.ask === 'offence' && m.state.down === 4) m.special('punt');
      else if (m.ask === 'offence' && m.state.clock < 5) m.special('kneel');
      else if (m.ask === 'offence' && !m.state.clockRunning && m.playClock < 2) m.call(pickOff(m.state, makeRng(i)));
      m.tick(DT);
    }
    expect(m.phase).toBe('over');
  });
});

describe('choices in a game', () => {
  const at = (over: object, seed = 3) => { const m = make(seed); m.state = { ...m.state, phase: 'scrimmage', quarter: 4, clock: 100, warningDone: true, clockRunning: true, playClock: 40, ...over } as typeof m.state; m.phase = 'after'; m.report = null; m.next(); return m; };
  it('a timeout on defence stops the clock before the other team lets it run', () => {
    const m = at({ possession: 'away', score: { home: 10, away: 14 }, ballOn: 40, down: 1, distance: 10 });
    for (let t = 0; t < 1; t += DT) m.tick(DT);
    expect(m.canTimeout).toBe(true); m.special('timeout');
    expect(m.state.clockRunning).toBe(false); expect(m.state.clock).toBeGreaterThanOrEqual(98); expect(m.state.timeouts.home).toBe(2);
    expect(m.phase).toBe('call');
  });
  it('an untimed down at 0:00 is played, then the period ends', () => {
    const m = at({ quarter: 1, clock: 0, untimedDown: true, possession: 'home', ballOn: 40, down: 2, distance: 5, playClock: 25 });
    expect(m.ask).toBe('offence'); m.call(pickOff(m.state, makeRng(2)));
    for (let i = 0; i < 60 * 40 && (m.phase as string) === 'play'; i++) { m.step(DT, { ...NO_KICK_INPUT, ...autopilot(m.play!) }); m.tick(DT); }
    if (m.ask === 'flag') m.decide(false);
    expect(m.log.entries.some((e) => e.scrimmage || e.nullified)).toBe(true); expect(m.state.quarter).toBe(2);
  });
  it('kneeling uses the whole play clock', () => {
    const m = at({ possession: 'home', score: { home: 20, away: 14 }, timeouts: { home: 3, away: 0 }, ballOn: 40, down: 1, distance: 10 });
    m.special('kneel'); expect(m.state.clock).toBeLessThan(62); expect(m.state.down).toBe(2); expect(m.report!.big).toBe('Kneel down');
  });
  it('a two-point try is a live play from the two', () => {
    let made = 0, missed = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const m = make(seed); m.state = { ...m.state, phase: 'try', possession: 'home', ballOn: 85, score: { home: 6, away: 0 } }; m.phase = 'after'; m.next();
      expect(m.ask).toBe('try'); m.special('two_point'); expect(m.ask).toBe('offence'); expect(m.canPunt).toBe(false);
      m.call(pickOff({ ...m.state, phase: 'scrimmage', ballOn: 98, down: 4, distance: 2 }, makeRng(seed)));
      expect(m.view!.losZ).toBe(108);
      for (let i = 0; i < 60 * 40 && (m.phase as string) === 'play'; i++) { m.step(DT, { ...NO_KICK_INPUT, ...autopilot(m.play!) }); m.tick(DT); }
      if (m.ask === 'flag' || m.state.phase === 'try') continue;
      expect(m.state.phase).toBe('kickoff'); if (m.state.score.home === 8) made++; else { expect(m.state.score.home).toBe(6); missed++; }
    }
    expect(made).toBeGreaterThan(3); expect(missed).toBeGreaterThan(3);
  });
  it('asks about a flag, and both answers say where they leave the ball', () => {
    let asked = 0;
    for (let seed = 1; seed <= 3; seed++) playMatch(make(seed, 2), seed, (m) => {
      if (m.ask !== 'flag') return; asked++;
      for (const c of m.choices!) expect(c.length).toBeGreaterThan(8);
      m.decide(true); expect(m.ask).not.toBe('flag');
    });
    expect(asked).toBeGreaterThan(0);
  });
  it('the same seed and choices give the same game', () => {
    const a = playMatch(make(4, 1), 4), b = playMatch(make(4, 1), 4);
    expect(a.log.entries.map((e) => e.text)).toEqual(b.log.entries.map((e) => e.text)); expect(a.state.score).toEqual(b.state.score); expect(other('home')).toBe('away');
  });
});
