/** Pro-style rules as a pure state machine. No ratings, no players, no randomness. */
import type { Side } from './types';
import type { ApplyResult, Choice, GameEvent, GameState, Penalty, PlayOutcome, RulesOptions } from './rules-types';
export * from './rules-types';

export const RULES = {
  PLAY_CLOCK: 40,
  PLAY_CLOCK_SHORT: 25,
  TWO_MINUTE: 120,
  OOB_WINDOW_FIRST_HALF: 120,
  OOB_WINDOW_SECOND_HALF: 300,
  TIMEOUTS_PER_HALF: 3,
  TIMEOUTS_REGULAR_OT: 2,
  OT_FRACTION: 2 / 3,              // regular-season overtime: 10 of 15 minutes
  KICKOFF_SPOT: 35,
  SAFETY_KICK_SPOT: 20,
  KICKOFF_TOUCHBACK: 35,           // kick reaching the end zone in the air
  KICKOFF_ROLL_TOUCHBACK: 20,      // unsure: lands in play, then rolls in
  SAFETY_KICK_TOUCHBACK: 20,       // unsure
  KICKOFF_OUT_OF_BOUNDS: 40,
  TOUCHBACK: 20,                   // punts, turnovers
  FG_EXTRA_YARDS: 17,
  FG_HOLD_DEPTH: 7,
  FG_MISS_MIN_SPOT: 20,
  XP_SPOT: 85,                     // snap from the 15
  TWO_POINT_SPOT: 98,
  RUNOFF_WINDOW: 60,               // 10-second runoff for offensive dead-ball fouls
  RUNOFF_SECONDS: 10,
  ONSIDE_ONLY_WHEN_TRAILING: true, // unsure
} as const;

export const other = (s: Side): Side => (s === 'home' ? 'away' : 'home');
const periodLength = (s: GameState): number => {
  const q = Math.round(s.options.quarterMinutes * 60);
  return s.quarter > 4 && !s.options.playoff ? Math.round(q * RULES.OT_FRACTION) : q;
};

export function newGame(options: RulesOptions): GameState {
  const o: Required<RulesOptions> = {
    quarterMinutes: options.quarterMinutes, playoff: options.playoff,
    openingReceiver: options.openingReceiver ?? 'away', otReceiver: options.otReceiver ?? 'home',
  };
  return {
    options: o, quarter: 1, clock: Math.round(o.quarterMinutes * 60), phase: 'kickoff',
    possession: other(o.openingReceiver), ballOn: RULES.KICKOFF_SPOT, down: 1, distance: 10,
    score: { home: 0, away: 0 }, byQuarter: { home: [0], away: [0] },
    timeouts: { home: RULES.TIMEOUTS_PER_HALF, away: RULES.TIMEOUTS_PER_HALF },
    clockRunning: false, playClock: RULES.PLAY_CLOCK_SHORT, warningDone: false, untimedDown: false,
    tryOffset: 0, otHad: { home: false, away: false }, pending: null,
  };
}

export function legalChoices(s: GameState): Choice[] {
  if (s.phase === 'over') return [];
  if (s.phase === 'decision') return ['accept', 'decline'];
  const c: Choice[] = [];
  if (s.phase === 'kickoff' || s.phase === 'freekick') {
    c.push('kickoff');
    if (s.phase === 'freekick') c.push('punt');
    if (!RULES.ONSIDE_ONLY_WHEN_TRAILING || s.score[s.possession] < s.score[other(s.possession)]) c.push('onside');
  } else if (s.phase === 'try') {
    c.push('extra_point', 'two_point');
  } else {
    c.push('run', 'pass', 'punt', 'field_goal', 'kneel');
    if (s.clockRunning && s.down < 4) c.push('spike');
  }
  if (s.timeouts.home > 0) c.push('timeout_home');
  if (s.timeouts.away > 0) c.push('timeout_away');
  return c;
}

function clone(s: GameState): GameState {
  return {
    ...s, score: { ...s.score }, timeouts: { ...s.timeouts }, otHad: { ...s.otHad },
    byQuarter: { home: s.byQuarter.home.slice(), away: s.byQuarter.away.slice() },
  };
}

