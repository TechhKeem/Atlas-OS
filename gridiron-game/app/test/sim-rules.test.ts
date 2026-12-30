import { describe, expect, it } from 'vitest';
import { applyPlay, legalChoices, newGame, runOff, trySpot, type GameState, type PlayOutcome, type Penalty } from '../src/sim/rules';

const start = (playoff = false): GameState => newGame({ quarterMinutes: 15, playoff });
/** Home has 1st and 10 at its own 25 unless told otherwise. */
const at = (p: Partial<GameState> = {}): GameState => ({ ...start(), phase: 'scrimmage', possession: 'home', ballOn: 25, ...p });
const go = (s: GameState, ...plays: PlayOutcome[]): GameState => plays.reduce((st, o) => applyPlay(st, o).state, s);
const run = (yards: number, x: Partial<PlayOutcome> = {}): PlayOutcome => ({ type: 'run', yards, end: 'tackled', duration: 6, ...x });
const miss: PlayOutcome = { type: 'pass', end: 'incomplete', duration: 5 };
const score = (home: number, away: number) => ({ score: { home, away }, byQuarter: { home: [home, 0, 0, 0, 0], away: [away, 0, 0, 0, 0] } });
const foul = (on: Penalty['on'], yards: number, x: Partial<Penalty> = {}): Penalty => ({ on, yards, code: 'test', ...x });
const types = (s: GameState, o: PlayOutcome) => applyPlay(s, o).events.map((e) => e.type);

describe('downs and measurement', () => {
  it('gains, first downs and goal to go', () => {
    expect(go(at(), run(4))).toMatchObject({ down: 2, distance: 6, ballOn: 29 });
    expect(go(at(), run(9))).toMatchObject({ down: 2, distance: 1 });
    expect(go(at(), run(10))).toMatchObject({ down: 1, distance: 10, ballOn: 35 });
    expect(go(at({ ballOn: 85 }), run(9))).toMatchObject({ down: 2, distance: 1 });
    expect(go(at({ ballOn: 80 }), run(14))).toMatchObject({ down: 1, distance: 6, ballOn: 94 });
  });
  it('turns over on downs at the spot', () => {
    expect(go(at({ down: 4, distance: 3, ballOn: 60 }), run(2))).toMatchObject({ possession: 'away', ballOn: 38, down: 1 });
  });
  it('a sack loses yards and keeps the clock running', () => {
    expect(go(at(), { type: 'sack', yards: -7 })).toMatchObject({ down: 2, distance: 17, ballOn: 18, clockRunning: true });
  });
  it('kneel and spike use a down', () => {
    expect(go(at(), { type: 'kneel', yards: -1, duration: 2 })).toMatchObject({ down: 2, ballOn: 24, clockRunning: true });
    expect(go(at({ clockRunning: true }), { type: 'spike', duration: 1 })).toMatchObject({ down: 2, ballOn: 25, clockRunning: false });
  });
});

