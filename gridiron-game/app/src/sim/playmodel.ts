/** Turns two lineups, the situation and two calls into a play outcome. All chance comes from the seeded generator. */
import type { Player, Side } from './types';
import type { Lineup } from './lineup';
import type { Rng } from './rng';
import { RULES, trySpot, type GameState, type Penalty, type PlayOutcome } from './rules';
import { BASELINE, TUNE } from './tuning';

export type PassDepth = 'screen' | 'short' | 'medium' | 'deep';
export type OffCall =
  | { type: 'run'; concept: string }
  | { type: 'pass'; depth: PassDepth }
  | { type: 'punt' | 'field_goal' | 'kneel' | 'spike' | 'kickoff' | 'onside' | 'extra_point' | 'two_point' };
export interface DefCall { coverage: string; blitz: boolean }

/** Who did what; used for stats and text only. */
export interface Detail {
  concept?: string; depth?: PassDepth;
  passer?: Player; rusher?: Player; receiver?: Player; tackler?: Player; sacker?: Player;
  interceptor?: Player; recoverer?: Player; fumbler?: Player; kicker?: Player; returner?: Player;
  airYards?: number; distance?: number; returnYards?: number;
}
export interface PlayContext {
  rng: Rng; state: GameState; off: Lineup; def: Lineup; offSide: Side; call: OffCall; defence: DefCall;
}
export interface Resolved { outcome: PlayOutcome; detail: Detail }

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const avg = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

function matchups(x: PlayContext) {
  const { off, def } = x;
  const edge = x.offSide === 'home' ? TUNE.homeEdge : -TUNE.homeEdge;
  const line = [...def.DE.slice(0, 2), ...def.DT.slice(0, 2)];
  const protect = avg(off.OL.map((p) => p.r.pass_block)) - avg(line.map((p) => p.r.block_shed)) - BASELINE.protect + edge;
  const run = avg([...off.OL, off.TE[0]!].map((p) => p.r.run_block))
    - avg([...line.map((p) => p.r.block_shed), ...def.ILB.slice(0, 2).map((p) => p.r.tackle)]) - BASELINE.run + edge;
  const recv = avg(off.WR.slice(0, 3).map((p) => (p.r.route + p.r.catch + p.r.speed) / 3));
  const cov = avg([...def.CB.slice(0, 3), def.FS, def.SS].map((p) => (p.r.man_cov + p.r.zone_cov + p.r.speed) / 3));
  return { edge, protect, run, cover: recv - cov - BASELINE.cover + edge };
}

const tacklePool = (def: Lineup): Player[] =>
  [...def.DE.slice(0, 2), ...def.DT.slice(0, 2), ...def.OLB.slice(0, 2), ...def.ILB.slice(0, 2), ...def.CB.slice(0, 3), def.FS, def.SS];

function tacklerFor(x: PlayContext, gain: number): Player {
  const pool = tacklePool(x.def);
  const deep = new Set(['CB', 'FS', 'SS']);
  const front = new Set(['DE', 'DT']);
  return x.rng.weighted(pool, (p) => {
    const where = gain > 9 ? (deep.has(p.position) ? 3 : front.has(p.position) ? 0.2 : 1)
      : front.has(p.position) ? 1.3 : deep.has(p.position) ? 0.7 : 1.6;
    return where * (p.r.tackle + p.r.awareness);
  });
}

function fumble(x: PlayContext, carrier: Player, spot: number, rate: number, o: PlayOutcome, d: Detail): void {
  if (!x.rng.chance(rate * (1 + (75 - carrier.r.carry) / 100) * TUNE.fumbleLost)) return;
  const at = clamp(Math.round(spot), 1, 99);
  o.turnover = { type: 'fumble', at, returnYards: Math.max(0, Math.round(x.rng.normal(3, 8))) };
  d.fumbler = carrier;
  d.recoverer = tacklerFor(x, at - x.state.ballOn);
}

const liveEnd = (x: PlayContext, oobChance: number): 'out_of_bounds' | 'tackled' => (x.rng.chance(oobChance) ? 'out_of_bounds' : 'tackled');

/** The AI hurries to the sideline when it needs the clock stopped. */
function needsClock(x: PlayContext): boolean {
  const s = x.state;
  const diff = s.score[x.offSide] - s.score[x.offSide === 'home' ? 'away' : 'home'];
  return (s.quarter === 2 && s.clock < 120) || (s.quarter >= 4 && diff < 0 && s.clock < 240);
}