// ---------------------------------------------------------------- small helpers
function addPoints(s: GameState, side: Side, pts: number): void {
  s.score[side] += pts;
  s.byQuarter[side][s.quarter - 1]! += pts;
}
const half = (yards: number, room: number): number => (yards * 2 > room ? Math.floor(room / 2) : yards);

/** Where a try is snapped from. A foul that moves the kick up moves a two-point try half the distance: from the 2 to the 1. */
export const trySpot = (type: 'extra_point' | 'two_point', offset: number): number =>
  type === 'two_point' ? RULES.TWO_POINT_SPOT + Math.min(1, offset) : RULES.XP_SPOT + offset;

function firstDown(s: GameState, side: Side, spot: number): void {
  s.phase = 'scrimmage';
  s.possession = side;
  s.ballOn = Math.min(99, Math.max(1, spot));
  s.down = 1;
  s.distance = Math.min(10, 100 - s.ballOn);
}
function setKickoff(s: GameState, kicking: Side): void {
  s.phase = 'kickoff'; s.possession = kicking; s.ballOn = RULES.KICKOFF_SPOT; s.down = 1; s.distance = 10;
}
function touchdown(s: GameState, side: Side, ev: GameEvent[]): void {
  addPoints(s, side, 6);
  ev.push({ type: 'touchdown', side, points: 6 });
  s.phase = 'try'; s.possession = side; s.ballOn = RULES.XP_SPOT; s.down = 1; s.distance = 100 - RULES.XP_SPOT; s.tryOffset = 0;
}
/** `by` is the team that gave the safety up; it then free kicks. */
function safety(s: GameState, by: Side, ev: GameEvent[]): void {
  addPoints(s, other(by), 2);
  ev.push({ type: 'safety', side: other(by), points: 2 });
  s.phase = 'freekick'; s.possession = by; s.ballOn = RULES.SAFETY_KICK_SPOT; s.down = 1; s.distance = 10;
}
function touchbackFor(s: GameState, side: Side, spot: number, ev: GameEvent[]): void {
  ev.push({ type: 'touchback', side });
  firstDown(s, side, spot);
}

function endGame(s: GameState, ev: GameEvent[]): void {
  s.phase = 'over'; s.clockRunning = false; s.pending = null; s.untimedDown = false;
  ev.push({ type: 'game_over' });
}

function endPeriod(s: GameState, ev: GameEvent[]): void {
  ev.push({ type: 'period_end' });
  const q = s.quarter;
  const tied = s.score.home === s.score.away;
  if ((q === 4 && !tied) || (q > 4 && !s.options.playoff)) { endGame(s, ev); return; }
  s.quarter = q + 1;
  s.byQuarter.home.push(0); s.byQuarter.away.push(0);
  s.clock = periodLength(s);
  s.clockRunning = false;
  s.playClock = RULES.PLAY_CLOCK_SHORT;
  const newOtHalf = q > 4 && (s.quarter - 5) % 2 === 0;
  if (q === 2 || q === 4 || q > 4) s.warningDone = false;
  if (q === 2) {
    ev.push({ type: 'half_end' });
    s.timeouts = { home: RULES.TIMEOUTS_PER_HALF, away: RULES.TIMEOUTS_PER_HALF };
    setKickoff(s, s.options.openingReceiver);
  } else if (q === 4) {
    ev.push({ type: 'overtime' });
    const n = s.options.playoff ? RULES.TIMEOUTS_PER_HALF : RULES.TIMEOUTS_REGULAR_OT;
    s.timeouts = { home: n, away: n };
    setKickoff(s, other(s.options.otReceiver));
  } else if (newOtHalf) {
    s.timeouts = { home: RULES.TIMEOUTS_PER_HALF, away: RULES.TIMEOUTS_PER_HALF };
    setKickoff(s, s.options.otReceiver);
  }
}

const warningPeriod = (s: GameState): boolean => s.quarter % 2 === 0 || (s.quarter > 4 && !s.options.playoff);

/** Take time off the clock, stopping at the two-minute warning. */
function tick(s: GameState, seconds: number, ev: GameEvent[], betweenPlays: boolean): void {
  if (seconds <= 0) return;
  const before = s.clock;
  let after = Math.max(0, before - seconds);
  if (!s.warningDone && warningPeriod(s) && before > RULES.TWO_MINUTE && after <= RULES.TWO_MINUTE) {
    if (betweenPlays) after = RULES.TWO_MINUTE;
    s.warningDone = true;
    s.clockRunning = false;
    ev.push({ type: 'two_minute_warning' });
  }
  s.clock = after;
}