describe('clock', () => {
  it('uses a 40 second play clock and runs off time only when running', () => {
    const s = go(at(), run(3));
    expect(s.playClock).toBe(40);
    expect(go(s, run(3, { runoff: 90 })).clock).toBe(900 - 6 - 40 - 6);
    expect(go(go(at(), miss), run(3, { runoff: 30 })).clock).toBe(900 - 5 - 6);
  });
  it('stops out of bounds only late in a half', () => {
    expect(go(at(), run(3, { end: 'out_of_bounds' })).clockRunning).toBe(true);
    expect(go(at({ quarter: 2, clock: 110 }), run(3, { end: 'out_of_bounds' })).clockRunning).toBe(false);
    expect(go(at({ quarter: 4, clock: 290 }), run(3, { end: 'out_of_bounds' })).clockRunning).toBe(false);
  });
  it('stops at the two-minute warning, between plays or after one', () => {
    const r = runOff(at({ quarter: 2, clock: 140, clockRunning: true }), 38);
    expect(r.state).toMatchObject({ clock: 120, clockRunning: false, warningDone: true });
    const a = applyPlay(at({ quarter: 4, clock: 123 }), run(3));
    expect(a.state).toMatchObject({ clock: 117, clockRunning: false });
    expect(a.events.map((e) => e.type)).toContain('two_minute_warning');
  });
  it('ends the half before the snap if time runs out, and kicks off to the other side', () => {
    const r = applyPlay(at({ quarter: 2, clock: 10, clockRunning: true, warningDone: true }), run(75, { runoff: 30 }));
    expect(r.played).toBe(false);
    expect(r.state).toMatchObject({ quarter: 3, clock: 900, phase: 'kickoff', possession: 'away', score: { home: 0 } });
  });
  it('keeps possession between the first and second quarters', () => {
    expect(go(at({ clock: 3 }), run(4))).toMatchObject({ quarter: 2, clock: 900, ballOn: 29, down: 2, possession: 'home' });
  });
  it('gives three timeouts a half', () => {
    const s = go(at({ clockRunning: true }), { type: 'timeout', team: 'away' });
    expect(s).toMatchObject({ clockRunning: false, playClock: 25, timeouts: { home: 3, away: 2 } });
    const none = at({ timeouts: { home: 0, away: 3 } });
    expect(legalChoices(none)).not.toContain('timeout_home');
    expect(() => applyPlay(none, { type: 'timeout', team: 'home' })).toThrow();
    expect(go(at({ quarter: 2, clock: 2, timeouts: { home: 0, away: 1 } }), run(1)).timeouts).toEqual({ home: 3, away: 3 });
  });
});

describe('scoring', () => {
  it('touchdown, extra point from the 15 and two from the 2', () => {
    const td = go(at({ ballOn: 90 }), run(30));
    expect(td).toMatchObject({ phase: 'try', ballOn: 85, score: { home: 6, away: 0 } });
    expect(legalChoices(td)).toEqual(expect.arrayContaining(['extra_point', 'two_point']));
    expect(go(td, { type: 'extra_point', good: true })).toMatchObject({ phase: 'kickoff', possession: 'home', score: { home: 7 } });
    expect(go(td, { type: 'two_point', good: true }).score.home).toBe(8);
    expect(go(td, { type: 'two_point', good: false, defenseScores: true }).score).toEqual({ home: 6, away: 2 });
  });
  it('field goal is good, or the other side gets the spot of the kick', () => {
    expect(go(at({ ballOn: 70 }), { type: 'field_goal', kick: { result: 'good' } })).toMatchObject({ phase: 'kickoff', score: { home: 3 } });
    expect(go(at({ ballOn: 70 }), { type: 'field_goal', kick: { result: 'missed' } })).toMatchObject({ possession: 'away', ballOn: 37 });
    expect(go(at({ ballOn: 90 }), { type: 'field_goal', kick: { result: 'missed' } }).ballOn).toBe(20);
  });
  it('blocked kicks', () => {
    expect(go(at({ ballOn: 70 }), { type: 'field_goal', kick: { result: 'blocked', distance: -7, returnYards: 80 } }).score.away).toBe(6);
    expect(go(at({ ballOn: 30 }), { type: 'punt', kick: { result: 'blocked', distance: -10, returnYards: 5 } })).toMatchObject({ possession: 'away', ballOn: 85 });
    expect(go(at({ ballOn: 6 }), { type: 'punt', kick: { result: 'blocked', distance: -8, outOfEndZone: true } })).toMatchObject({ phase: 'freekick', score: { away: 2 } });
  });
  it('safety leads to a free kick from the 20', () => {
    const s = go(at({ ballOn: 3 }), run(-4));
    expect(s).toMatchObject({ phase: 'freekick', possession: 'home', ballOn: 20, score: { away: 2 } });
    expect(legalChoices(s)).toEqual(expect.arrayContaining(['kickoff', 'punt']));
    expect(go(s, { type: 'punt', kick: { result: 'fair_catch', distance: 50 } })).toMatchObject({ possession: 'away', ballOn: 30 });
  });
});