function runPlay(x: PlayContext, concept: string): Resolved {
  const { rng, off, state } = x;
  const m = matchups(x);
  const sneak = concept === 'QB Sneak';
  const carrier = sneak || concept === 'Read Option' && rng.chance(0.3) ? off.QB[0]!
    : rng.weighted(off.RB.slice(0, 3), (_, i) => [0.68, 0.23, 0.09][i]!);
  const skill = avg([carrier.r.break_tackle, carrier.r.agility, carrier.r.accel]) - 84;
  const adj = (m.run + skill * 0.5) * TUNE.runSlope + (x.defence.blitz ? -0.2 : 0);
  let yards: number;
  if (sneak) yards = Math.round(rng.normal(1.6 + adj * 0.3, 0.9));
  else {
    const stuff = clamp(TUNE.stuff - adj * 0.04, 0.05, 0.4);
    const big = clamp(TUNE.breakaway + (carrier.r.speed - 86) * 0.0012 + adj * 0.006, 0.006, 0.08);
    const u = rng.next();
    if (u < stuff) yards = -rng.int(0, 3);
    else if (u < stuff + big) yards = Math.round(10 - TUNE.breakawayMean * Math.log(1 - rng.next()));
    else yards = Math.max(0, Math.round(rng.normal(TUNE.runMean + adj, TUNE.runSd)));
  }
  yards = Math.max(yards, -state.ballOn);
  const o: PlayOutcome = { type: 'run', yards, end: liveEnd(x, needsClock(x) ? 0.25 : concept === 'Toss' || concept === 'Outside Zone' ? 0.14 : 0.06), duration: rng.int(4, 7) };
  const d: Detail = { concept, rusher: carrier };
  if (state.ballOn + yards < 100) {
    d.tackler = tacklerFor(x, yards);
    fumble(x, carrier, state.ballOn + yards, TUNE.fumbleRun, o, d);
  }
  return { outcome: o, detail: d };
}

const AIR: Record<PassDepth, [number, number]> = { screen: [-3, 1], short: [1, 9], medium: [9, 18], deep: [19, 42] };