/** Time passing between plays. May end the period. */
export function runOff(state: GameState, seconds: number): { state: GameState; events: GameEvent[] } {
  const s = clone(state);
  const ev: GameEvent[] = [];
  if (s.clockRunning && s.phase === 'scrimmage') {
    tick(s, Math.min(seconds, s.playClock), ev, true);
    if (s.clock <= 0 && !s.untimedDown) endPeriod(s, ev);
  }
  return { state: s, events: ev };
}

const inOobWindow = (s: GameState): boolean =>
  (s.quarter === 2 && s.clock <= RULES.OOB_WINDOW_FIRST_HALF) ||
  (s.quarter === 4 && s.clock <= RULES.OOB_WINDOW_SECOND_HALF) ||
  (s.quarter > 4 && s.clock <= RULES.TWO_MINUTE);

// ---------------------------------------------------------------- penalties
function enforcePrevious(s: GameState, p: Penalty, ev: GameEvent[], attempt: 'extra_point' | 'two_point' = 'extra_point'): void {
  const off = s.possession;
  const foulSide = p.on === 'offense' ? off : other(off);
  if (s.phase === 'try') {
    const at = trySpot(attempt, s.tryOffset);
    const y = p.on === 'offense' ? -p.yards : half(p.yards, 100 - at);
    s.tryOffset += y;
    s.ballOn = at + y;
    ev.push({ type: 'penalty', side: foulSide, yards: Math.abs(y), code: p.code });
    return;
  }
  if (s.phase === 'kickoff' || s.phase === 'freekick') { // re-kick from a moved spot
    const y = p.on === 'offense' ? -half(p.yards, s.ballOn) : half(p.yards, 100 - s.ballOn);
    s.ballOn += y;
    ev.push({ type: 'penalty', side: foulSide, yards: Math.abs(y), code: p.code });
    return;
  }
  if (p.on === 'offense') {
    if (p.spot !== undefined && p.spot <= 0) {
      ev.push({ type: 'penalty', side: foulSide, yards: s.ballOn, code: p.code });
      safety(s, off, ev);
      return;
    }
    let y: number;
    if (p.enforce === 'spot' && p.spot !== undefined && p.spot < s.ballOn) y = s.ballOn - p.spot; // the spot itself (intentional grounding)
    else y = half(p.yards, s.ballOn);
    y = Math.min(y, s.ballOn - 1);
    s.ballOn -= y;
    s.distance += y;
    ev.push({ type: 'penalty', side: foulSide, yards: y, code: p.code });
    if (p.lossOfDown) {
      s.down += 1;
      if (s.down > 4) { ev.push({ type: 'turnover_on_downs', side: off }); firstDown(s, other(off), 100 - s.ballOn); }
    }
    return;
  }
  let y: number;
  if (p.enforce === 'spot' && p.spot !== undefined) y = Math.max(0, Math.min(99, p.spot) - s.ballOn);
  else y = half(p.yards, 100 - s.ballOn);
  s.ballOn += y;
  ev.push({ type: 'penalty', side: foulSide, yards: y, code: p.code });
  if (p.autoFirst || y >= s.distance) { ev.push({ type: 'first_down', side: off }); firstDown(s, off, s.ballOn); }
  else s.distance -= y;
}

// ---------------------------------------------------------------- play resolution
interface Ctx { s: GameState; ev: GameEvent[]; gain: number; endFoul: Penalty | null }

/** Penalty added on the end of a kick return or turnover return, against either team. */
function returnSpot(c: Ctx, spot: number, returner: Side): number {
  const p = c.endFoul;
  if (!p || spot >= 100) return spot;
  c.endFoul = null;
  const foulSide = p.on === 'offense' ? c.s.possession : other(c.s.possession);
  const s0 = Math.max(1, spot);
  const y = foulSide === returner ? -half(p.yards, s0) : half(p.yards, 100 - s0);
  c.ev.push({ type: 'penalty', side: foulSide, yards: Math.abs(y), code: p.code });
  return s0 + y;
}