describe('kicks', () => {
  const ko = start(); // home kicks
  it('kickoff touchbacks, returns and out of bounds', () => {
    expect(go(ko, { type: 'kickoff', kick: { result: 'touchback' } })).toMatchObject({ possession: 'away', ballOn: 35, down: 1 });
    expect(go(ko, { type: 'kickoff', kick: { result: 'rolled_touchback' } }).ballOn).toBe(20);
    expect(go(ko, { type: 'kickoff', kick: { result: 'out_of_bounds' } }).ballOn).toBe(40);
    expect(go(ko, { type: 'kickoff', duration: 6, kick: { result: 'returned', distance: 61, returnYards: 24 } })).toMatchObject({ ballOn: 28, clock: 894, clockRunning: false });
    expect(go(ko, { type: 'kickoff', kick: { result: 'returned', distance: 61, returnYards: 96 } })).toMatchObject({ phase: 'try', score: { away: 6 } });
  });
  it('onside kick needs a team that is behind', () => {
    expect(() => applyPlay(ko, { type: 'onside', kick: { result: 'recovered', distance: 11 } })).toThrow();
    const behind = { ...ko, ...score(0, 7) };
    expect(go(behind, { type: 'onside', kick: { result: 'recovered', distance: 11 } })).toMatchObject({ possession: 'home', ballOn: 46 });
    expect(go(behind, { type: 'onside', kick: { result: 'lost', distance: 11 } })).toMatchObject({ possession: 'away', ballOn: 54 });
  });
  it('punts: touchback at the 20, fair catch, return, muff', () => {
    const s = at({ ballOn: 60, down: 4 });
    expect(go(s, { type: 'punt', kick: { result: 'touchback', distance: 45 } })).toMatchObject({ possession: 'away', ballOn: 20 });
    expect(go(s, { type: 'punt', kick: { result: 'fair_catch', distance: 30 } }).ballOn).toBe(10);
    expect(go(s, { type: 'punt', kick: { result: 'returned', distance: 30, returnYards: 8 } }).ballOn).toBe(18);
    expect(go(s, { type: 'punt', kick: { result: 'returned', distance: 30 }, turnover: { type: 'fumble', at: 12 } })).toMatchObject({ possession: 'home', ballOn: 88 });
  });
});

describe('turnovers', () => {
  it('interception with a return', () => {
    expect(go(at(), { type: 'pass', turnover: { type: 'interception', at: 45, returnYards: 10 } })).toMatchObject({ possession: 'away', ballOn: 65, clockRunning: false });
    expect(go(at(), { type: 'pass', turnover: { type: 'interception', at: 45, returnYards: 60 } }).score.away).toBe(6);
  });
  it('touchback on an interception in the end zone', () => {
    const r = applyPlay(at({ ballOn: 80 }), { type: 'pass', turnover: { type: 'interception', at: 105, returnYards: 0 } });
    expect(r.state).toMatchObject({ possession: 'away', ballOn: 20 });
    expect(r.events.map((e) => e.type)).toContain('touchback');
    expect(go(at({ ballOn: 80 }), { type: 'pass', turnover: { type: 'interception', at: 105, returnYards: 30 } }).ballOn).toBe(25);
  });
  it('fumble out of either end zone', () => {
    expect(go(at({ ballOn: 92 }), run(8, { turnover: { type: 'fumble', at: 100, outOfEndZone: true } }))).toMatchObject({ possession: 'away', ballOn: 20, score: { home: 0 } });
    expect(go(at({ ballOn: 4 }), run(-4, { turnover: { type: 'fumble', at: 0, outOfEndZone: true } }))).toMatchObject({ phase: 'freekick', score: { away: 2 } });
  });
  it('fumble recovered in the field', () => {
    const r = applyPlay(at(), run(5, { turnover: { type: 'fumble', at: 30, returnYards: 4 } }));
    expect(r.gain).toBe(5);
    expect(r.state).toMatchObject({ possession: 'away', ballOn: 74 });
  });
});