function passPlay(x: PlayContext, depth: PassDepth): Resolved {
  const { rng, off, def, state } = x;
  const m = matchups(x);
  const qb = off.QB[0]!;
  const d: Detail = { depth, passer: qb };
  const blitz = x.defence.blitz;

  const depthSack = { screen: 0.2, short: 0.75, medium: 1.2, deep: 1.6 }[depth];
  const sackP = clamp(TUNE.sack * Math.exp(-(m.protect + (qb.r.agility - 72) * 0.25 + (qb.r.awareness - 75) * 0.2) * TUNE.sackSlope)
    * depthSack * (blitz ? 1.3 : 1), 0.004, 0.25);
  if (rng.chance(sackP)) {
    const yards = -Math.min(state.ballOn, clamp(Math.round(rng.normal(6.8, 2.6)), 1, 15));
    const rushers = blitz ? tacklePool(def).slice(0, 8) : tacklePool(def).slice(0, 6);
    d.sacker = rng.weighted(rushers, (p) => (p.position === 'DE' ? 3 : p.position === 'OLB' ? 1.8 : p.position === 'DT' ? 1.5 : 0.7) * Math.max(1, p.r.block_shed - 45));
    d.tackler = d.sacker;
    const o: PlayOutcome = { type: 'sack', yards, end: 'tackled', duration: rng.int(4, 7) };
    fumble(x, qb, state.ballOn + yards, TUNE.fumbleSack, o, d);
    return { outcome: o, detail: d };
  }
  if (depth !== 'screen' && rng.chance(TUNE.scramble * (qb.r.speed / 72) ** 3)) {
    const yards = Math.max(-state.ballOn, Math.round(rng.normal(6.5 + (qb.r.speed - 72) * 0.15, 4.5)));
    const o: PlayOutcome = { type: 'run', yards, end: liveEnd(x, 0.25), duration: rng.int(5, 8) };
    const sd: Detail = { concept: 'Scramble', rusher: qb };
    if (state.ballOn + yards < 100) { sd.tackler = tacklerFor(x, yards); fumble(x, qb, state.ballOn + yards, TUNE.fumbleRun, o, sd); }
    return { outcome: o, detail: sd };
  }

  // who gets it
  const targets = [...off.WR.slice(0, 4), off.TE[0]!, off.TE[1]!, off.RB[0]!];
  const share = [24, 20, 14, 7, 16, 5, 12];
  const receiver = rng.weighted(targets, (p, i) => {
    let w = share[i]! * Math.max(0.3, 1 + (avg([p.r.route, p.r.catch]) - 72) * 0.02);
    if (depth === 'deep') w *= p.position === 'WR' ? p.r.speed / 80 : p.position === 'RB' ? 0.1 : 0.45;
    if (depth === 'screen') w *= p.position === 'RB' ? 4 : p.position === 'WR' ? 1 : 0.3;
    return w;
  });
  d.receiver = receiver;

  // the field gets short near the goal line
  const toGoal = 100 - state.ballOn;
  let air = rng.int(AIR[depth][0], AIR[depth][1]);
  air = clamp(air, -state.ballOn + 1, toGoal + 2);
  d.airYards = air;

  const defender = rng.weighted([def.CB[0]!, def.CB[1]!, def.CB[2]!, def.FS, def.SS, def.ILB[0]!, def.OLB[0]!],
    (_, i) => (depth === 'deep' ? [3, 3, 2, 3, 2, 0.2, 0.2] : [3, 3, 2.5, 1, 1.5, 1.5, 1.2])[i]!);
  const acc = qb.r.throw_acc - BASELINE.qbAcc + (depth === 'deep' ? (qb.r.throw_power - 88) * 0.5 : 0);
  const recvEdge = (receiver.r.catch - 76) * 0.25 + (receiver.r.route - 74) * 0.25 + m.cover;
  const base = { screen: TUNE.compScreen, short: TUNE.compShort, medium: TUNE.compMedium, deep: TUNE.compDeep }[depth];
  const zone = x.defence.coverage === 'Cover 2' || x.defence.coverage === 'Cover 3' || x.defence.coverage === 'Quarters';
  const coverAdj = zone ? (depth === 'short' ? 0.02 : depth === 'deep' ? -0.03 : 0) : depth === 'short' ? -0.015 : depth === 'deep' ? 0.015 : 0;
  // red zone windows are tighter
  const tight = toGoal <= 20 ? -0.05 : 0;
  const comp = clamp(base + acc * TUNE.compAcc + recvEdge * TUNE.compCover + (blitz ? TUNE.compBlitz : 0) + coverAdj + tight + (state.down >= 3 ? TUNE.compThirdDown : -TUNE.compThirdDown * 0.3), 0.08, 0.93);
  const intBase = { screen: TUNE.intScreen, short: TUNE.intShort, medium: TUNE.intMedium, deep: TUNE.intDeep }[depth];
  const hawk = (defender.r.zone_cov + defender.r.man_cov) / 2 - 72;
  const intP = clamp(intBase * Math.exp((-acc - recvEdge * 0.7 + hawk * 0.3 - (qb.r.awareness - 75) * 0.4) * TUNE.intSlope), 0.002, 0.15);

  const u = rng.next();
  const duration = rng.int(4, 6) + (depth === 'deep' ? 2 : 0);
  if (u < intP) {
    d.interceptor = defender;
    const at = Math.round(state.ballOn + air);
    let ret = Math.max(0, Math.round(rng.normal(9, 11)));
    if (rng.chance(0.06)) ret += rng.int(20, 80);
    if (at >= 100 && ret < at - 100 + 15) ret = 0; // takes the touchback
    d.returnYards = ret;
    return { outcome: { type: 'pass', yards: 0, end: 'tackled', duration: duration + 3, turnover: { type: 'interception', at, returnYards: ret } }, detail: d };
  }
  if (u < intP + comp * (1 - intP)) {
    const yacBase = { screen: TUNE.yacScreen, short: TUNE.yacShort, medium: TUNE.yacMedium, deep: TUNE.yacDeep }[depth];
    let yac = -Math.log(1 - rng.next()) * yacBase * clamp(1 + (receiver.r.speed - 84) * 0.02 + m.cover * 0.01, 0.6, 1.5);
    if (rng.chance(TUNE.breakTackle * (receiver.r.speed / 85) ** 3)) yac += rng.int(12, 55);
    let yards = Math.max(-state.ballOn, Math.round(air + yac));
    if (air > toGoal) yards = toGoal; // caught in the end zone
    const o: PlayOutcome = { type: 'pass', yards, end: liveEnd(x, needsClock(x) ? 0.34 : 0.12), duration };
    if (state.ballOn + yards < 100) { d.tackler = tacklerFor(x, yards); fumble(x, receiver, state.ballOn + yards, TUNE.fumbleCatch, o, d); }
    return { outcome: o, detail: d };
  }
  return { outcome: { type: 'pass', yards: 0, end: 'incomplete', duration }, detail: d };
}

