/** Public face of the simulation. */
export * from './types';
export * from './rules';
export { parseRoster } from './roster';
export { lineup, type Lineup } from './lineup';
export { resolvePlay, fieldGoalChance, type OffCall, type DefCall, type Detail, type PlayContext } from './playmodel';
export { callOffence, callDefence, timeoutWanted, acceptPenalty, tempo } from './ai';
export { simulateGame, type GameResult, type TeamResult } from './simulate';
export { boxScore, type PlayLogEntry, type TeamStats, type PlayerStats } from './stats';
export { makeRng, type Rng } from './rng';
export { GameLog } from './gamelog';
