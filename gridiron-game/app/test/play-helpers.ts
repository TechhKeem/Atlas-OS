import { readFileSync } from 'node:fs';
import { autopilot, createLivePlay, DEF_PLAYS, OFF_PLAYS, pickDef, pickOff, type LivePlay, type LiveSetup } from '../src/play';
import { TICK } from '../src/play/body';
import { lineup } from '../src/sim/lineup';
import { parseRoster } from '../src/sim/roster';
import { makeRng } from '../src/sim/rng';
import { newGame, type GameState } from '../src/sim/rules';

export const teams = parseRoster(readFileSync(new URL('../../data/roster.csv', import.meta.url), 'utf8'));
export const lineups = teams.map((t) => lineup(t, { injuries: 'off' }));

export function scrimmage(ballOn = 25, down = 1, distance = 10): GameState {
  const s = newGame({ quarterMinutes: 15, playoff: false });
  return { ...s, phase: 'scrimmage', possession: 'home', ballOn, down, distance: Math.min(distance, 100 - ballOn) };
}
export function setup(seed: number, over: Partial<LiveSetup> = {}): LiveSetup {
  return { seed, state: scrimmage(), off: lineups[seed % 32]!, def: lineups[(seed + 7) % 32]!, offSide: 'home',
    offPlay: OFF_PLAYS[seed % OFF_PLAYS.length]!, defPlay: DEF_PLAYS[seed % (DEF_PLAYS.length - 1)]!, user: 'none', difficulty: 2, ...over };
}
/** An everyday down, both calls made by the CPU. */
export function called(seed: number, over: Partial<LiveSetup> = {}): LiveSetup {
  const rng = makeRng(seed * 7919 + 1);
  const down = rng.weighted([1, 2, 3], (_, i) => [45, 33, 22][i]!);
  const distance = down === 1 ? 10 : rng.int(1, 12);
  const state = scrimmage(rng.int(15, 78), down, distance);
  return setup(seed, { state, offPlay: pickOff(state, rng), flip: seed % 2 === 1, defPlay: pickDef(state, rng), off: lineups[rng.int(0, 31)]!, def: lineups[rng.int(0, 31)]!, ...over });
}
export function run(play: LivePlay, each?: () => void): LivePlay {
  for (let i = 0; i < 60 * 25 && play.view.phase !== 'dead'; i++) { play.step(TICK, autopilot(play)); each?.(); }
  return play;
}
export const playOut = (s: LiveSetup): LivePlay => run(createLivePlay(s));