function returnYardage(x: PlayContext, returner: Player, mean: number, sd: number, breakaway: number): number {
  const fast = returner.r.speed - BASELINE.returnSpeed;
  let y = x.rng.normal(mean + fast * 0.2, sd);
  if (x.rng.chance(breakaway * (1 + fast * 0.05))) y += x.rng.int(20, 90);
  return Math.max(0, Math.round(y));
}

function kickoff(x: PlayContext, onside: boolean): Resolved {
  const { rng, off, def, state } = x;
  const d: Detail = { kicker: off.K, returner: def.KR };
  if (onside) {
    const got = rng.chance(TUNE.onsideRecover);
    d.distance = rng.int(10, 14);
    return { outcome: { type: 'onside', duration: rng.int(2, 4), kick: { result: got ? 'recovered' : 'lost', distance: d.distance } }, detail: d };
  }
  const power = off.K.r.kick_power - BASELINE.kickPower;
  const u = rng.next();
  const tb = clamp(TUNE.koTouchback + power * 0.008, 0.02, 0.5);
  if (u < tb) return { outcome: { type: 'kickoff', kick: { result: 'touchback' } }, detail: d };
  if (u < tb + TUNE.koRoll) return { outcome: { type: 'kickoff', kick: { result: 'rolled_touchback' } }, detail: d };
  if (u < tb + TUNE.koRoll + TUNE.koOut) return { outcome: { type: 'kickoff', kick: { result: 'out_of_bounds' } }, detail: d };
  const land = rng.int(1, 9);
  const distance = 100 - state.ballOn - land;
  const ret = returnYardage(x, def.KR, TUNE.koReturn, 5.5, 0.008);
  d.distance = distance; d.returnYards = ret;
  const o: PlayOutcome = { type: 'kickoff', duration: rng.int(5, 8), kick: { result: 'returned', distance, returnYards: ret } };
  if (land + ret < 100) {
    d.tackler = rng.weighted([...off.ILB, ...off.OLB, off.SS, off.CB[3]!], (p) => p.r.tackle);
    if (rng.chance(0.006)) { o.turnover = { type: 'fumble', at: land + ret, returnYards: 0 }; d.fumbler = def.KR; d.recoverer = d.tackler; }
  }
  return { outcome: o, detail: d };
}

function punt(x: PlayContext): Resolved {
  const { rng, off, def, state } = x;
  const d: Detail = { kicker: off.P, returner: def.KR };
  if (rng.chance(TUNE.puntBlock)) {
    const distance = -rng.int(6, 14);
    d.distance = 0;
    const out = state.ballOn + distance <= 0;
    return { outcome: { type: 'punt', duration: 6, kick: { result: 'blocked', distance, returnYards: out ? 0 : rng.int(0, 12), outOfEndZone: out && rng.chance(0.5) } }, detail: d };
  }
  let gross = Math.round(rng.normal(TUNE.puntGross + (off.P.r.kick_power - BASELINE.kickPower) * 0.25, 5.5));
  if (state.ballOn + gross > 90) { // pin them deep
    const aim = 100 - state.ballOn - rng.int(2, 18) + Math.round(rng.normal(0, (90 - off.P.r.kick_acc) * 0.3));
    gross = Math.min(gross, Math.max(15, aim));
  }
  const landing = state.ballOn + gross;
  d.distance = gross;
  if (landing >= 100) return { outcome: { type: 'punt', duration: 5, kick: { result: 'touchback', distance: gross } }, detail: d };
  const deep = landing > 85;
  const u = rng.next();
  const result = u < (deep ? 0.45 : 0.26) ? 'fair_catch' : u < (deep ? 0.75 : 0.34) ? 'downed' : u < (deep ? 0.86 : 0.47) ? 'out_of_bounds' : 'returned';
  const ret = result === 'returned' ? returnYardage(x, def.KR, TUNE.puntReturn, 5, 0.012) : 0;
  d.returnYards = ret;
  const o: PlayOutcome = { type: 'punt', duration: rng.int(5, 9), kick: { result, distance: gross, returnYards: ret } };
  if (result === 'returned' && 100 - landing + ret < 100) {
    d.tackler = rng.weighted([...off.ILB, ...off.OLB, off.SS, off.CB[3]!], (p) => p.r.tackle);
    if (rng.chance(0.012)) { o.turnover = { type: 'fumble', at: clamp(100 - landing + ret, 1, 99), returnYards: 0 }; d.fumbler = def.KR; d.recoverer = d.tackler; }
  }
  return { outcome: o, detail: d };
}