describe('penalties', () => {
  it('waits for accept or decline', () => {
    const r = applyPlay(at(), run(12, { penalties: [foul('offense', 10)] }));
    expect(r.state.phase).toBe('decision');
    expect(r.played).toBe(false);
    expect(legalChoices(r.state)).toEqual(['accept', 'decline']);
    expect(() => applyPlay(r.state, run(1))).toThrow();
    expect(go(r.state, { type: 'penalty_decision', accept: true })).toMatchObject({ ballOn: 15, down: 1, distance: 20 });
    expect(go(r.state, { type: 'penalty_decision', accept: false })).toMatchObject({ ballOn: 37, down: 1, distance: 10 });
  });
  it('dead-ball fouls need no choice', () => {
    expect(go(at(), { type: 'presnap_penalty', penalties: [foul('offense', 5, { preSnap: true })] })).toMatchObject({ ballOn: 20, distance: 15, down: 1, playClock: 25 });
    expect(go(at({ distance: 4 }), { type: 'presnap_penalty', penalties: [foul('defense', 5, { preSnap: true })] })).toMatchObject({ ballOn: 30, down: 1, distance: 10 });
  });
  it('half the distance to the goal, both ways', () => {
    expect(go(at({ ballOn: 8 }), run(0, { penalties: [foul('offense', 10, { accept: true })] }))).toMatchObject({ ballOn: 4, distance: 14 });
    expect(go(at({ ballOn: 90, distance: 10 }), run(0, { penalties: [foul('defense', 15, { accept: true })] })).ballOn).toBe(95);
  });
  it('automatic first down and spot fouls', () => {
    expect(go(at({ down: 3, distance: 15 }), { ...miss, penalties: [foul('defense', 5, { autoFirst: true, accept: true })] })).toMatchObject({ ballOn: 30, down: 1 });
    expect(go(at(), { ...miss, penalties: [foul('defense', 0, { enforce: 'spot', spot: 62, autoFirst: true, accept: true })] })).toMatchObject({ ballOn: 62, down: 1 });
  });
  it('loss of down', () => {
    expect(go(at({ down: 2 }), { type: 'sack', yards: -8, penalties: [foul('offense', 10, { enforce: 'spot', spot: 17, lossOfDown: true, accept: true })] })).toMatchObject({ ballOn: 17, down: 3, distance: 18 });
  });
  it('personal foul added to the end of the run', () => {
    expect(go(at(), run(6, { penalties: [foul('defense', 15, { enforce: 'end', autoFirst: true, accept: true })] }))).toMatchObject({ ballOn: 46, down: 1 });
  });
  it('a defensive foul wipes out a takeaway', () => {
    const o: PlayOutcome = { type: 'pass', turnover: { type: 'interception', at: 40 }, penalties: [foul('defense', 5, { autoFirst: true, accept: true })] };
    expect(go(at(), o)).toMatchObject({ possession: 'home', ballOn: 30 });
  });
  it('a foul on a return moves the return spot', () => {
    expect(go(start(), { type: 'kickoff', kick: { result: 'returned', distance: 61, returnYards: 30 }, penalties: [foul('defense', 10, { enforce: 'return', accept: true })] }).ballOn).toBe(24);
  });
  it('offsetting fouls replay the down', () => {
    const o = run(20, { penalties: [foul('offense', 10), foul('defense', 5)] });
    expect(go(at({ down: 2, distance: 7 }), o)).toMatchObject({ down: 2, distance: 7, ballOn: 25 });
    expect(types(at(), o)).toContain('offsetting');
  });
  it('a foul by the returning team takes the touchdown off', () => {
    const block = [foul('defense', 10, { enforce: 'return', accept: true })];
    const ko = applyPlay(start(), { type: 'kickoff', kick: { result: 'returned', distance: 61, returnYards: 96 }, penalties: block });
    expect(ko.state).toMatchObject({ phase: 'scrimmage', possession: 'away', ballOn: 42, score: { away: 0 } }); // caught at the 4, middle of the return 52, back 10
    expect(ko.events.map((e) => e.type)).toContain('penalty');
    expect(go(at({ ballOn: 40, down: 4 }), { type: 'punt', kick: { result: 'returned', distance: 40, returnYards: 80 }, penalties: block })).toMatchObject({ phase: 'scrimmage', ballOn: 50, score: { away: 0 } });
    const pick: PlayOutcome = { type: 'pass', turnover: { type: 'interception', at: 45, returnYards: 10 }, penalties: block };
    expect(go(at(), pick)).toMatchObject({ possession: 'away', ballOn: 55 });
    expect(go(at(), { ...pick, turnover: { type: 'interception', at: 45, returnYards: 60 } })).toMatchObject({ phase: 'scrimmage', possession: 'away', score: { away: 0 } });
  });
  it('a foul by the beaten team does not take a return touchdown off', () => {
    const r = applyPlay(start(), { type: 'kickoff', kick: { result: 'returned', distance: 61, returnYards: 96 }, penalties: [foul('offense', 15, { accept: true })] });
    expect(r.state).toMatchObject({ phase: 'try', score: { away: 6 } });
    expect(r.events.map((e) => e.type)).toContain('penalty_declined');
  });
  it('measures a foul on a two-point try from the 2, and on a kick from the 15', () => {
    const t = at({ phase: 'try', ballOn: 85, ...score(6, 0) });
    const off = (attempt: 'two_point' | 'extra_point', on: 'offense' | 'defense') => applyPlay(t, { type: 'presnap_penalty', attempt, penalties: [foul(on, 5, { preSnap: true })] });
    expect(off('two_point', 'defense').state).toMatchObject({ phase: 'try', ballOn: 99, tryOffset: 1 });
    expect(off('two_point', 'offense').state).toMatchObject({ ballOn: 93, tryOffset: -5 });
    expect(off('extra_point', 'defense').state).toMatchObject({ ballOn: 90, tryOffset: 5 });
    expect(trySpot('two_point', 5)).toBe(99);
  });
  it('restarts the clock after a foul on a running play, but not after an incompletion or late in a half', () => {
    const hold = [foul('offense', 10, { accept: true })];
    expect(go(at(), run(5, { penalties: hold }))).toMatchObject({ clockRunning: true, playClock: 25 });
    expect(go(at(), { ...miss, penalties: hold }).clockRunning).toBe(false);
    expect(go(at({ quarter: 2, clock: 90, warningDone: true }), run(5, { penalties: hold })).clockRunning).toBe(false);
    expect(go(at({ quarter: 4, clock: 290 }), run(5, { penalties: hold })).clockRunning).toBe(false);
    expect(go(at(), run(6, { penalties: [foul('defense', 15, { enforce: 'end', autoFirst: true, accept: true })] })).clockRunning).toBe(true);
  });
  it('safety on a penalty in the end zone', () => {
    const s = go(at({ ballOn: 2 }), run(5, { penalties: [foul('offense', 10, { spot: 0, accept: true })] }));
    expect(s).toMatchObject({ phase: 'freekick', possession: 'home', score: { away: 2 } });
  });
  it('no half ends on an accepted defensive foul', () => {
    const s = go(at({ quarter: 2, clock: 3, warningDone: true }), { ...miss, penalties: [foul('defense', 5, { accept: true })] });
    expect(s).toMatchObject({ quarter: 2, clock: 0, untimedDown: true, ballOn: 30 });
    expect(go(s, run(2))).toMatchObject({ quarter: 3, phase: 'kickoff' });
  });
  it('a half does end on a declined or offensive foul', () => {
    const s = at({ quarter: 2, clock: 3, warningDone: true });
    expect(go(s, { ...miss, penalties: [foul('offense', 10, { accept: true })] }).quarter).toBe(3);
    expect(go(s, { ...miss, penalties: [foul('defense', 5, { accept: false })] }).quarter).toBe(3);
  });
  it('takes ten seconds for a late offensive dead-ball foul', () => {
    const s = at({ quarter: 4, clock: 40, clockRunning: true, warningDone: true });
    expect(go(s, { type: 'presnap_penalty', penalties: [foul('offense', 5, { preSnap: true })] }).clock).toBe(30);
  });
});

