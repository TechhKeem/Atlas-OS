/** Play calls built from data/playbook-base.json, with our own plain names, and the CPU's choice between them. */
import base from '../../../data/playbook-base.json';
import type { Rng } from '../sim/rng';
import type { GameState } from '../sim/rules';
import type { DefPlay, OffPlay } from './types';

type XY = [number, number];
export const ROUTES = base.routes as unknown as Record<string, XY[]>;
export const LINE = base.line as unknown as Record<string, XY>;
export const OFF_FORMATIONS = base.offence_formations as unknown as Record<string, Record<string, XY>>;
export const COVERAGES = base.coverages as Record<string, { deep: number; under: string; rush: number }>;

const run = (id: string, name: string, formation: string, concept: string): OffPlay => ({ id, name, formation, kind: 'run', concept });
const pass = (id: string, name: string, formation: string, routes: Record<string, string>, reads: string[]): OffPlay =>
  ({ id, name, formation, kind: 'pass', routes, reads });

export const OFF_PLAYS: OffPlay[] = [
  run('inside', 'Pistol Inside Zone', 'Pistol', 'Inside Zone'),
  run('stretch', 'Ace Outside Zone', 'Singleback Ace', 'Outside Zone'),
  run('power', 'I Power', 'I-Form', 'Power'),
  run('counter', 'Ace Counter', 'Singleback Ace', 'Counter'),
  run('toss', 'I Toss Wide', 'I-Form', 'Toss'),
  run('draw', 'Spread Draw', 'Shotgun Spread 2x2', 'Draw'),
  run('option', 'Trips Read Option', 'Shotgun Trips', 'Read Option'),
  run('sneak', 'Goal Line Sneak', 'Goal Line', 'QB Sneak'),
  pass('slants', 'Spread Quick Slants', 'Shotgun Spread 2x2', { WR1: 'slant', WR3: 'flat', WR4: 'slant', WR2: 'hitch', RB: 'swing' }, ['WR4', 'WR1', 'WR3', 'WR2', 'RB']),
  pass('sticks', 'Spread Stick Curls', 'Shotgun Spread 2x2', { WR1: 'curl', WR3: 'out', WR4: 'out', WR2: 'curl', RB: 'flat' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('verts', 'Spread Four Deep', 'Shotgun Spread 2x2', { WR1: 'go', WR3: 'seam', WR4: 'seam', WR2: 'go', RB: 'flat' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('smash', 'Spread High Low', 'Shotgun Spread 2x2', { WR1: 'hitch', WR3: 'corner', WR4: 'corner', WR2: 'hitch', RB: 'swing' }, ['WR1', 'WR3', 'WR2', 'WR4', 'RB']),
  pass('mesh', 'Trips Crossers', 'Shotgun Trips', { WR1: 'cross', WR3: 'drag', WR4: 'in', WR2: 'post', RB: 'swing' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('flood', 'Trips Flood', 'Shotgun Trips', { WR1: 'post', WR3: 'flat', WR4: 'out', WR2: 'go', RB: 'block' }, ['WR4', 'WR3', 'WR2', 'WR1']),
  pass('empty', 'Empty Quick Out', 'Shotgun Empty', { RB: 'hitch', WR1: 'slant', TE1: 'seam', WR3: 'out', WR2: 'comeback' }, ['RB', 'WR3', 'WR1', 'TE1', 'WR2']),
  pass('deeppost', 'I Deep Post', 'I-Form', { WR1: 'post', WR2: 'comeback', TE1: 'cross', FB: 'flat', RB: 'block' }, ['TE1', 'WR2', 'WR1', 'FB']),
  pass('curlflat', 'Ace Curl Flat', 'Singleback Ace', { WR1: 'curl', WR2: 'curl', TE1: 'flat', TE2: 'flat', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'WR2']),
  pass('screen', 'Spread Back Screen', 'Shotgun Spread 2x2', { WR1: 'go', WR3: 'block', WR4: 'out', WR2: 'go', RB: 'screen' }, ['RB', 'WR4', 'WR1', 'WR2']),
];

const def = (id: string, name: string, formation: string, coverage: string, blitz: string[] = []): DefPlay => ({ id, name, formation, coverage, blitz });
export const DEF_PLAYS: DefPlay[] = [
  def('base3', 'Base Three Deep', '4-3', 'Cover 3'),
  def('base2', 'Base Two Deep', '4-3', 'Cover 2'),
  def('odd3', 'Odd Front Three Deep', '3-4', 'Cover 3', ['OLB1']),
  def('nick1', 'Nickel Man Free', 'Nickel', 'Cover 1', ['ILB2']),
  def('nick2', 'Nickel Two Man', 'Nickel', '2 Man'),
  def('nick2z', 'Nickel Two Deep', 'Nickel', 'Cover 2'),
  def('dime4', 'Dime Four Deep', 'Dime', 'Quarters'),
  def('heat', 'Nickel Double Heat', 'Nickel', 'Cover 0', ['ILB1', 'ILB2']),
  def('goal', 'Goal Line Wall', 'Goal Line D', 'Cover 0'),
];

const byId = <T extends { id: string }>(list: T[], id: string): T => list.find((p) => p.id === id)!;

export function pickOff(state: GameState, rng: Rng): OffPlay {
  const toGoal = 100 - state.ballOn;
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  return rng.weighted(OFF_PLAYS, (p) => {
    if (p.id === 'sneak') return short && state.distance <= 1 ? 4 : 0;
    if (p.formation === 'Goal Line') return 0;
    const deep = p.id === 'verts' || p.id === 'deeppost' || p.id === 'smash';
    if (toGoal <= 12 && deep) return 0.15;
    if (p.kind === 'run') return long ? (p.id === 'draw' ? 0.8 : 0.08) : short ? 2.2 : p.id === 'toss' || p.id === 'draw' || p.id === 'option' ? 0.7 : 1.2;
    if (long) return p.id === 'screen' ? 0.5 : deep || p.id === 'sticks' || p.id === 'mesh' ? 1.8 : 0.7;
    return short ? 0.35 : p.id === 'screen' ? 0.5 : 1;
  });
}

export function pickDef(state: GameState, rng: Rng): DefPlay {
  const toGoal = 100 - state.ballOn;
  if (toGoal <= 3 || (state.distance <= 1 && toGoal <= 10)) return byId(DEF_PLAYS, 'goal');
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  const w: Record<string, number> = long
    ? { base3: 0.5, base2: 0.5, odd3: 0.5, nick1: 1, nick2: 1.5, nick2z: 1.5, dime4: 1.5, heat: 0.6, goal: 0 }
    : short
      ? { base3: 2, base2: 1.5, odd3: 2, nick1: 1, nick2: 0.2, nick2z: 0.2, dime4: 0, heat: 0.6, goal: 0 }
      : { base3: 2, base2: 1.4, odd3: 1.4, nick1: 1.3, nick2: 0.8, nick2z: 1, dime4: 0.3, heat: 0.4, goal: 0 };
  return rng.weighted(DEF_PLAYS, (p) => w[p.id] ?? 0);
}
