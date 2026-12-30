/** The computer's play caller: plays, fourth downs, the clock, tries, timeouts and penalty choices. */
import type { Side } from './types';
import type { Lineup } from './lineup';
import type { Rng } from './rng';
import { applyPlay, other, RULES, type GameState } from './rules';
import { fieldGoalChance, type DefCall, type OffCall, type PassDepth } from './playmodel';
import { TUNE } from './tuning';

const diffFor = (s: GameState, side: Side): number => s.score[side] - s.score[other(side)];
const late = (s: GameState, seconds: number): boolean => s.quarter >= 4 && s.clock <= seconds;

/** True if kneeling on every remaining down runs out the game. */
function canKneelOut(s: GameState): boolean {
  if (s.quarter !== 4 || diffFor(s, s.possession) <= 0) return false;
  const kneels = 4 - s.down; // keeps fourth down spare
  if (kneels <= 0) return false;
  const stops = s.timeouts[other(s.possession)] + (!s.warningDone && s.clock > RULES.TWO_MINUTE ? 1 : 0);
  const burn = kneels * 2 + Math.max(0, kneels - stops) * 39;
  return s.clock <= burn + (s.clockRunning ? 39 : 0);
}

function twoPointWanted(s: GameState): boolean {
  const d = diffFor(s, s.possession); // after the touchdown, before the try
  if (s.quarter > 4) return d === -2;
  if (s.quarter < 3 || (s.quarter === 3 && s.clock > 300)) return false;
  return [-2, -5, -10, 1, 5, -13, -16].includes(d) && (s.quarter === 4 || d === -2 || d === -5);
}

export function callOffence(s: GameState, off: Lineup, rng: Rng): OffCall {
  const me = s.possession;
  const d = diffFor(s, me);
  if (s.phase === 'try') return { type: twoPointWanted(s) ? 'two_point' : 'extra_point' };
  if (s.phase === 'kickoff' || s.phase === 'freekick') {
    const desperate = s.quarter === 4 && d < 0 && (s.clock < 150 || (d < -8 && s.clock < 300)) && s.timeouts[me] < 3;
    return { type: desperate || (s.quarter === 4 && d < 0 && s.clock < 100) ? 'onside' : 'kickoff' };
  }

  const kickDistance = 100 - s.ballOn + RULES.FG_EXTRA_YARDS;
  const inRange = fieldGoalChance(off.K, kickDistance) >= 0.45;
  const halfEnding = s.quarter === 2 || (s.quarter >= 4 && d <= 0 && d >= -3);
  if (canKneelOut(s)) return { type: 'kneel' };
  if (s.quarter === 2 && s.clock <= 40 && s.ballOn < 35 && d >= -3) return { type: 'kneel' };
  if (halfEnding && inRange && (s.clock <= 6 || (s.clock <= 20 && s.timeouts[me] === 0 && !s.clockRunning))) return { type: 'field_goal' };
  const hurry = (s.quarter === 2 && s.clock < 40) || (d <= 0 && late(s, 40));
  if (hurry && s.clockRunning && s.timeouts[me] === 0 && s.down < 3) return { type: 'spike' };

  if (s.down === 4) {
    const mustScore = s.quarter >= 4 && d < 0 && (s.clock < 120 || (d < -8 && s.clock < 420));
    const fgHelps = inRange && d >= -3;
    if (s.quarter >= 4 && d <= 0 && d >= -3 && inRange && late(s, 300)) return { type: 'field_goal' };
    const go = (mustScore && !fgHelps)
      || (s.quarter > 4 && d < -3)
      || (s.distance <= 1 && s.ballOn >= 40 && rng.chance(0.75))
      || (s.distance <= 2 && s.ballOn >= 50 && s.ballOn < 97 && rng.chance(0.55))
      || (s.distance <= 4 && s.ballOn >= 56 && s.ballOn <= 68 && rng.chance(0.55))
      || (s.distance <= 2 && s.ballOn >= 97 && rng.chance(0.45));
    if (!go) {
      if (inRange && kickDistance <= 57) return { type: 'field_goal' };
      if (s.ballOn < 63) return { type: 'punt' };
      if (inRange && s.distance > 3) return { type: 'field_goal' };
    }
  }

  let pass = s.down === 1 ? 0.53 : s.down === 2 ? (s.distance >= 8 ? 0.65 : s.distance <= 3 ? 0.43 : 0.56)
    : s.distance >= 6 ? 0.91 : s.distance >= 3 ? 0.76 : 0.38;
  if ((d < 0 && late(s, 480)) || (s.quarter === 2 && s.clock < 120)) pass += 0.22;
  if (d > 7 && late(s, 600)) pass -= 0.25;
  if (d > 0 && late(s, 240)) pass -= 0.2;
  if (100 - s.ballOn <= 4) pass -= 0.1;

  if (rng.chance(pass)) {
    const long = s.distance >= 9 && s.down >= 3;
    const depths: PassDepth[] = ['screen', 'short', 'medium', 'deep'];
    const weights = long ? [0.08, 0.3, 0.45, 0.17] : s.distance <= 3 ? [0.1, 0.62, 0.17, 0.11] : [0.11, 0.49, 0.26, 0.14];
    return { type: 'pass', depth: rng.weighted(depths, (_, i) => weights[i]!) };
  }
  if (s.distance <= 1 && rng.chance(0.35)) return { type: 'run', concept: 'QB Sneak' };
  return { type: 'run', concept: rng.weighted(['Inside Zone', 'Outside Zone', 'Power', 'Counter', 'Draw', 'Toss', 'Read Option'], (_, i) => [30, 24, 16, 10, 7, 8, 5][i]!) };
}