/** Chance this kicker makes a field goal of `yards`. */
export function fieldGoalChance(kicker: Player, yards: number): number {
  const points: [number, number][] = [[20, 0.99], [30, 0.95], [40, 0.88], [50, 0.74], [55, 0.63], [60, 0.45], [65, 0.2], [75, 0.01]];
  const eff = yards - (yards > 40 ? (kicker.r.kick_power - BASELINE.kickPower) * 0.35 : 0);
  let p = 0.01;
  if (eff <= 20) p = 0.99;
  else for (let i = 1; i < points.length; i++) {
    const [y1, p1] = points[i]!, [y0, p0] = points[i - 1]!;
    if (eff <= y1) { p = p0 + (p1 - p0) * ((eff - y0) / (y1 - y0)); break; }
  }
  return clamp(p + (kicker.r.kick_acc - BASELINE.kickAcc) * 0.006, 0.01, 0.995);
}

function fieldGoal(x: PlayContext): Resolved {
  const { rng, off, state } = x;
  const distance = 100 - state.ballOn + RULES.FG_EXTRA_YARDS;
  const d: Detail = { kicker: off.K, distance };
  if (rng.chance(TUNE.fgBlock)) {
    return { outcome: { type: 'field_goal', duration: 5, kick: { result: 'blocked', distance: -RULES.FG_HOLD_DEPTH, returnYards: rng.chance(0.4) ? Math.max(0, Math.round(rng.normal(10, 15))) : 0 } }, detail: d };
  }
  const good = rng.chance(fieldGoalChance(off.K, distance) + (x.offSide === 'home' ? 0.008 : -0.008));
  return { outcome: { type: 'field_goal', duration: rng.int(4, 5), kick: { result: good ? 'good' : 'missed' } }, detail: d };
}