describe('end of game and overtime', () => {
  const end = (p: Partial<GameState> = {}) => at({ quarter: 4, clock: 4, warningDone: true, byQuarter: { home: [0, 0, 0, 0], away: [0, 0, 0, 0] }, ...p });
  const ot = (p: Partial<GameState> = {}) => at({ quarter: 5, clock: 600, ...p });
  const fg: PlayOutcome = { type: 'field_goal', duration: 4, kick: { result: 'good' } };
  const noGood: PlayOutcome = { type: 'field_goal', duration: 4, kick: { result: 'missed' } };
  const tb: PlayOutcome = { type: 'kickoff', kick: { result: 'touchback' } };
  const td = run(99);
  const xp = (good = true): PlayOutcome => ({ type: 'extra_point', good });

  it('ends when someone leads, goes to overtime when tied', () => {
    expect(go(end({ ...score(3, 0) }), run(1)).phase).toBe('over');
    expect(go(end(), run(1))).toMatchObject({ quarter: 5, clock: 600, phase: 'kickoff', possession: 'away', timeouts: { home: 2, away: 2 } });
  });
  it('waives the try after a winning touchdown on the last play, but not a tying one', () => {
    expect(go(end(), td).phase).toBe('over');
    const s = go(end({ ...score(0, 6) }), td);
    expect(s.phase).toBe('try');
    expect(go(s, xp()).phase).toBe('over');
  });
  it('first-possession field goal gets an answer', () => {
    const a = go(ot({ ballOn: 70 }), fg);
    expect(a.phase).toBe('kickoff');
    const b = go(a, tb);
    expect(go({ ...b, ballOn: 70 }, noGood).phase).toBe('over');
    expect(go({ ...b, ballOn: 70 }, fg).phase).toBe('kickoff');       // tied again
    const win = go({ ...b, ballOn: 50 }, td);
    expect(win).toMatchObject({ phase: 'over', score: { home: 3, away: 6 } });
  });
  it('after two tied possessions the next score wins', () => {
    const tied = go({ ...go(ot({ ballOn: 70 }), fg, tb), ballOn: 70 }, fg, tb);
    expect(go({ ...tied, ballOn: 70 }, fg).phase).toBe('over');
  });
  it('first-possession touchdown still gets an answer', () => {
    const b = go(ot(), td, xp(), tb);
    expect(b.phase).toBe('scrimmage');
    const miss1 = go(b, td);
    expect(miss1.phase).toBe('try');
    expect(go(miss1, xp(false)).phase).toBe('over');
    expect(go(miss1, xp()).phase).toBe('kickoff');
    expect(go(miss1, { type: 'two_point', good: true }).phase).toBe('over');
    expect(go({ ...b, down: 4 }, run(1)).phase).toBe('over');
  });
  it('a defensive score on the first possession ends it', () => {
    expect(go(ot({ ballOn: 2 }), run(-3))).toMatchObject({ phase: 'over', score: { away: 2 } });
    expect(go(ot(), { type: 'pass', turnover: { type: 'interception', at: 30, returnYards: 40 } })).toMatchObject({ phase: 'over', score: { away: 6 } });
  });
  it('regular season can tie; playoffs carry on', () => {
    expect(go(ot({ clock: 3 }), run(1)).phase).toBe('over');
    const p = { ...ot({ clock: 3 }), options: { ...ot().options, playoff: true } };
    expect(go(p, run(1))).toMatchObject({ quarter: 6, clock: 900, phase: 'scrimmage', down: 2 });
    expect(go({ ...p, quarter: 6, byQuarter: { home: [0, 0, 0, 0, 0, 0], away: [0, 0, 0, 0, 0, 0] } }, run(1))).toMatchObject({ quarter: 7, phase: 'kickoff' });
  });
});
