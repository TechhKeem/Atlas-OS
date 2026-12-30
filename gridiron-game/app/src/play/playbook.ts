/** Play calls built from data/playbook-base.json, with our own plain names, and the CPU's choice between them. */
import base from '../../../data/playbook-base.json';
import type { Rng } from '../sim/rng';
import type { Side } from '../sim/types';
import type { GameState } from '../sim/rules';
import type { DefPlay, OffPlay } from './types';

type XY = [number, number];
export const ROUTES = base.routes as unknown as Record<string, XY[]>;
export const LINE = base.line as unknown as Record<string, XY>;
export const OFF_FORMATIONS = base.offence_formations as unknown as Record<string, Record<string, XY>>;
/** `depth` is how far off the ball the deep men sit, when it is further than usual. */
export const COVERAGES = base.coverages as Record<string, { deep: number; under: string; rush: number; depth?: number }>;
/** The two men besides the five who are on the line, where the alignments alone would not say. */
export const OFF_LINE = base.offence_line as unknown as Record<string, string[]>;
/** Formations where a spot is filled by somebody else: spot -> the man who usually stands in that one. */
export const OFF_FILL = base.offence_fill as unknown as Record<string, Record<string, string>>;

/** Which side of the ball a dive leans to, and how much: a man lined up to the left of it goes just left of the center. */
export const diveSide = (p: OffPlay): number => (p.concept === 'FB Dive' && (OFF_FORMATIONS[p.formation]?.[p.ball ?? 'RB']?.[0] ?? 0) < -1 ? -0.4 : 1);

/** The runner's drawn path on a card (x to the offence's right, y downfield), starting at the man who carries it. */
export function runPath(p: OffPlay): XY[] {
  const form = OFF_FORMATIONS[p.formation]!, concept = p.concept ?? 'Inside Zone';
  const from = form[p.ball ?? (concept === 'QB Sneak' ? 'QB' : 'RB')]!, q = form['QB']!;
  const mesh = q[1] > -2.5 ? q[1] - 2 : q[1] + 0.8; // where a man coming across takes it
  const rest: Record<string, XY[]> = {
    'Inside Zone': [[0.8, 0], [1, 7]], 'Outside Zone': [[6, 0], [8, 7]], Power: [[2.4, 0], [3, 7]], Counter: [[-2, -4], [2.4, 0], [3, 7]],
    Draw: [[0, 0], [0, 7]], Toss: [[8, -4], [10, 6]], 'Read Option': [[1, 0], [1, 6]], 'QB Sneak': [[0, 3]],
    'FB Dive': [[0.8 * diveSide(p), 0], [diveSide(p), 6]], Sweep: [[0, mesh], [7.5, -1.5], [10, 6]], 'QB Power': [[1.5, q[1] + 1], [3.6, 0], [3.8, 7]],
  };
  return [[from[0], from[1]], ...rest[concept]!];
}

