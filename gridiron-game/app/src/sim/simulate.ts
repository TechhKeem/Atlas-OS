/** Plays a whole game with no graphics. */
import type { GameOptions, Side, Team } from './types';
import { acceptPenalty, callDefence, callOffence, tempo, timeoutWanted } from './ai';
import { lineup, type Lineup } from './lineup';
import { resolvePlay } from './playmodel';
import { makeRng } from './rng';
import { applyPlay, newGame, other, type GameState } from './rules';
import { GameLog } from './gamelog';
import type { PlayLogEntry, PlayerStats, TeamStats } from './stats';

export interface TeamResult { id: string; name: string; score: number; byQuarter: number[]; stats: TeamStats }
export interface GameResult {
  seed: number; winner: Side | 'tie'; overtime: boolean;
  home: TeamResult; away: TeamResult;
  players: PlayerStats[];
  log: PlayLogEntry[];
}

export function simulateGame(home: Team, away: Team, options: GameOptions): GameResult {
  const rng = makeRng(options.seed);
  const teams: Record<Side, Team> = { home, away };
  const lineups: Record<Side, Lineup> = { home: lineup(home, options), away: lineup(away, options) };
  const openingReceiver: Side = rng.chance(0.5) ? 'home' : 'away';
  let state: GameState = newGame({ quarterMinutes: options.quarterMinutes, playoff: options.playoff, openingReceiver, otReceiver: rng.chance(0.5) ? 'home' : 'away' });
  const log = new GameLog(teams);

  for (let guard = 0; state.phase !== 'over'; guard++) {
    if (guard > 2000) throw new Error(`seed ${options.seed}: the game did not finish`);
    const t = timeoutWanted(state);
    if (t) {
      const res = applyPlay(state, { type: 'timeout', team: t });
      log.add(state, res, null, {});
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
    log.add(before, res, outcome, detail);
    state = res.state;
  }

  const box = log.box();
  const result = (side: Side): TeamResult => ({
    id: teams[side].id, name: teams[side].name, score: state.score[side], byQuarter: state.byQuarter[side], stats: box.teams[side],
  });
  const { home: h, away: a } = state.score;
  return { seed: options.seed, winner: h > a ? 'home' : a > h ? 'away' : 'tie', overtime: state.quarter > 4, home: result('home'), away: result('away'), players: box.players, log: log.entries };
}
