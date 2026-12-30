/** Kicking-play contract: kickoff, punt, field goal and extra point, played live. Same rules as types.ts: pure, seeded, fixed 1/60 s ticks,
 *  no DOM and no drawing. The KICKING team always attacks +z; sim/rules.ts decides what the result means. */
import type { GameState } from '../sim/rules';
import type { Lineup } from '../sim/lineup';
import type { Side } from '../sim/types';
import type { LiveResult, LiveView, PlayInput } from './types';

export type KickKind = 'kickoff' | 'onside' | 'punt' | 'field_goal' | 'extra_point';
export interface KickInput extends PlayInput {
  aimX: number;                 // -1..1, right stick or left stick before the kick; field direction (-x is the kicker's right)
  kick: boolean;                // cross: first press starts the meter, second sets power, third sets accuracy
  fairCatch: boolean;           // triangle, while a punt is in the air and the person is returning
}
/** What the screen draws. The meter runs 0..1 and back; `sweet` is the band where accuracy is perfect. */
export interface KickMeter { stage: 'aim' | 'power' | 'accuracy' | 'done'; value: number; power: number; sweet: [number, number]; aimX: number;
  distance: number;             // field goal or extra point: yards of the try. Kickoff and punt: expected yards at this power
  chance: number }              // field goal and extra point: 0..1, a fair guess at this aim and full power
/** `elapsed` is game-clock time: it starts with the snap, or on a kickoff when somebody fields the ball. `total` is real time, meter included. */
/** `coming`: the ball is on its way back, so the camera belongs behind the returner. */
export interface KickView extends LiveView { kind: KickKind; meter: KickMeter; total: number; coming: boolean }
export interface KickSetup { seed: number; kind: KickKind; state: GameState; kicking: Lineup; receiving: Lineup; kickingSide: Side;
  user: 'kicking' | 'receiving' | 'none'; difficulty: 0 | 1 | 2 | 3; wind?: { x: number; z: number } } // yards per second
export interface LiveKick { step(dtSec: number, input: KickInput): void; readonly view: KickView; readonly result: LiveResult | null }