const run = (id: string, name: string, formation: string, concept: string, ball?: string): OffPlay =>
  ({ id, name, formation, kind: 'run', concept, ...(ball ? { ball } : {}) });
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
  pass('emptyslant', 'Empty Slants', 'Shotgun Empty', { RB: 'slant', WR1: 'slant', TE1: 'out', WR3: 'hitch', WR2: 'hitch' }, ['WR3', 'RB', 'TE1', 'WR1', 'WR2']),
  pass('emptycurl', 'Empty Curl Flat', 'Shotgun Empty', { RB: 'curl', WR1: 'curl', TE1: 'flat', WR3: 'curl', WR2: 'curl' }, ['TE1', 'WR3', 'RB', 'WR1', 'WR2']),
  pass('curlflat', 'Ace Curl Flat', 'Singleback Ace', { WR1: 'curl', WR2: 'curl', TE1: 'flat', TE2: 'flat', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'WR2']),
  pass('aceout', 'Ace Outside Breaks', 'Singleback Ace', { WR1: 'out', WR2: 'out', TE1: 'hitch', TE2: 'hitch', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'WR2']),
  pass('aceslant', 'Ace Slant Flat', 'Singleback Ace', { WR1: 'slant', WR2: 'slant', TE1: 'flat', TE2: 'flat', RB: 'block' }, ['WR1', 'WR2', 'TE1', 'TE2']),
  pass('icross', 'I Shallow Cross', 'I-Form', { WR1: 'drag', WR2: 'in', TE1: 'hitch', FB: 'flat', RB: 'block' }, ['WR1', 'TE1', 'WR2', 'FB']),
  pass('ihitch', 'I Quick Hitches', 'I-Form', { WR1: 'hitch', WR2: 'hitch', TE1: 'out', FB: 'flat', RB: 'block' }, ['TE1', 'WR1', 'WR2', 'FB']),
  pass('bunchquick', 'Bunch Quick Game', 'Shotgun Bunch', { WR1: 'hitch', WR3: 'flat', WR4: 'hitch', WR2: 'out', RB: 'block' }, ['WR3', 'WR4', 'WR2', 'WR1']),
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
  pass('emptydeep', 'Empty Seams', 'Shotgun Empty', { RB: 'go', WR1: 'hitch', TE1: 'seam', WR3: 'out', WR2: 'comeback' }, ['WR3', 'TE1', 'WR1', 'RB', 'WR2']),
  pass('deeppost', 'I Deep Post', 'I-Form', { WR1: 'post', WR2: 'comeback', TE1: 'cross', FB: 'flat', RB: 'block' }, ['TE1', 'WR2', 'WR1', 'FB']),
  pass('ishot', 'I Deep Corner', 'I-Form', { WR1: 'go', WR2: 'post', TE1: 'corner', FB: 'flat', RB: 'block' }, ['TE1', 'FB', 'WR1', 'WR2']),
  pass('aceshot', 'Ace Max Protect Deep', 'Singleback Ace', { WR1: 'post', WR2: 'corner', TE1: 'drag', TE2: 'block', RB: 'block' }, ['TE1', 'WR1', 'WR2']),
  pass('bunchdeep', 'Bunch Corner Shot', 'Shotgun Bunch', { WR1: 'post', WR3: 'corner', WR4: 'flat', WR2: 'go', RB: 'block' }, ['WR4', 'WR3', 'WR1', 'WR2']),
  pass('atshot', 'Ace Trips Posts', 'Singleback Trips', { WR1: 'go', WR3: 'seam', WR2: 'post', TE1: 'drag', RB: 'block' }, ['TE1', 'WR3', 'WR1', 'WR2']),
  pass('wheel', 'Tight Back Wheel', 'Shotgun Tight', { WR1: 'post', WR3: 'in', TE1: 'flat', WR2: 'comeback', RB: 'wheel' }, ['TE1', 'WR3', 'RB', 'WR1', 'WR2']),

  // screens
  pass('screen', 'Spread Back Screen', 'Shotgun Spread 2x2', { WR1: 'go', WR3: 'block', WR4: 'out', WR2: 'go', RB: 'screen' }, ['RB', 'WR4', 'WR1', 'WR2']),
  pass('tripsscreen', 'Trips Back Screen', 'Shotgun Trips', { WR1: 'post', WR3: 'block', WR4: 'block', WR2: 'in', RB: 'screen' }, ['RB', 'WR1', 'WR2']),

  pass('pslant', 'Pistol Quick Slants', 'Pistol', { WR1: 'slant', WR3: 'flat', TE1: 'hitch', WR2: 'slant', RB: 'block' }, ['WR3', 'WR1', 'TE1', 'WR2']),
  pass('pstick', 'Pistol Sticks', 'Pistol', { WR1: 'comeback', WR3: 'out', TE1: 'curl', WR2: 'hitch', RB: 'flat' }, ['TE1', 'WR3', 'WR2', 'WR1', 'RB']),
  pass('pcross', 'Pistol Shallow and In', 'Pistol', { WR1: 'in', WR3: 'drag', TE1: 'flat', WR2: 'curl', RB: 'block' }, ['WR3', 'TE1', 'WR1', 'WR2']),
  pass('pshot', 'Pistol Post Shot', 'Pistol', { WR1: 'post', WR3: 'seam', TE1: 'drag', WR2: 'go', RB: 'block' }, ['TE1', 'WR3', 'WR1', 'WR2']),

  run('tripsgun', 'Trips Inside Zone', 'Shotgun Trips', 'Inside Zone'),

  run('emptyqbdraw', 'Empty Quarterback Keeper', 'Shotgun Empty', 'Inside Zone', 'QB'),
  run('emptyqbpow', 'Empty Quarterback Power', 'Shotgun Empty', 'QB Power', 'QB'),

  run('bunchctr', 'Bunch Counter', 'Shotgun Bunch', 'Counter'),

  pass('atslant', 'Ace Trips Quick Outs', 'Singleback Trips', { WR1: 'hitch', WR3: 'out', TE1: 'flat', WR2: 'curl', RB: 'block' }, ['WR3', 'TE1', 'WR2', 'WR1']),
  pass('atcross', 'Ace Trips Crossers', 'Singleback Trips', { WR1: 'drag', WR3: 'in', TE1: 'flat', WR2: 'curl', RB: 'block' }, ['WR1', 'WR3', 'TE1', 'WR2']),

  run('glzone', 'Goal Line Plunge', 'Goal Line', 'FB Dive', 'FB'),
  run('glpow', 'Goal Line Power', 'Goal Line', 'Power'),
  pass('glflat', 'Goal Line Flats', 'Goal Line', { TE1: 'flat', TE2: 'flat', TE3: 'hitch', FB: 'block', RB: 'block' }, ['TE1', 'TE2', 'TE3']),
  pass('glpop', 'Goal Line Pop Pass', 'Goal Line', { TE1: 'corner', TE2: 'drag', TE3: 'flat', FB: 'flat', RB: 'block' }, ['TE3', 'TE2', 'FB', 'TE1']),

  run('twindive', 'Twins Fullback Dive', 'I-Form Twins', 'FB Dive', 'FB'),
  run('twinwide', 'Twins Stretch', 'I-Form Twins', 'Outside Zone'),
  pass('twinsticks', 'Twins Outs', 'I-Form Twins', { WR1: 'out', WR2: 'hitch', TE1: 'curl', FB: 'flat', RB: 'block' }, ['WR2', 'TE1', 'WR1', 'FB']),
  pass('twinshot', 'Twins Post and Corner', 'I-Form Twins', { WR1: 'post', WR2: 'corner', TE1: 'drag', FB: 'block', RB: 'block' }, ['TE1', 'WR2', 'WR1']),

  run('strpow', 'Strong Side Power', 'Strong I', 'Power'),
  run('strdive', 'Strong Side Zone', 'Strong I', 'Inside Zone'),
  pass('strflat', 'Strong Curl and Flat', 'Strong I', { WR1: 'curl', WR2: 'curl', TE1: 'flat', FB: 'flat', RB: 'block' }, ['TE1', 'WR1', 'FB', 'WR2']),
  pass('strdeep', 'Strong Shallow Drag', 'Strong I', { WR1: 'comeback', WR2: 'out', TE1: 'drag', FB: 'block', RB: 'flat' }, ['TE1', 'WR2', 'RB', 'WR1']),

  run('weakzone', 'Weak Fullback Dive', 'Weak I', 'FB Dive', 'FB'),
  run('weakctr', 'Weak Side Counter', 'Weak I', 'Counter'),
  pass('weakslant', 'Weak Quick Game', 'Weak I', { WR1: 'curl', WR2: 'hitch', TE1: 'out', FB: 'flat', RB: 'block' }, ['TE1', 'WR1', 'WR2', 'FB']),
  pass('weakin', 'Weak Deep Ins', 'Weak I', { WR1: 'in', WR2: 'drag', TE1: 'hitch', FB: 'flat', RB: 'block' }, ['WR2', 'TE1', 'WR1', 'FB']),

  run('splitdive', 'Split Back Zone', 'Split Backs', 'Inside Zone'),
  run('splitwide', 'Split Back Toss', 'Split Backs', 'Toss'),
  pass('splitflats', 'Split Back Twin Flats', 'Split Backs', { WR1: 'curl', WR2: 'curl', TE1: 'hitch', FB: 'flat', RB: 'flat' }, ['TE1', 'FB', 'RB', 'WR1', 'WR2']),
  pass('splitseam', 'Split Back Stick', 'Split Backs', { WR1: 'curl', WR2: 'hitch', TE1: 'out', FB: 'hitch', RB: 'block' }, ['TE1', 'WR1', 'WR2', 'FB']),

  run('sbbzone', 'Single Bunch Zone', 'Singleback Bunch', 'Inside Zone'),
  run('sbbwide', 'Single Bunch Draw', 'Singleback Bunch', 'Draw'),
  pass('sbbquick', 'Single Bunch Snag', 'Singleback Bunch', { WR1: 'slant', TE1: 'hitch', WR2: 'corner', WR3: 'flat', RB: 'block' }, ['WR3', 'TE1', 'WR2', 'WR1']),
  pass('sbbcross', 'Single Bunch Crossers', 'Singleback Bunch', { WR1: 'in', TE1: 'drag', WR2: 'post', WR3: 'out', RB: 'block' }, ['TE1', 'WR3', 'WR1', 'WR2']),

  run('wingpow', 'Wing Draw', 'Singleback Wing', 'Draw'),
  run('wingwide', 'Wing Side Power', 'Singleback Wing', 'Power'),
  pass('wingflat', 'Wing Curl Flat', 'Singleback Wing', { WR1: 'curl', WR2: 'curl', TE1: 'seam', TE2: 'flat', RB: 'block' }, ['TE2', 'WR1', 'TE1', 'WR2']),
  pass('wingshot', 'Wing Corner Shot', 'Singleback Wing', { WR1: 'post', WR2: 'go', TE1: 'corner', TE2: 'drag', RB: 'block' }, ['TE2', 'TE1', 'WR1', 'WR2']),

  run('sbszone', 'Single Spread Zone', 'Singleback Spread', 'Inside Zone'),
  run('sbsjet', 'Single Spread Slot Sweep', 'Singleback Spread', 'Sweep', 'WR3'),
  pass('sbsslant', 'Single Spread Slants', 'Singleback Spread', { WR1: 'slant', WR3: 'flat', WR4: 'slant', WR2: 'hitch', RB: 'block' }, ['WR4', 'WR1', 'WR3', 'WR2']),
  pass('sbsout', 'Single Spread Quick Outs', 'Singleback Spread', { WR1: 'hitch', WR3: 'out', WR4: 'out', WR2: 'hitch', RB: 'flat' }, ['WR3', 'WR4', 'WR1', 'WR2', 'RB']),
  pass('sbsvert', 'Single Spread Verticals', 'Singleback Spread', { WR1: 'comeback', WR3: 'seam', WR4: 'out', WR2: 'go', RB: 'flat' }, ['WR4', 'WR3', 'WR1', 'WR2', 'RB']),

  run('pidive', 'Power I Fullback Dive', 'Power I', 'FB Dive', 'FB'),
  run('pitoss', 'Three Back Toss', 'Power I', 'Toss'),
  pass('piflat', 'Power I Play Action Flat', 'Power I', { WR1: 'post', TE1: 'flat', FB: 'block', RB2: 'block', RB: 'block' }, ['TE1', 'WR1']),
  pass('pishot', 'Power I Play Action Cross', 'Power I', { WR1: 'comeback', TE1: 'drag', FB: 'flat', RB2: 'block', RB: 'block' }, ['TE1', 'FB', 'WR1']),

  run('fhdive', 'House Fullback Dive', 'Full House T', 'FB Dive', 'FB'),
  run('fhpow', 'House Halfback Power', 'Full House T', 'Power'),
  pass('fhflat', 'House Halfback Flats', 'Full House T', { WR1: 'curl', TE1: 'hitch', FB: 'block', RB: 'flat', RB2: 'flat' }, ['TE1', 'WR1', 'RB', 'RB2']),
  pass('fhshot', 'House Cross and Comeback', 'Full House T', { WR1: 'comeback', TE1: 'drag', FB: 'block', RB: 'block', RB2: 'flat' }, ['TE1', 'RB2', 'WR1']),

  run('bonedive', 'Wishbone Dive', 'Wishbone', 'FB Dive', 'FB'),
  run('bonepitch', 'Wishbone Counter', 'Wishbone', 'Counter'),
  pass('boneflat', 'Wishbone Pass to the Flat', 'Wishbone', { WR1: 'curl', TE1: 'flat', FB: 'block', RB: 'flat', RB2: 'block' }, ['TE1', 'RB', 'WR1']),
  pass('boneshot', 'Wishbone Surprise Throw', 'Wishbone', { WR1: 'comeback', TE1: 'drag', FB: 'block', RB: 'block', RB2: 'flat' }, ['TE1', 'RB2', 'WR1']),

  run('flexdive', 'Flex Fullback Dive', 'Flexbone', 'FB Dive', 'FB'),
  run('flexsweep', 'Flex Slot Counter', 'Flexbone', 'Counter', 'RB2'),
  pass('flexslant', 'Flex Slants', 'Flexbone', { WR1: 'slant', WR2: 'slant', RB: 'flat', RB2: 'flat', FB: 'block' }, ['WR1', 'RB2', 'WR2', 'RB']),
  pass('flexvert', 'Flex Deep Side', 'Flexbone', { WR1: 'go', WR2: 'comeback', RB: 'flat', RB2: 'curl', FB: 'flat' }, ['RB2', 'WR2', 'RB', 'WR1', 'FB']),

  run('wtsweep', 'Wing Reverse Sweep', 'Wing-T', 'Sweep', 'RB2'),
  run('wtdive', 'Wing Fullback Dive', 'Wing-T', 'FB Dive', 'FB'),
  pass('wtflat', 'Wing End Flat', 'Wing-T', { WR1: 'curl', TE1: 'flat', FB: 'block', RB: 'flat', RB2: 'drag' }, ['TE1', 'RB2', 'RB', 'WR1']),
  pass('wtshot', 'Wing Cross and Post', 'Wing-T', { WR1: 'post', TE1: 'cross', FB: 'flat', RB: 'block', RB2: 'wheel' }, ['TE1', 'FB', 'RB2', 'WR1']),

  run('ptzone', 'Pistol Trips Zone', 'Pistol Trips', 'Inside Zone'),
  run('ptwide', 'Pistol Trips Toss', 'Pistol Trips', 'Toss'),
  run('ptread', 'Pistol Trips Read', 'Pistol Trips', 'Read Option'),
  pass('ptslant', 'Pistol Trips Slants', 'Pistol Trips', { WR1: 'hitch', WR3: 'slant', WR4: 'flat', WR2: 'slant', RB: 'block' }, ['WR3', 'WR4', 'WR2', 'WR1']),
  pass('ptstick', 'Pistol Trips Snag', 'Pistol Trips', { WR1: 'slant', WR3: 'hitch', WR4: 'flat', WR2: 'corner', RB: 'block' }, ['WR4', 'WR3', 'WR2', 'WR1']),
  pass('ptflood', 'Pistol Trips Flood Deep', 'Pistol Trips', { WR1: 'post', WR3: 'seam', WR4: 'out', WR2: 'go', RB: 'flat' }, ['WR4', 'WR3', 'WR2', 'WR1', 'RB']),

  run('ptbzone', 'Twin Back Zone', 'Pistol Twin Backs', 'Inside Zone'),
  run('ptbpow', 'Twin Back Toss', 'Pistol Twin Backs', 'Toss'),
  pass('ptbflats', 'Twin Back Flats', 'Pistol Twin Backs', { WR1: 'curl', WR2: 'curl', TE1: 'hitch', RB2: 'flat', RB: 'block' }, ['TE1', 'RB2', 'WR1', 'WR2']),
  pass('ptbcross', 'Twin Back Crossers', 'Pistol Twin Backs', { WR1: 'drag', WR2: 'in', TE1: 'corner', RB2: 'angle', RB: 'block' }, ['WR1', 'RB2', 'TE1', 'WR2']),

  run('diapow', 'Diamond Power', 'Pistol Diamond', 'Power'),
  run('diatoss', 'Diamond Toss', 'Pistol Diamond', 'Toss'),
  pass('diaflat', 'Diamond Curl Flat', 'Pistol Diamond', { WR1: 'curl', WR2: 'curl', FB: 'flat', RB2: 'flat', RB: 'block' }, ['FB', 'WR1', 'RB2', 'WR2']),
  pass('diashot', 'Diamond Post and Comeback', 'Pistol Diamond', { WR1: 'post', WR2: 'comeback', FB: 'flat', RB2: 'hitch', RB: 'block' }, ['FB', 'RB2', 'WR2', 'WR1']),

  run('gsbzone', 'Gun Split Zone', 'Shotgun Split Backs', 'Inside Zone'),
  run('gsbsweep', 'Gun Split Back Counter', 'Shotgun Split Backs', 'Counter', 'RB2'),
  pass('gsbout', 'Gun Split Outs', 'Shotgun Split Backs', { WR1: 'out', WR3: 'curl', WR2: 'out', RB: 'flat', RB2: 'flat' }, ['WR3', 'WR1', 'WR2', 'RB', 'RB2']),
  pass('gsbangle', 'Gun Split Angle Routes', 'Shotgun Split Backs', { WR1: 'curl', WR3: 'drag', WR2: 'in', RB: 'angle', RB2: 'flat' }, ['RB', 'WR3', 'RB2', 'WR1', 'WR2']),
  pass('gsbscreen', 'Gun Split Back Screen', 'Shotgun Split Backs', { WR1: 'curl', WR3: 'block', WR2: 'curl', RB: 'screen', RB2: 'block' }, ['RB', 'WR1', 'WR2']),

  run('stzone', 'Stack Inside Zone', 'Shotgun Stack', 'Inside Zone'),
  run('stread', 'Stack Counter', 'Shotgun Stack', 'Counter'),
  pass('stslant', 'Stack Rub Slants', 'Shotgun Stack', { WR1: 'slant', WR3: 'flat', WR4: 'flat', WR2: 'slant', RB: 'hitch' }, ['WR1', 'WR3', 'WR2', 'WR4', 'RB']),
  pass('stsmash', 'Stack Quick Outs', 'Shotgun Stack', { WR1: 'curl', WR3: 'out', WR4: 'flat', WR2: 'hitch', RB: 'flat' }, ['WR4', 'WR3', 'WR2', 'WR1', 'RB']),
  pass('stgo', 'Stack Split Deep', 'Shotgun Stack', { WR1: 'go', WR3: 'in', WR4: 'corner', WR2: 'comeback', RB: 'flat' }, ['WR3', 'WR4', 'WR2', 'WR1', 'RB']),

  run('gwpow', 'Gun Wing Counter', 'Shotgun Wing', 'Counter'),
  run('gwctr', 'Gun Wing Zone', 'Shotgun Wing', 'Inside Zone'),
  pass('gwflat', 'Gun Wing Curl Flat', 'Shotgun Wing', { WR1: 'curl', WR2: 'curl', TE1: 'hitch', TE2: 'flat', RB: 'block' }, ['TE2', 'TE1', 'WR1', 'WR2']),
  pass('gwshot', 'Gun Wing Drag and Post', 'Shotgun Wing', { WR1: 'comeback', WR2: 'post', TE1: 'drag', TE2: 'out', RB: 'block' }, ['TE2', 'TE1', 'WR1', 'WR2']),

  run('qdraw', 'Quads Quarterback Keeper', 'Shotgun Quads', 'Inside Zone', 'QB'),
  run('qpow', 'Quads Quarterback Power', 'Shotgun Quads', 'QB Power', 'QB'),
  pass('qquick', 'Quads Quick Game', 'Shotgun Quads', { WR1: 'slant', TE1: 'hitch', WR3: 'flat', WR4: 'slant', WR2: 'hitch' }, ['WR3', 'WR4', 'TE1', 'WR1', 'WR2']),
  pass('qstick', 'Quads Layered Outs', 'Shotgun Quads', { WR1: 'slant', TE1: 'flat', WR3: 'curl', WR4: 'out', WR2: 'go' }, ['TE1', 'WR3', 'WR4', 'WR1', 'WR2']),
  pass('qflood', 'Quads Flood', 'Shotgun Quads', { WR1: 'post', TE1: 'flat', WR3: 'drag', WR4: 'out', WR2: 'go' }, ['TE1', 'WR3', 'WR4', 'WR2', 'WR1']),

  run('ebdraw', 'Empty Bunch Quarterback Keeper', 'Empty Bunch', 'Inside Zone', 'QB'),
  run('ebpow', 'Empty Bunch Quarterback Power', 'Empty Bunch', 'QB Power', 'QB'),
  pass('ebquick', 'Empty Bunch Quick Hitter', 'Empty Bunch', { WR1: 'slant', RB: 'hitch', WR3: 'flat', WR2: 'slant', TE1: 'hitch' }, ['WR3', 'RB', 'TE1', 'WR2', 'WR1']),
  pass('ebcross', 'Empty Bunch Crossers', 'Empty Bunch', { WR1: 'drag', RB: 'hitch', WR3: 'in', WR2: 'corner', TE1: 'flat' }, ['TE1', 'WR1', 'WR3', 'RB', 'WR2']),
  pass('ebsnag', 'Empty Bunch Snag', 'Empty Bunch', { WR1: 'comeback', RB: 'slant', WR3: 'hitch', WR2: 'corner', TE1: 'flat' }, ['TE1', 'WR3', 'RB', 'WR2', 'WR1']),

  run('wcjet', 'Wildcat Jet Sweep', 'Wildcat', 'Sweep', 'WR3'),
  run('wcpow', 'Wildcat Keeper Power', 'Wildcat', 'QB Power', 'QB'),
  run('wczone', 'Wildcat Counter', 'Wildcat', 'Counter', 'RB2'),
  pass('wcpop', 'Wildcat Quick Pop', 'Wildcat', { WR1: 'hitch', WR2: 'slant', TE1: 'flat', WR3: 'swing', RB2: 'block' }, ['TE1', 'WR3', 'WR2', 'WR1']),
  pass('wcshot', 'Wildcat Trick Deep', 'Wildcat', { WR1: 'go', WR2: 'post', TE1: 'corner', WR3: 'flat', RB2: 'block' }, ['WR3', 'TE1', 'WR2', 'WR1']),

  run('ttzone', 'Three End Zone', 'Three Tight Ends', 'Inside Zone'),
  run('ttpow', 'Three End Lead', 'Three Tight Ends', 'Inside Zone'),
  pass('ttflat', 'Three End Curl Flat', 'Three Tight Ends', { WR1: 'curl', TE1: 'flat', TE2: 'flat', TE3: 'seam', RB: 'block' }, ['TE1', 'WR1', 'TE2', 'TE3']),
  pass('ttshot', 'Three End Deep Post', 'Three Tight Ends', { WR1: 'post', TE1: 'drag', TE2: 'block', TE3: 'corner', RB: 'block' }, ['TE1', 'TE3', 'WR1']),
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
  def('und3', 'Weak Shade Three Deep', '4-3 Under', 'Cover 3'),
  def('und1', 'Weak Shade Edge Rush', '4-3 Under', 'Cover 1', ['OLB2']),
  def('und2', 'Weak Shade Two Deep', '4-3 Under', 'Cover 2', [], 'press'),
  def('ff3', 'Four Backers Three Deep', '4-4', 'Cover 3'),
  def('ff1', 'Four Backers Man Free', '4-4', 'Cover 1', ['ILB2']),
  def('ff0', 'Four Backers All Out', '4-4', 'Cover 0', ['ILB1', 'ILB2']),
  def('ft3', 'Five Man Front Three Deep', '5-2', 'Cover 3'),
  def('ft2', 'Five Man Front Two Deep', '5-2', 'Cover 2'),
  def('ft1', 'Five Man Front Man', '5-2', 'Cover 1'),
  def('bear1', 'Stacked Edge Man Free', '46', 'Cover 1', ['OLB2']),
  def('bear3', 'Stacked Edge Three Deep', '46', 'Cover 3', [], 'press'),
  def('bear0', 'Stacked Edge Storm', '46', 'Cover 0', ['OLB2', 'SS']),
  def('stk3', 'Stacked Nickel Three Deep', 'Nickel 3-3-5', 'Cover 3'),
  def('stk2', 'Stacked Nickel Two Deep', 'Nickel 3-3-5', 'Cover 2'),
  def('stk1', 'Stacked Nickel Surprise', 'Nickel 3-3-5', 'Cover 1', ['ILB1', 'OLB2']),
  def('six2', 'Six Backs Two Deep', 'Dime 3-2-6', 'Cover 2'),
  def('six4', 'Six Backs Four Deep', 'Dime 3-2-6', 'Quarters'),
  def('six1', 'Six Backs Man Heat', 'Dime 3-2-6', 'Cover 1', ['ILB2'], 'press'),
  def('sev4', 'Seven Backs Four Deep', 'Quarter 3-1-7', 'Quarters'),
  def('sev2', 'Seven Backs Two Man', 'Quarter 3-1-7', '2 Man'),
  def('sev3', 'Seven Backs Short Wall', 'Quarter 3-1-7', 'Deep Three'),
  def('prev4', 'Prevent Four Deep', 'Prevent', 'Prevent'),
  def('prev3', 'Prevent Three Deep', 'Prevent', 'Deep Three'),
  def('sh1', 'Short Yardage Man', '5-3 Short Yardage', 'Cover 1'),
  def('sh3', 'Short Yardage Zone', '5-3 Short Yardage', 'Cover 3', [], 'press'),
  def('sh0', 'Short Yardage Sellout', '5-3 Short Yardage', 'Cover 0', ['ILB1', 'OLB2']),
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
  fhtoss: 'toss',
  tripsdeep: 'deeppost', ishot: 'deeppost', aceshot: 'deeppost', bunchdeep: 'smash', tripsscreen: 'screen',
  pslant: 'slants', pstick: 'sticks', pcross: 'mesh', pshot: 'deeppost', tripsgun: 'inside', emptyqbdraw: 'inside', emptyqbpow: 'power',
  bunchctr: 'counter', atslant: 'slants', atcross: 'mesh', glzone: 'inside', glpow: 'power', glflat: 'slants', glpop: 'sticks',
  twindive: 'inside', twinwide: 'stretch', twinsticks: 'sticks', twinshot: 'deeppost', strpow: 'power', 
  strdive: 'inside', strflat: 'curlflat', strdeep: 'deeppost', weakzone: 'inside', weakctr: 'counter', weakslant: 'slants', weakin: 'mesh',
  splitdive: 'inside', splitwide: 'toss', splitflats: 'sticks', splitseam: 'verts', sbbzone: 'inside', sbbwide: 'draw', sbbquick: 'sticks',
  sbbcross: 'mesh', wingpow: 'draw', wingwide: 'power', wingflat: 'curlflat', wingshot: 'deeppost', sbszone: 'inside', 
  sbsjet: 'toss', sbsslant: 'slants', sbsout: 'sticks', sbsvert: 'verts', pidive: 'inside', pitoss: 'toss',
  piflat: 'slants', pishot: 'deeppost', fhdive: 'inside', fhpow: 'power', fhflat: 'slants', fhshot: 'deeppost',
  bonedive: 'inside', bonepitch: 'counter', boneflat: 'curlflat', boneshot: 'deeppost', flexdive: 'inside', flexsweep: 'counter',
  flexslant: 'slants', flexvert: 'verts', wtsweep: 'toss', wtdive: 'inside', 
  wtflat: 'curlflat', wtshot: 'deeppost', ptzone: 'inside', ptwide: 'toss', ptread: 'option', ptslant: 'slants', ptstick: 'sticks',
  ptflood: 'verts', ptbzone: 'inside', ptbpow: 'toss', ptbflats: 'sticks', ptbcross: 'mesh', diapow: 'power',
  diatoss: 'toss', diaflat: 'curlflat', diashot: 'deeppost', gsbzone: 'inside', gsbsweep: 'counter', gsbout: 'sticks',
  gsbangle: 'mesh', gsbscreen: 'screen', stzone: 'inside', stread: 'counter', stslant: 'slants', stsmash: 'sticks',
  stgo: 'verts', gwpow: 'counter', gwctr: 'inside', gwflat: 'curlflat', gwshot: 'deeppost', qdraw: 'inside', qpow: 'power',
  qquick: 'slants', qstick: 'sticks', qflood: 'verts', ebdraw: 'inside', ebpow: 'power', ebquick: 'slants', ebcross: 'mesh',
  ebsnag: 'sticks', wcjet: 'toss', wcpow: 'power', wczone: 'counter', wcpop: 'slants', wcshot: 'deeppost', ttzone: 'inside',
  ttpow: 'inside', ttflat: 'curlflat', ttshot: 'deeppost',
};
const DEF_FAMILY: Record<string, string> = {
  base3w: 'base3', base3p: 'base3', base4: 'base2', base2s: 'base2', base1: 'heat', odd2: 'dime4', odd4: 'dime4', odd3b: 'odd3', odd1: 'heat', base2m: 'nick2',
  nick3: 'dime4', nick3b: 'nick2z', nick4: 'dime4', nick1s: 'nick1', nick2p: 'nick2', nickc: 'heat',
  dime2: 'dime4', dime3: 'dime4', dime2m: 'dime4', dime4s: 'dime4', goalm: 'goal',
  und3: 'base3', und1: 'heat', und2: 'base2', ff3: 'base3', ff1: 'short', ff0: 'heat', ft3: 'odd3', ft2: 'base2',
  ft1: 'short', bear1: 'short', bear3: 'base3', bear0: 'heat', stk3: 'nick2z', stk2: 'nick2z', stk1: 'heat', six2: 'dime4',
  six4: 'dime4', six1: 'heat', sev4: 'dime4', sev2: 'nick2', sev3: 'dime4', prev4: 'prevent', prev3: 'prevent', sh1: 'short',
  sh3: 'short', sh0: 'short',
};
/** How often a coach lines up in each set, next to an everyday one (1). */
const OFF_COMMON: Record<string, number> = {
  'Shotgun Spread 2x2': 1, 'Shotgun Trips': 1, 'Singleback Trips': 0.8, 'Shotgun Bunch': 0.7, 'Shotgun Tight': 0.7, Pistol: 0.8,
  'Singleback Ace': 0.9, 'I-Form': 0.7, 'Shotgun Empty': 0.45, 'Singleback Spread': 0.4, 'Pistol Trips': 0.35, 'Singleback Bunch': 0.35,
  'Singleback Wing': 0.35, 'Shotgun Stack': 0.3, 'Shotgun Wing': 0.3, 'Shotgun Split Backs': 0.3, 'Goal Line': 1,
  'Strong I': 0.25, 'Weak I': 0.2, 'I-Form Twins': 0.2, 'Split Backs': 0.15, 'Pistol Twin Backs': 0.15, 'Shotgun Quads': 0.15, 'Empty Bunch': 0.15,
  'Three Tight Ends': 0.15, 'Pistol Diamond': 0.08, 'Power I': 0.07, 'Full House T': 0.05, Wishbone: 0.05, Flexbone: 0.07, 'Wing-T': 0.05, Wildcat: 0.05,
};
const DEF_COMMON: Record<string, number> = {
  '4-3': 1, '3-4': 1, Nickel: 1, Dime: 0.8, 'Goal Line D': 1, '4-3 Under': 0.25, 'Nickel 3-3-5': 0.2, 'Dime 3-2-6': 0.18, '5-2': 0.1,
  '4-4': 0.08, '46': 0.09, 'Quarter 3-1-7': 0.07, Prevent: 1, '5-3 Short Yardage': 1,
};
/** A family's weight is shared among its plays: by how common the formation is (on offence split over that formation's
 *  plays in the family, so a thick page of one set does not crowd out the rest), and `lead` times over for the call that
 *  names the family. */
