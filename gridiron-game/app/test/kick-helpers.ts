import { createLiveKick, kickAutopilot } from '../src/play/kick';
import type { KickKind, KickSetup, LiveKick } from '../src/play/kick-types';
import { TICK } from '../src/play/body';
import { fieldGoalChance, resolvePlay } from '../src/sim/playmodel';
import { makeRng } from '../src/sim/rng';
import { applyPlay, newGame, type GameState, type PlayOutcome } from '../src/sim/rules';
import { lineups } from './play-helpers';

export function situation(kind: KickKind, ballOn: number): GameState {
  const s = newGame({ quarterMinutes: 15, playoff: false });
  const phase = kind === 'kickoff' || kind === 'onside' ? 'kickoff' : kind === 'extra_point' ? 'try' : 'scrimmage';
  return { ...s, phase, possession: 'home', ballOn, down: kind === 'punt' || kind === 'field_goal' ? 4 : 1,
    distance: Math.min(8, 100 - ballOn), score: { home: 0, away: kind === 'onside' ? 7 : 0 } };
}
export const spotFor = (kind: KickKind, seed: number): number => {
  const rng = makeRng(seed * 31 + 5);
  return kind === 'field_goal' ? rng.int(55, 98) : kind === 'punt' ? rng.int(15, 62) : kind === 'extra_point' ? 85 : 35;
};
export function kickSetup(seed: number, kind: KickKind, over: Partial<KickSetup> = {}): KickSetup {
  return { seed, kind, state: situation(kind, spotFor(kind, seed)), kicking: lineups[seed % 32]!, receiving: lineups[(seed * 5 + 7) % 32]!,
    kickingSide: 'home', user: 'none', difficulty: 2, ...over };
}
export function run(k: LiveKick, each?: () => void): LiveKick {
  for (let i = 0; i < 60 * 30 && k.view.phase !== 'dead'; i++) { k.step(TICK, kickAutopilot(k)); each?.(); }
  return k;
}

interface Tally { n: number; bands: Record<string, [number, number, number]>; res: Record<string, number>; gross: number; grossN: number; net: number; netN: number; ret: number; retN: number; td: number; lost: number }
const tally = (): Tally => ({ n: 0, bands: {}, res: {}, gross: 0, grossN: 0, net: 0, netN: 0, ret: 0, retN: 0, td: 0, lost: 0 });
function count(t: Tally, s: GameState, o: PlayOutcome, expect: number): void {
  t.n++;
  const k = o.kick;
  const result = k?.result ?? (o.good ? 'good' : 'missed');
  t.res[result] = (t.res[result] ?? 0) + 1;
  if (o.turnover) t.lost++;
  const after = applyPlay(s, o);
  if (o.type === 'field_goal') {
    const d = 117 - s.ballOn, key = d < 30 ? 'u30' : d < 40 ? '30s' : d < 50 ? '40s' : d < 60 ? '50s' : '60+';
    const b = (t.bands[key] ??= [0, 0, 0]);
    b[0]++; if (result === 'good') b[1]++; b[2] += expect;
  }
  if (o.type === 'punt' && result !== 'blocked') {
    t.gross += k!.distance!; t.grossN++;
    if (after.state.possession !== s.possession) { t.net += 100 - after.state.ballOn - s.ballOn; t.netN++; }
  }
  if (result === 'returned') {
    t.ret += k!.returnYards ?? 0; t.retN++;
    if (after.events.some((e) => e.type === 'touchdown')) t.td++;
  }
}
const round = (v: number): number => Math.round(v * 1000) / 1000;
function out(t: Tally) {
  return {
    bands: Object.fromEntries(Object.entries(t.bands).sort().map(([k, [n, g, e]]) => [k, { n, made: round(g / n), sim: round(e / n) }])),
    res: Object.fromEntries(Object.entries(t.res).map(([k, v]) => [k, round(v / t.n)])),
    gross: round(t.gross / (t.grossN || 1)), net: round(t.net / (t.netN || 1)), ret: round(t.ret / (t.retN || 1)),
    tdRate: round(t.td / t.n), lost: round(t.lost / t.n),
  };
}
export function measure(kind: KickKind, n: number) {
  const t = tally();
  let seconds = 0;
  for (let seed = 0; seed < n; seed++) {
    const s = kickSetup(seed, kind);
    const k = run(createLiveKick(s));
    seconds = Math.max(seconds, k.view.elapsed);
    count(t, s.state, k.result!.outcome, fieldGoalChance(s.kicking.K, 117 - s.state.ballOn));
  }
  return { ...out(t), longest: round(seconds) };
}
export function simulate(kind: KickKind, n: number) {
  const t = tally();
  for (let seed = 0; seed < n; seed++) {
    const s = kickSetup(seed, kind);
    const { outcome } = resolvePlay({ rng: makeRng(seed), state: s.state, off: s.kicking, def: s.receiving, offSide: 'home', call: { type: kind }, defence: { coverage: 'Cover 3', blitz: false } });
    delete outcome.penalties;
    count(t, s.state, outcome, fieldGoalChance(s.kicking.K, 117 - s.state.ballOn));
  }
  return out(t);
}