/** Flags thrown on a snap. Dead-ball fouls replace the play. */
function addPenalties(x: PlayContext, r: Resolved): Resolved {
  const { rng, state } = x;
  const o = r.outcome;
  const away = x.offSide === 'away';
  const offK = away ? TUNE.awayPenalty : 1 / TUNE.awayPenalty;
  const defK = 1 / offK;
  const scrimmage = o.type === 'run' || o.type === 'pass' || o.type === 'sack' || o.type === 'punt' || o.type === 'field_goal';
  if (scrimmage || o.type === 'two_point' || o.type === 'extra_point') {
    const pre: [number, Penalty][] = [
      [TUNE.falseStart * offK, { on: 'offense', code: 'false_start', yards: 5, preSnap: true }],
      [TUNE.delayOfGame, { on: 'offense', code: 'delay_of_game', yards: 5, preSnap: true }],
      [TUNE.offside * defK, { on: 'defense', code: 'offside', yards: 5, preSnap: true }],
    ];
    let u = rng.next();
    for (const [p, pen] of pre) {
      if (u < p) return { outcome: { type: 'presnap_penalty', penalties: [pen], ...(o.type === 'two_point' || o.type === 'extra_point' ? { attempt: o.type } : {}) }, detail: {} };
      u -= p;
    }
  }
  if (o.type === 'punt' || o.type === 'kickoff') {
    if (o.kick?.result === 'returned' && !o.turnover && rng.chance(TUNE.returnBlock)) {
      o.penalties = [{ on: 'defense', code: 'illegal_block', yards: 10, enforce: 'return', accept: true }];
    }
    return r;
  }
  if (o.type !== 'run' && o.type !== 'pass' && o.type !== 'sack') return r;

  const list: Penalty[] = [];
  const passing = r.detail.passer !== undefined;
  const off: [number, Penalty][] = [
    [TUNE.holdingOff * offK, { on: 'offense', code: 'holding', yards: 10 }],
    [TUNE.formation * offK, { on: 'offense', code: 'illegal_formation', yards: 5 }],
    [passing && o.type === 'pass' ? TUNE.offPI * offK : 0, { on: 'offense', code: 'offensive_pass_interference', yards: 10 }],
    [o.type === 'sack' ? TUNE.grounding * 10 : 0, { on: 'offense', code: 'intentional_grounding', yards: 10, lossOfDown: true, enforce: 'spot', spot: state.ballOn + (o.yards ?? 0) }],
  ];
  let u = rng.next();
  for (const [p, pen] of off) { if (u < p) { list.push(pen); break; } u -= p; }

  const complete = o.end !== 'incomplete' && !o.turnover;
  const def: [number, Penalty][] = [
    [TUNE.holdingDef * defK, { on: 'defense', code: 'defensive_holding', yards: 5, autoFirst: true }],
    [passing ? TUNE.contact * defK : 0, { on: 'defense', code: 'illegal_contact', yards: 5, autoFirst: true }],
    [o.type === 'pass' && o.end === 'incomplete' ? TUNE.defPI * defK * 2.6 : 0,
      { on: 'defense', code: 'pass_interference', yards: 0, autoFirst: true, enforce: 'spot', spot: Math.min(99, state.ballOn + Math.max(1, r.detail.airYards ?? 8)) }],
    [passing && o.type === 'pass' ? TUNE.roughing * defK : 0, { on: 'defense', code: 'roughing_the_passer', yards: 15, autoFirst: true, enforce: complete ? 'end' : 'previous' }],
    [TUNE.facemask * defK, { on: 'defense', code: 'face_mask', yards: 15, autoFirst: true, enforce: complete ? 'end' : 'previous' }],
    [TUNE.roughness * defK, { on: 'defense', code: 'unnecessary_roughness', yards: 15, autoFirst: true, enforce: complete ? 'end' : 'previous' }],
  ];
  u = rng.next();
  for (const [p, pen] of def) { if (u < p) { list.push(pen); break; } u -= p; }
  // holding by a team backed up on its own goal line can happen in the end zone
  if (list[0]?.code === 'holding' && state.ballOn <= 3 && rng.chance(0.3)) Object.assign(list[0], { spot: 0 });
  if (list.length) o.penalties = list;
  return r;
}

export function resolvePlay(x: PlayContext): Resolved {
  const { call, rng, off, state } = x;
  switch (call.type) {
    case 'run': return addPenalties(x, runPlay(x, call.concept));
    case 'pass': return addPenalties(x, passPlay(x, call.depth));
    case 'punt': return addPenalties(x, punt(x));
    case 'field_goal': return addPenalties(x, fieldGoal(x));
    case 'kickoff': return addPenalties(x, kickoff(x, false));
    case 'onside': return kickoff(x, true);
    case 'kneel': return { outcome: { type: 'kneel', yards: -Math.min(1, state.ballOn - 1), end: 'tackled', duration: 2 }, detail: { rusher: off.QB[0]! } };
    case 'spike': return { outcome: { type: 'spike', end: 'incomplete', duration: 1 }, detail: { passer: off.QB[0]! } };
    case 'extra_point':
      return addPenalties(x, { outcome: { type: 'extra_point', good: rng.chance(TUNE.xp + (off.K.r.kick_acc - BASELINE.kickAcc) * 0.003 + state.tryOffset * 0.002) }, detail: { kicker: off.K } });
    case 'two_point': {
      const m = matchups(x);
      const good = rng.chance(clamp(TUNE.twoPoint + (m.run + m.cover) * 0.006 + (trySpot('two_point', state.tryOffset) - RULES.TWO_POINT_SPOT) * (state.tryOffset > 0 ? 0.08 : 0.02), 0.15, 0.8));
      return addPenalties(x, { outcome: { type: 'two_point', good, defenseScores: !good && rng.chance(0.01) }, detail: {} });
    }
  }
}
