/** Plays a whole game with no graphics. */
import type { GameOptions, Player, Side, Team } from './types';
import { acceptPenalty, callDefence, callOffence, tempo, timeoutWanted } from './ai';
import { lineup, type Lineup } from './lineup';
import { resolvePlay, type Detail } from './playmodel';
import { makeRng } from './rng';
import { applyPlay, newGame, other, type ApplyResult, type GameState, type PlayOutcome } from './rules';
import { boxScore, type PlayLogEntry, type PlayerStats, type TeamStats } from './stats';
import { describePlay } from './text';

export interface TeamResult { id: string; name: string; score: number; byQuarter: number[]; stats: TeamStats }
export interface GameResult {
  seed: number; winner: Side | 'tie'; overtime: boolean;
  home: TeamResult; away: TeamResult;
  players: PlayerStats[];
  log: PlayLogEntry[];
}

const SNAPS = new Set(['run', 'pass', 'sack', 'kneel', 'spike']);

export function simulateGame(home: Team, away: Team, options: GameOptions): GameResult {
  const rng = makeRng(options.seed);
  const teams: Record<Side, Team> = { home, away };
  const lineups: Record<Side, Lineup> = { home: lineup(home, options), away: lineup(away, options) };
  const names = new Map<string, { name: string; team: Side }>();
  const key = (p: Player | undefined, side: Side): string | undefined => {
    if (!p) return undefined;
    const id = side === 'away' && home.id === away.id ? `${p.id}@away` : p.id;
    if (!names.has(id)) names.set(id, { name: `${p.first} ${p.last}`.trim(), team: side });
    return id;
  };

  const openingReceiver: Side = rng.chance(0.5) ? 'home' : 'away';
  let state: GameState = newGame({ quarterMinutes: options.quarterMinutes, playoff: options.playoff, openingReceiver, otReceiver: rng.chance(0.5) ? 'home' : 'away' });
  const log: PlayLogEntry[] = [];

  const record = (before: GameState, res: ApplyResult, o: PlayOutcome | null, d: Detail): void => {
    const side = before.possession, def = other(side);
    const after = res.state;
    const live = res.played && !res.nullified && o !== null;
    const type: PlayLogEntry['type'] = o && (live || res.nullified) ? o.type : 'info';
    const entry: PlayLogEntry = {
      quarter: before.quarter, clock: before.clock, side, down: before.down, distance: before.distance, ballOn: before.ballOn,
      type, text: '', yards: live ? res.gain : 0,
      points: { home: after.score.home - before.score.home, away: after.score.away - before.score.away },
      seconds: after.quarter === before.quarter ? before.clock - after.clock : before.clock,
      nullified: res.nullified,
      scrimmage: live && SNAPS.has(o.type),
      events: res.events,
    };
    if (live) {
      const kicking = o.type === 'kickoff' || o.type === 'punt' || o.type === 'onside';
      entry.passer = key(d.passer, side); entry.rusher = key(d.rusher, side); entry.receiver = key(d.receiver, side);
      entry.kicker = key(d.kicker, side);
      // on kicks the kicking team covers, so tacklers come from `side`
      entry.tackler = key(d.tackler, kicking ? side : def);
      entry.sacker = key(d.sacker, def);
      entry.interceptor = key(d.interceptor, def);
      entry.recoverer = key(d.recoverer, kicking ? side : def);
      entry.complete = o.type === 'pass' && o.end !== 'incomplete' && o.turnover?.type !== 'interception';
      entry.kickDistance = o.type === 'punt' || o.type === 'field_goal' ? d.distance ?? 0 : d.distance;
      entry.kickGood = o.kick?.result === 'good';
    }
    entry.text = describePlay(entry, o, d, teams[side].name, teams[def].name);
    log.push(entry);
  };

  for (let guard = 0; state.phase !== 'over'; guard++) {
    if (guard > 2000) throw new Error(`seed ${options.seed}: the game did not finish`);
    const t = timeoutWanted(state);
    if (t) {
      const res = applyPlay(state, { type: 'timeout', team: t });
      record(state, res, null, {});
      state = res.state;
    }
    const side = state.possession;
    const call = callOffence(state, lineups[side], rng);
    const { outcome, detail } = resolvePlay({
      rng, state, off: lineups[side], def: lineups[other(side)], offSide: side, call, defence: callDefence(state, rng),
    });
    if (state.clockRunning) outcome.runoff = tempo(state, rng);
    const before = state;
    let res = applyPlay(before, outcome);
    if (res.state.phase === 'decision') {
      const decided = applyPlay(res.state, { type: 'penalty_decision', accept: acceptPenalty(res.state) });
      res = { ...decided, events: [...res.events, ...decided.events] };
    }
    record(before, res, outcome, detail);
    state = res.state;
  }

  const box = boxScore(log, names);
  const result = (side: Side): TeamResult => ({
    id: teams[side].id, name: teams[side].name, score: state.score[side], byQuarter: state.byQuarter[side], stats: box.teams[side],
  });
  const { home: h, away: a } = state.score;
  return { seed: options.seed, winner: h > a ? 'home' : a > h ? 'away' : 'tie', overtime: state.quarter > 4, home: result('home'), away: result('away'), players: box.players, log };
}