/**
 * A return reached the end zone. If the returning team fouled on the way, the touchdown comes off and the ball goes back:
 * the outcome has no foul spot, so the middle of the return stands in for it. A foul by the beaten team is simply declined.
 */
function returnTouchdown(c: Ctx, start: number, returner: Side): void {
  const p = c.endFoul;
  const foulSide = p && (p.on === 'offense' ? c.s.possession : other(c.s.possession));
  if (p && foulSide === returner) {
    firstDown(c.s, returner, returnSpot(c, Math.min(99, Math.max(1, Math.round((Math.max(0, start) + 100) / 2))), returner));
    return;
  }
  if (p) { c.endFoul = null; c.ev.push({ type: 'penalty_declined', side: foulSide!, code: p.code }); }
  touchdown(c.s, returner, c.ev);
}

function takeaway(c: Ctx, o: PlayOutcome): void {
  const { s, ev } = c;
  const t = o.turnover!;
  const off = s.possession, def = other(off);
  if (t.outOfEndZone) {
    if (t.at >= 100) { ev.push({ type: 'turnover', side: off }); touchbackFor(s, def, RULES.TOUCHBACK, ev); }
    else safety(s, off, ev);
    return;
  }
  ev.push({ type: 'turnover', side: off });
  const start = 100 - t.at;
  const end = start + (t.returnYards ?? 0);
  if (end >= 100) { returnTouchdown(c, start, def); return; }
  if (end <= 0) { touchbackFor(s, def, RULES.TOUCHBACK, ev); return; }
  firstDown(s, def, returnSpot(c, end, def));
}

function scrimmage(c: Ctx, o: PlayOutcome): void {
  const { s, ev } = c;
  const off = s.possession;
  s.untimedDown = false;
  if (o.turnover) {
    if (o.type === 'run' || o.type === 'sack' || (o.type === 'pass' && o.turnover.type === 'fumble')) {
      c.gain = Math.min(100, Math.max(0, o.turnover.at)) - s.ballOn;
    }
    takeaway(c, o);
    s.clockRunning = false;
    return;
  }
  const incomplete = o.end === 'incomplete' || o.type === 'spike';
  let yards = incomplete ? 0 : o.type === 'kneel' ? (o.yards ?? -1) : (o.yards ?? 0);
  yards = Math.min(yards, 100 - s.ballOn);
  yards = Math.max(yards, -s.ballOn);
  c.gain = yards;
  let spot = s.ballOn + yards;
  s.clockRunning = !incomplete && (o.end !== 'out_of_bounds' || !inOobWindow(s));
  if (spot >= 100) { c.endFoul = null; s.clockRunning = false; touchdown(s, off, ev); return; }
  if (spot <= 0 && !incomplete) { s.clockRunning = false; safety(s, off, ev); return; }
  let gained = yards;
  let auto = false;
  const p = c.endFoul;
  if (p) { // defensive personal foul tacked on the end of the play
    c.endFoul = null;
    const y = half(p.yards, 100 - spot);
    spot += y; gained += y; auto = p.autoFirst ?? false;
    s.clockRunning = s.clockRunning && !inOobWindow(s);
    s.playClock = RULES.PLAY_CLOCK_SHORT;
    ev.push({ type: 'penalty', side: other(off), yards: y, code: p.code });
  }
  if (auto || gained >= s.distance) { ev.push({ type: 'first_down', side: off }); firstDown(s, off, spot); return; }
  if (s.down >= 4) {
    ev.push({ type: 'turnover_on_downs', side: off });
    s.clockRunning = false;
    firstDown(s, other(off), 100 - spot);
    return;
  }
  s.down += 1;
  s.distance -= gained;
  s.ballOn = spot;
}

function fieldGoal(c: Ctx, o: PlayOutcome): void {
  const { s, ev } = c;
  const off = s.possession, def = other(off);
  const k = o.kick!;
  s.clockRunning = false;
  s.untimedDown = false;
  if (k.result === 'good') {
    addPoints(s, off, 3);
    ev.push({ type: 'field_goal', side: off, points: 3 });
    setKickoff(s, off);
    return;
  }
  ev.push({ type: 'missed_field_goal', side: off });
  if (k.result === 'blocked' && k.outOfEndZone) { safety(s, off, ev); return; }
  if (k.result === 'blocked' && k.returnYards !== undefined) {
    const from = 100 - (s.ballOn + (k.distance ?? -RULES.FG_HOLD_DEPTH));
    const end = from + k.returnYards;
    if (end >= 100) { returnTouchdown(c, from, def); return; }
    firstDown(s, def, returnSpot(c, end, def));
    return;
  }
  firstDown(s, def, Math.max(RULES.FG_MISS_MIN_SPOT, 100 - (s.ballOn - RULES.FG_HOLD_DEPTH)));
}