const shares = <T extends { id: string; formation: string }>(list: T[], family: Record<string, string>, common: Record<string, number>, split: boolean, lead = 1): Map<string, [string, number]> => {
  const n = new Map<string, number>(), total = new Map<string, number>(), key = (p: T): string => `${family[p.id] ?? p.id}|${p.formation}`;
  for (const p of list) n.set(key(p), (n.get(key(p)) ?? 0) + 1);
  const weight = (p: T): number => (family[p.id] ? 1 : lead) * common[p.formation]! / (split ? n.get(key(p))! : 1);
  for (const p of list) { const f = family[p.id] ?? p.id; total.set(f, (total.get(f) ?? 0) + weight(p)); }
  return new Map(list.map((p) => { const f = family[p.id] ?? p.id; return [p.id, [f, weight(p) / total.get(f)!]]; }));
};
const OFF_SHARE = shares(OFF_PLAYS, OFF_FAMILY, OFF_COMMON, true), DEF_SHARE = shares(DEF_PLAYS, DEF_FAMILY, DEF_COMMON, false, 2.5);

const byId = <T extends { id: string }>(list: T[], id: string): T => list.find((p) => p.id === id)!;

export function pickOff(state: GameState, rng: Rng): OffPlay {
  const toGoal = 100 - state.ballOn;
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  return rng.weighted(OFF_PLAYS, (p) => {
    const [id, share] = OFF_SHARE.get(p.id)!;
    if (id === 'sneak') return short && state.distance <= 1 ? 4 : 0;
    if (p.formation === 'Goal Line' && toGoal > 3) return 0;
    const deep = id === 'verts' || id === 'deeppost' || id === 'smash';
    let w: number;
    if (toGoal <= 12 && deep) w = 0.15;
    else if (p.kind === 'run') w = long ? (id === 'draw' ? 0.8 : 0.08) : short ? 2.2 : id === 'toss' || id === 'draw' || id === 'option' ? 0.7 : 1.2;
    else if (long) w = id === 'screen' ? 0.5 : deep || id === 'sticks' || id === 'mesh' ? 1.8 : 0.7;
    else w = short ? 0.35 : id === 'screen' ? 0.5 : 1;
    // on the goal line the heavy sets come out
    return w * share * (toGoal <= 3 && (p.formation === 'Goal Line' || p.formation === 'Three Tight Ends' || p.formation === 'Power I') ? 8 : 1);
  });
}

