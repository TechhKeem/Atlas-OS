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
  run('iinside', 'I Lead Dive', 'I-Form', 'Inside Zone'),
  run('istretch', 'I Tight Zone', 'I-Form', 'Inside Zone'),
  run('icounter', 'I Misdirection', 'I-Form', 'Counter'),
  run('acein', 'Ace Inside Zone', 'Singleback Ace', 'Inside Zone'),
  run('acepower', 'Ace Power', 'Singleback Ace', 'Power'),
  run('pistolwide', 'Pistol Stretch', 'Pistol', 'Outside Zone'),
  run('pistolpow', 'Pistol Power', 'Pistol', 'Power'),
  run('gunin', 'Spread Inside Zone', 'Shotgun Spread 2x2', 'Inside Zone'),
  run('tightin', 'Tight Draw', 'Shotgun Tight', 'Draw'),
  run('tightctr', 'Tight Counter', 'Shotgun Tight', 'Counter'),
  run('tripsin', 'Ace Trips Zone', 'Singleback Trips', 'Inside Zone'),
  run('tripspow', 'Ace Trips Counter', 'Singleback Trips', 'Counter'),
  run('bunchdraw', 'Bunch Draw', 'Shotgun Bunch', 'Draw'),
  run('spreadopt', 'Spread Read Option', 'Shotgun Spread 2x2', 'Read Option'),

  run('tightpow', 'Tight Power', 'Shotgun Tight', 'Power'),
  run('bunchin', 'Bunch Inside Zone', 'Shotgun Bunch', 'Inside Zone'),

  // quick and middle throws
  pass('slants', 'Spread Quick Slants', 'Shotgun Spread 2x2', { WR1: 'slant', WR3: 'flat', WR4: 'slant', WR2: 'hitch', RB: 'swing' }, ['WR4', 'WR1', 'WR3', 'WR2', 'RB']),
  pass('sticks', 'Spread Stick Curls', 'Shotgun Spread 2x2', { WR1: 'curl', WR3: 'out', WR4: 'out', WR2: 'curl', RB: 'flat' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('hitches', 'Spread Hitches', 'Shotgun Spread 2x2', { WR1: 'hitch', WR3: 'hitch', WR4: 'flat', WR2: 'hitch', RB: 'swing' }, ['WR3', 'WR4', 'WR1', 'WR2', 'RB']),
  pass('spreadin', 'Spread Double In', 'Shotgun Spread 2x2', { WR1: 'in', WR3: 'flat', WR4: 'flat', WR2: 'in', RB: 'hitch' }, ['WR1', 'WR2', 'WR3', 'WR4', 'RB']),
  pass('slantout', 'Spread Slant and Out', 'Shotgun Spread 2x2', { WR1: 'slant', WR3: 'out', WR4: 'slant', WR2: 'out', RB: 'flat' }, ['WR3', 'WR4', 'WR1', 'WR2', 'RB']),
  pass('mesh', 'Trips Crossers', 'Shotgun Trips', { WR1: 'hitch', WR3: 'drag', WR4: 'in', WR2: 'curl', RB: 'swing' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('tripsstick', 'Trips Sticks', 'Shotgun Trips', { WR1: 'slant', WR3: 'hitch', WR4: 'out', WR2: 'curl', RB: 'flat' }, ['WR3', 'WR4', 'WR1', 'WR2', 'RB']),
  pass('tripsslant', 'Trips Quick Slants', 'Shotgun Trips', { WR1: 'hitch', WR3: 'slant', WR4: 'slant', WR2: 'flat', RB: 'swing' }, ['WR3', 'WR4', 'WR2', 'WR1', 'RB']),
  pass('tripsdrag', 'Trips Shallow Pair', 'Shotgun Trips', { WR1: 'drag', WR3: 'drag', WR4: 'curl', WR2: 'out', RB: 'flat' }, ['WR1', 'WR4', 'WR3', 'WR2', 'RB']),
  pass('empty', 'Empty Quick Out', 'Shotgun Empty', { RB: 'hitch', WR1: 'slant', TE1: 'seam', WR3: 'out', WR2: 'comeback' }, ['RB', 'WR3', 'WR1', 'TE1', 'WR2']),
  pass('emptyslant', 'Empty Slants', 'Shotgun Empty', { RB: 'slant', WR1: 'slant', TE1: 'flat', WR3: 'hitch', WR2: 'hitch' }, ['WR3', 'RB', 'TE1', 'WR1', 'WR2']),
  pass('emptycurl', 'Empty Curl Flat', 'Shotgun Empty', { RB: 'curl', WR1: 'curl', TE1: 'flat', WR3: 'curl', WR2: 'curl' }, ['TE1', 'WR3', 'RB', 'WR1', 'WR2']),
  pass('curlflat', 'Ace Curl Flat', 'Singleback Ace', { WR1: 'curl', WR2: 'curl', TE1: 'flat', TE2: 'flat', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'WR2']),
  pass('aceout', 'Ace Outside Breaks', 'Singleback Ace', { WR1: 'out', WR2: 'out', TE1: 'hitch', TE2: 'hitch', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'WR2']),
  pass('aceslant', 'Ace Slant Flat', 'Singleback Ace', { WR1: 'slant', WR2: 'slant', TE1: 'flat', TE2: 'flat', RB: 'block' }, ['WR1', 'WR2', 'TE1', 'TE2']),
  pass('icross', 'I Shallow Cross', 'I-Form', { WR1: 'drag', WR2: 'in', TE1: 'hitch', FB: 'flat', RB: 'block' }, ['WR1', 'TE1', 'WR2', 'FB']),
  pass('ihitch', 'I Quick Hitches', 'I-Form', { WR1: 'hitch', WR2: 'hitch', TE1: 'out', FB: 'flat', RB: 'block' }, ['TE1', 'WR1', 'WR2', 'FB']),
  pass('bunchquick', 'Bunch Quick Game', 'Shotgun Bunch', { WR1: 'slant', WR3: 'flat', WR4: 'hitch', WR2: 'curl', RB: 'swing' }, ['WR3', 'WR4', 'WR2', 'WR1', 'RB']),
  pass('bunchcross', 'Bunch Crossers', 'Shotgun Bunch', { WR1: 'in', WR3: 'drag', WR4: 'corner', WR2: 'flat', RB: 'block' }, ['WR2', 'WR3', 'WR1', 'WR4']),
  pass('tightcurl', 'Tight Curl Slant', 'Shotgun Tight', { WR1: 'curl', WR3: 'slant', TE1: 'hitch', WR2: 'curl', RB: 'flat' }, ['TE1', 'WR1', 'WR3', 'WR2', 'RB']),
  pass('tightout', 'Tight Outs', 'Shotgun Tight', { WR1: 'comeback', WR3: 'out', TE1: 'drag', WR2: 'out', RB: 'flat' }, ['WR3', 'TE1', 'WR2', 'WR1', 'RB']),
  pass('atstick', 'Ace Trips Stick', 'Singleback Trips', { WR1: 'slant', WR3: 'hitch', WR2: 'out', TE1: 'flat', RB: 'block' }, ['WR3', 'TE1', 'WR1', 'WR2']),

  // deep throws
  pass('verts', 'Spread Go and Seam', 'Shotgun Spread 2x2', { WR1: 'go', WR3: 'seam', WR4: 'out', WR2: 'comeback', RB: 'hitch' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('smash', 'Spread High Low', 'Shotgun Spread 2x2', { WR1: 'hitch', WR3: 'curl', WR4: 'flat', WR2: 'hitch', RB: 'swing' }, ['WR1', 'WR3', 'WR2', 'WR4', 'RB']),
  pass('spreadpost', 'Spread Twin Posts', 'Shotgun Spread 2x2', { WR1: 'post', WR3: 'out', WR4: 'out', WR2: 'post', RB: 'flat' }, ['WR3', 'WR4', 'WR1', 'WR2', 'RB']),
  pass('flood', 'Trips Flood', 'Shotgun Trips', { WR1: 'post', WR3: 'flat', WR4: 'out', WR2: 'go', RB: 'block' }, ['WR4', 'WR3', 'WR2', 'WR1']),
  pass('tripsdeep', 'Trips Shallow and Seam', 'Shotgun Trips', { WR1: 'comeback', WR3: 'drag', WR4: 'seam', WR2: 'corner', RB: 'flat' }, ['WR3', 'WR1', 'WR4', 'WR2', 'RB']),
  pass('emptydeep', 'Empty Seams', 'Shotgun Empty', { RB: 'go', WR1: 'hitch', TE1: 'seam', WR3: 'out', WR2: 'post' }, ['WR3', 'TE1', 'WR1', 'RB', 'WR2']),
  pass('deeppost', 'I Deep Post', 'I-Form', { WR1: 'post', WR2: 'comeback', TE1: 'cross', FB: 'flat', RB: 'block' }, ['TE1', 'WR2', 'WR1', 'FB']),
  pass('ishot', 'I Deep Corner', 'I-Form', { WR1: 'go', WR2: 'post', TE1: 'corner', FB: 'flat', RB: 'block' }, ['TE1', 'FB', 'WR1', 'WR2']),
  pass('aceshot', 'Ace Max Protect Deep', 'Singleback Ace', { WR1: 'post', WR2: 'corner', TE1: 'drag', TE2: 'block', RB: 'block' }, ['TE1', 'WR1', 'WR2']),
  pass('bunchdeep', 'Bunch Corner Shot', 'Shotgun Bunch', { WR1: 'post', WR3: 'corner', WR4: 'flat', WR2: 'go', RB: 'block' }, ['WR4', 'WR3', 'WR1', 'WR2']),
  pass('atshot', 'Ace Trips Posts', 'Singleback Trips', { WR1: 'go', WR3: 'seam', WR2: 'post', TE1: 'drag', RB: 'block' }, ['TE1', 'WR3', 'WR1', 'WR2']),
  pass('wheel', 'Tight Back Wheel', 'Shotgun Tight', { WR1: 'post', WR3: 'in', TE1: 'flat', WR2: 'comeback', RB: 'wheel' }, ['TE1', 'WR3', 'RB', 'WR1', 'WR2']),

  // screens
  pass('screen', 'Spread Back Screen', 'Shotgun Spread 2x2', { WR1: 'go', WR3: 'block', WR4: 'out', WR2: 'go', RB: 'screen' }, ['RB', 'WR4', 'WR1', 'WR2']),
  pass('tripsscreen', 'Trips Back Screen', 'Shotgun Trips', { WR1: 'post', WR3: 'block', WR4: 'block', WR2: 'in', RB: 'screen' }, ['RB', 'WR1', 'WR2']),
];

const def = (id: string, name: string, formation: string, coverage: string, blitz: string[] = [], look?: DefPlay['look']): DefPlay =>
  ({ id, name, formation, coverage, blitz, ...(look ? { look } : {}) });
/** `goal` stays last. */
export const DEF_PLAYS: DefPlay[] = [
  def('base3', 'Base Three Deep', '4-3', 'Cover 3'),
  def('base2', 'Base Two Deep', '4-3', 'Cover 2'),
  def('odd3', 'Odd Front Three Deep', '3-4', 'Cover 3', ['OLB1']),
  def('nick1', 'Nickel Man Free', 'Nickel', 'Cover 1', ['ILB2']),
  def('nick2', 'Nickel Two Man', 'Nickel', '2 Man'),
  def('nick2z', 'Nickel Two Deep', 'Nickel', 'Cover 2'),
  def('dime4', 'Dime Four Deep', 'Dime', 'Quarters'),
  def('heat', 'Nickel Double Heat', 'Nickel', 'Cover 0', ['ILB1', 'ILB2']),
  def('base3w', 'Base Weak Pressure', '4-3', 'Cover 3', ['OLB2']),
  def('base3p', 'Base Three Deep Tight', '4-3', 'Cover 3', [], 'press'),
  def('base4', 'Base Four Deep', '4-3', 'Quarters'),
  def('base2s', 'Base Two Deep Soft', '4-3', 'Cover 2', [], 'soft'),
  def('base1', 'Base Man Free', '4-3', 'Cover 1', ['OLB1']),
  def('odd2', 'Odd Front Two Deep Pinch', '3-4', 'Cover 2', ['ILB2']),
  def('odd4', 'Odd Front Four Deep', '3-4', 'Quarters'),
  def('odd3b', 'Odd Front Weak Heat', '3-4', 'Cover 3', ['OLB2']),
  def('odd1', 'Odd Front Man Pressure', '3-4', 'Cover 1', ['OLB1', 'OLB2']),
  def('base2m', 'Base Two Man', '4-3', '2 Man'),
  def('nick3', 'Nickel Three Deep', 'Nickel', 'Cover 3'),
  def('nick3b', 'Nickel Safety Fire', 'Nickel', 'Cover 3', ['SS']),
  def('nick4', 'Nickel Four Deep', 'Nickel', 'Quarters'),
  def('nick1s', 'Nickel Soft Man', 'Nickel', 'Cover 1', ['ILB1'], 'soft'),
  def('nick2p', 'Nickel Tight Two Man', 'Nickel', '2 Man', [], 'press'),
  def('nickc', 'Nickel Corner Fire', 'Nickel', 'Cover 1', ['CB3']),
  def('dime2', 'Dime Two Deep', 'Dime', 'Cover 2'),
  def('dime3', 'Dime Three Deep', 'Dime', 'Cover 3'),
  def('dime2m', 'Dime Two Man', 'Dime', '2 Man'),
  def('dime4s', 'Dime Deep Shell', 'Dime', 'Quarters', [], 'soft'),
  def('goalm', 'Goal Line Man Free', 'Goal Line D', 'Cover 1'),
  def('goal', 'Goal Line Wall', 'Goal Line D', 'Cover 0'),
];

/** Every play stands in for one of the calls the weights are written for; its family's weight is shared out. */
const OFF_FAMILY: Record<string, string> = {
  iinside: 'inside', acein: 'inside', gunin: 'inside', tightin: 'draw', tripsin: 'inside', bunchin: 'inside', tightpow: 'power',
  istretch: 'inside', pistolwide: 'stretch', acepower: 'power', pistolpow: 'power', icounter: 'counter', tightctr: 'counter',
  tripspow: 'counter', bunchdraw: 'draw', spreadopt: 'option',
  hitches: 'slants', tripsslant: 'slants', emptyslant: 'slants', aceslant: 'slants', ihitch: 'slants', bunchquick: 'slants',
  slantout: 'sticks', tripsstick: 'sticks', emptycurl: 'sticks', aceout: 'sticks', tightout: 'sticks', atstick: 'sticks',
  spreadin: 'mesh', tripsdrag: 'mesh', icross: 'mesh', bunchcross: 'mesh', tightcurl: 'curlflat',
  spreadpost: 'verts', emptydeep: 'verts', atshot: 'verts', wheel: 'verts',
  tripsdeep: 'deeppost', ishot: 'deeppost', aceshot: 'deeppost', bunchdeep: 'smash', tripsscreen: 'screen',
};
const DEF_FAMILY: Record<string, string> = {
  base3w: 'base3', base3p: 'base3', base4: 'base2', base2s: 'base2', base1: 'heat', odd2: 'dime4', odd4: 'dime4', odd3b: 'odd3', odd1: 'heat', base2m: 'nick2',
  nick3: 'dime4', nick3b: 'nick2z', nick4: 'dime4', nick1s: 'nick1', nick2p: 'nick2', nickc: 'heat',
  dime2: 'dime4', dime3: 'dime4', dime2m: 'dime4', dime4s: 'dime4', goalm: 'goal',
};
/** `lead` is how much oftener the call that names a family comes up than any one of its stand-ins. */
const shares = <T extends { id: string }>(list: T[], family: Record<string, string>, lead = 1): Map<string, [string, number]> => {
  const n = new Map<string, number>();
  const weight = (p: T): number => (family[p.id] ? 1 : lead);
  for (const p of list) { const f = family[p.id] ?? p.id; n.set(f, (n.get(f) ?? 0) + weight(p)); }
  return new Map(list.map((p) => { const f = family[p.id] ?? p.id; return [p.id, [f, weight(p) / n.get(f)!]]; }));
};
const OFF_SHARE = shares(OFF_PLAYS, OFF_FAMILY), DEF_SHARE = shares(DEF_PLAYS, DEF_FAMILY, 2.5);

const byId = <T extends { id: string }>(list: T[], id: string): T => list.find((p) => p.id === id)!;

export function pickOff(state: GameState, rng: Rng): OffPlay {
  const toGoal = 100 - state.ballOn;
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  return rng.weighted(OFF_PLAYS, (p) => {
    const [id, share] = OFF_SHARE.get(p.id)!;
    if (id === 'sneak') return short && state.distance <= 1 ? 4 : 0;
    if (p.formation === 'Goal Line') return 0;
    const deep = id === 'verts' || id === 'deeppost' || id === 'smash';
    let w: number;
    if (toGoal <= 12 && deep) w = 0.15;
    else if (p.kind === 'run') w = long ? (id === 'draw' ? 0.8 : 0.08) : short ? 2.2 : id === 'toss' || id === 'draw' || id === 'option' ? 0.7 : 1.2;
    else if (long) w = id === 'screen' ? 0.5 : deep || id === 'sticks' || id === 'mesh' ? 1.8 : 0.7;
    else w = short ? 0.35 : id === 'screen' ? 0.5 : 1;
    return w * share;
  });
}

export function pickDef(state: GameState, rng: Rng): DefPlay {
  const toGoal = 100 - state.ballOn;
  if (toGoal <= 3 || (state.distance <= 1 && toGoal <= 10)) return byId(DEF_PLAYS, rng.chance(0.3) ? 'goalm' : 'goal');
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  const w: Record<string, number> = long
    ? { base3: 0.5, base2: 0.5, odd3: 0.5, nick1: 1, nick2: 1.5, nick2z: 1.5, dime4: 1.5, heat: 0.6, goal: 0 }
    : short
      ? { base3: 2, base2: 1.5, odd3: 2, nick1: 1, nick2: 0.2, nick2z: 0.2, dime4: 0, heat: 0.6, goal: 0 }
      : { base3: 2, base2: 1.4, odd3: 1.4, nick1: 1.3, nick2: 0.8, nick2z: 1, dime4: 0.3, heat: 0.4, goal: 0 };
  return rng.weighted(DEF_PLAYS, (p) => { const [id, share] = DEF_SHARE.get(p.id)!; return (w[id] ?? 0) * share; });
}