/** Kickoffs, free kicks and punts. */
function kick(c: Ctx, o: PlayOutcome): void {
  const { s, ev } = c;
  const kicking = s.possession, rec = other(kicking);
  const k = o.kick!;
  const isPunt = o.type === 'punt' && s.phase === 'scrimmage';
  const free = s.phase === 'freekick';
  const landing = s.ballOn + (k.distance ?? 0); // kicking team's frame
  s.clockRunning = false;
  s.untimedDown = false;
  if (o.type === 'onside') {
    if (k.result === 'recovered') { firstDown(s, kicking, landing); return; }
    firstDown(s, rec, returnSpot(c, 100 - landing, rec));
    return;
  }
  if (k.result === 'blocked' && k.outOfEndZone) { safety(s, kicking, ev); return; }
  if (k.result === 'touchback' || k.result === 'rolled_touchback') {
    const spot = isPunt ? RULES.TOUCHBACK : free ? RULES.SAFETY_KICK_TOUCHBACK
      : k.result === 'touchback' ? RULES.KICKOFF_TOUCHBACK : RULES.KICKOFF_ROLL_TOUCHBACK;
    touchbackFor(s, rec, returnSpot(c, spot, rec), ev);
    return;
  }
  if (k.result === 'out_of_bounds' && !isPunt) {
    firstDown(s, rec, returnSpot(c, RULES.KICKOFF_OUT_OF_BOUNDS, rec));
    return;
  }
  if (isPunt && k.result !== 'blocked' && landing >= 100) { touchbackFor(s, rec, returnSpot(c, RULES.TOUCHBACK, rec), ev); return; }
  if (o.turnover) { // muff or fumbled return recovered by the kicking team; `at` is in the returner's frame
    ev.push({ type: 'turnover', side: rec });
    const start = 100 - o.turnover.at;
    const end = start + (o.turnover.returnYards ?? 0);
    if (end >= 100) { touchdown(s, kicking, ev); return; }
    if (o.turnover.at <= 0) { touchdown(s, kicking, ev); return; }
    firstDown(s, kicking, end);
    return;
  }
  const canReturn = k.result === 'returned' || k.result === 'blocked';
  const end = 100 - landing + (canReturn ? (k.returnYards ?? 0) : 0);
  if (end >= 100) { returnTouchdown(c, 100 - landing, rec); return; }
  if (end <= 0) { touchbackFor(s, rec, RULES.TOUCHBACK, ev); return; }
  firstDown(s, rec, returnSpot(c, end, rec));
}

function tryPlay(c: Ctx, o: PlayOutcome): void {
  const { s, ev } = c;
  const off = s.possession;
  s.clockRunning = false;
  s.untimedDown = false;
  if (o.defenseScores) {
    addPoints(s, other(off), 2);
    ev.push({ type: 'two_point', side: other(off), points: 2 });
  } else if (o.good) {
    const pts = o.type === 'two_point' ? 2 : 1;
    addPoints(s, off, pts);
    ev.push({ type: o.type === 'two_point' ? 'two_point' : 'extra_point', side: off, points: pts });
  } else ev.push({ type: 'try_failed', side: off });
  s.tryOffset = 0;
  setKickoff(s, off);
}

const KICK_TYPES = new Set(['kickoff', 'onside']);
function checkLegal(s: GameState, o: PlayOutcome): void {
  if (o.type === 'presnap_penalty') return;
  const t = o.type;
  const ok = s.phase === 'kickoff' ? KICK_TYPES.has(t)
    : s.phase === 'freekick' ? KICK_TYPES.has(t) || t === 'punt'
    : s.phase === 'try' ? t === 'extra_point' || t === 'two_point'
    : s.phase === 'scrimmage' ? !KICK_TYPES.has(t) && t !== 'extra_point' && t !== 'two_point'
    : false;
  if (!ok) throw new Error(`play '${t}' is not legal in phase '${s.phase}'`);
  if (t === 'onside' && RULES.ONSIDE_ONLY_WHEN_TRAILING && s.score[s.possession] >= s.score[other(s.possession)]) {
    throw new Error('only a team that is behind may try an onside kick');
  }
}