export function callDefence(s: GameState, rng: Rng): DefCall {
  const blitz = rng.chance(s.down >= 3 && s.distance >= 5 ? 0.36 : 0.24);
  const coverage = blitz ? rng.weighted(['Cover 0', 'Cover 1', 'Cover 3'], (_, i) => [1, 5, 2][i]!)
    : rng.weighted(['Cover 1', 'Cover 2', 'Cover 3', 'Quarters', '2 Man'], (_, i) => [18, 18, 34, 18, 10][i]!);
  return { coverage, blitz };
}

/** Seconds the offence takes before snapping, if the clock is running. */
export function tempo(s: GameState, rng: Rng): number {
  const d = diffFor(s, s.possession);
  if ((s.quarter === 2 && s.clock < 120) || (d < 0 && late(s, 300)) || (s.quarter > 4 && (d < 0 || s.clock < 300)) || (d === 0 && late(s, 100))) return TUNE.runoffHurry + rng.int(-4, 4);
  if (d > 0 && late(s, 360)) return TUNE.runoffMilk;
  return Math.round(rng.normal(TUNE.runoff, 2.5));
}

/** Which team, if either, stops the clock before the next play. */
export function timeoutWanted(s: GameState): Side | null {
  if (s.phase !== 'scrimmage' || !s.clockRunning) return null;
  const off = s.possession, def = other(off);
  if (s.timeouts[def] > 0 && s.quarter === 4 && diffFor(s, def) < 0 && diffFor(s, def) >= -16 && s.clock < 150) return def;
  if (s.timeouts[off] > 0 && s.clock < 75 && (s.quarter === 2 && s.ballOn > 40 || s.quarter === 4 && diffFor(s, off) <= 0)) return off;
  return null;
}

/** How good a position is for `side`, in rough points. */
function value(s: GameState, side: Side): number {
  if (s.phase === 'over') return diffFor(s, side) * 100;
  let v = diffFor(s, side);
  const has = s.possession === side ? 1 : -1;
  if (s.phase === 'scrimmage') v += has * (-1 + s.ballOn * 0.065 - (s.down - 1) * 0.6 - s.distance * 0.08);
  else if (s.phase === 'try') v += has * 1;
  else if (s.phase === 'kickoff') v -= has * 0.8;
  else v -= has * 2;
  return v;
}

export function acceptPenalty(s: GameState): boolean {
  const flag = s.pending!.outcome.penalties![0]!;
  const chooser: Side = flag.on === 'offense' ? other(s.possession) : s.possession;
  const yes = applyPlay(s, { type: 'penalty_decision', accept: true }).state;
  const no = applyPlay(s, { type: 'penalty_decision', accept: false }).state;
  return value(yes, chooser) >= value(no, chooser);
}