export function pickDef(state: GameState, rng: Rng): DefPlay {
  const toGoal = 100 - state.ballOn;
  if (toGoal <= 3 || (state.distance <= 1 && toGoal <= 10)) return byId(DEF_PLAYS, rng.chance(0.3) ? 'goalm' : 'goal');
  const long = state.down >= 3 && state.distance >= 7, short = state.distance <= 2;
  const w: Record<string, number> = long
    ? { base3: 0.5, base2: 0.5, odd3: 0.5, nick1: 1, nick2: 1.5, nick2z: 1.5, dime4: 1.5, heat: 0.6, short: 0 }
    : short
      ? { base3: 2, base2: 1.5, odd3: 2, nick1: 1, nick2: 0.2, nick2z: 0.2, dime4: 0, heat: 0.6, short: 1.2 }
      : { base3: 2, base2: 1.4, odd3: 1.4, nick1: 1.3, nick2: 0.8, nick2z: 1, dime4: 0.3, heat: 1.3, short: 0 };
  // give up the short ones only with the game or the down in hand
  const other: Side = state.possession === 'home' ? 'away' : 'home';
  const ahead = state.score[other] > state.score[state.possession];
  w['prevent'] = ahead && state.quarter >= 4 && state.clock <= 120 ? 8 : state.down >= 3 && state.distance >= 14 ? 0.5 : 0;
  return rng.weighted(DEF_PLAYS, (p) => { const [id, share] = DEF_SHARE.get(p.id)!; return (w[id] ?? 0) * share; });
}