/** Decide whether the period, overtime or game is over after a play. */
function settle(s: GameState, ev: GameEvent[], holder: Side, ended: boolean): void {
  if (s.quarter > 4) {
    const scored = ev.some((e) => e.points !== undefined);
    if (ended) s.otHad[holder] = true;
    const lead: Side | null = s.score.home > s.score.away ? 'home' : s.score.away > s.score.home ? 'away' : null;
    const tryStillMatters = s.phase === 'try' && lead !== s.possession;
    const defensiveScore = ev.some((e) => e.points !== undefined && e.side !== holder);
    if (lead && (ended || scored) && !tryStillMatters &&
        ((s.otHad.home && s.otHad.away) || (defensiveScore && lead !== holder))) {
      endGame(s, ev);
      return;
    }
  }
  if (s.clock > 0) return;
  if (s.phase === 'try') {
    // A touchdown on the last play: the try is waived when it can no longer change the result.
    const diff = s.score[s.possession] - s.score[other(s.possession)];
    const lastPlayOfGame = s.quarter >= 4 && (s.quarter === 4 || !s.options.playoff);
    if (!(lastPlayOfGame && (diff > 0 || diff < -2))) return;
  }
  if (s.untimedDown) return;
  endPeriod(s, ev);
}

export function applyPlay(state: GameState, outcome: PlayOutcome): ApplyResult {
  if (state.phase === 'over') throw new Error('the game is over');
  let s = clone(state);
  let ev: GameEvent[] = [];
  let o = outcome;
  const result = (played: boolean, nullified = false, gain = 0): ApplyResult => ({ state: s, events: ev, played, nullified, gain });

  if (o.type === 'timeout') {
    const t = o.team ?? s.possession;
    if (s.timeouts[t] <= 0 || s.phase === 'decision') throw new Error(`${t} cannot call a timeout`);
    s.timeouts[t] -= 1;
    s.clockRunning = false;
    s.playClock = RULES.PLAY_CLOCK_SHORT;
    ev.push({ type: 'timeout', side: t });
    return result(false);
  }
  if (o.type === 'penalty_decision') {
    if (s.phase !== 'decision' || !s.pending) throw new Error('no penalty is waiting');
    const prev = s.pending.outcome;
    s.phase = s.pending.phase;
    s.pending = null;
    o = { ...prev, runoff: 0, penalties: prev.penalties!.map((p) => ({ ...p, accept: outcome.accept ?? false })) };
  } else {
    if (s.phase === 'decision') throw new Error('a penalty decision is waiting');
    checkLegal(s, o);
    if (o.runoff && s.clockRunning && s.phase === 'scrimmage') {
      const r = runOff(s, o.runoff);
      s = r.state; ev = r.events;
      if (ev.some((e) => e.type === 'period_end')) return result(false);
    }
  }

  /** After a live-ball foul the clock restarts on the ready signal if the play itself would have kept it going, except late in a half. */
  const clockRestarts = (off: Side): boolean => s.phase === 'scrimmage' && s.possession === off && !inOobWindow(s) && s.clock > 0 &&
    (o.type === 'run' || o.type === 'sack' || o.type === 'kneel' || (o.type === 'pass' && o.end !== 'incomplete')) && !o.turnover;
  const flags = o.penalties ?? [];
  const dead = flags.find((p) => p.preSnap) ?? (o.type === 'presnap_penalty' ? flags[0] : undefined);
  if (dead) {
    const wasRunning = s.clockRunning;
    const off = s.possession;
    enforcePrevious(s, dead, ev, o.attempt);
    s.playClock = RULES.PLAY_CLOCK_SHORT;
    s.clockRunning = wasRunning && s.possession === off && s.phase === 'scrimmage' && !inOobWindow(s);
    if (wasRunning && dead.on === 'offense' && (s.quarter === 2 || s.quarter === 4) && s.clock <= RULES.RUNOFF_WINDOW &&
        s.score[off] <= s.score[other(off)]) {
      s.clock = Math.max(0, s.clock - RULES.RUNOFF_SECONDS);
      s.clockRunning = true;
      ev.push({ type: 'ten_second_runoff', side: off });
    }
    settle(s, ev, off, false);
    return result(false, true);
  }

  const offense = flags.find((p) => p.on === 'offense');
  const defense = flags.find((p) => p.on === 'defense');
  const holder: Side = s.phase === 'kickoff' || s.phase === 'freekick' ? other(s.possession) : s.possession;
  if (offense && defense) {
    ev.push({ type: 'offsetting' });
    const warned = s.warningDone;
    if (s.phase !== 'try') tick(s, o.duration ?? 0, ev, false);
    s.clockRunning = clockRestarts(s.possession) && s.warningDone === warned;
    s.playClock = RULES.PLAY_CLOCK_SHORT;
    if (s.clock <= 0) { s.untimedDown = true; ev.push({ type: 'untimed_down' }); }
    return result(true, true);
  }
  const flag = offense ?? defense ?? null;
  if (flag && flag.accept === undefined) {
    s.pending = { outcome: o, phase: s.phase };
    s.phase = 'decision';
    ev.push({ type: 'penalty_flag', side: flag.on === 'offense' ? s.possession : other(s.possession), code: flag.code });
    return result(false);
  }

  const startPhase = s.phase;
  const warnedBefore = s.warningDone;
  if (startPhase !== 'try') tick(s, o.duration ?? 0, ev, false);
  const warnedDuringPlay = s.warningDone && !warnedBefore;
  s.playClock = RULES.PLAY_CLOCK;

  const accepted = flag?.accept ? flag : null;
  if (flag && !accepted) ev.push({ type: 'penalty_declined', side: flag.on === 'offense' ? s.possession : other(s.possession), code: flag.code });

  const isKick = o.type === 'punt' || KICK_TYPES.has(o.type);
  // a foul before a change of possession lets the offence keep the ball
  // (a foul on the return itself comes after it, so the takeaway stands)
  const wipesTakeaway = !isKick && o.turnover !== undefined && accepted?.on === 'defense' && accepted.enforce !== 'return';
  const addOn = accepted && !wipesTakeaway && (isKick || accepted.enforce === 'return' || accepted.enforce === 'end') ? accepted : null;
  if (accepted && !addOn) {
    const off = s.possession;
    s.untimedDown = false;
    enforcePrevious(s, accepted, ev, o.type === 'two_point' ? 'two_point' : 'extra_point');
    s.clockRunning = clockRestarts(off) && !warnedDuringPlay;
    s.playClock = RULES.PLAY_CLOCK_SHORT;
    if (s.clock <= 0 && accepted.on === 'defense') { s.untimedDown = true; ev.push({ type: 'untimed_down' }); }
    settle(s, ev, off, s.possession !== off || s.phase === 'freekick');
    return result(true, true);
  }

  const c: Ctx = { s, ev, gain: 0, endFoul: addOn };
  const offBefore = s.possession;
  if (startPhase === 'try') tryPlay(c, o);
  else if (isKick) kick(c, o);
  else if (o.type === 'field_goal') fieldGoal(c, o);
  else scrimmage(c, o);
  if (warnedDuringPlay) s.clockRunning = false;

  // no period ends on an accepted defensive foul (the offence's fouls can still be on a kick)
  if (addOn && addOn.on === 'defense' && s.clock <= 0 && s.possession === offBefore && s.phase === 'scrimmage') {
    s.untimedDown = true;
    ev.push({ type: 'untimed_down' });
  }
  if (!s.clockRunning) s.playClock = s.possession !== offBefore || s.phase !== 'scrimmage' ? RULES.PLAY_CLOCK_SHORT : s.playClock;

  let ended: boolean;
  if (startPhase === 'try') ended = true;
  else if (startPhase === 'kickoff' || startPhase === 'freekick') ended = ev.some((e) => e.points !== undefined) || (s.phase === 'scrimmage' && s.possession !== holder) || ev.some((e) => e.type === 'turnover');
  else ended = s.phase !== 'scrimmage' || s.possession !== offBefore;
  // a try does not add a possession of its own
  settle(s, ev, startPhase === 'try' ? offBefore : holder, ended);
  return result(true, false, c.gain);
}
