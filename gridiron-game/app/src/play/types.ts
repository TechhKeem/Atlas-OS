/** Live-play contract: one snap, played in real time by a person or the CPU. Pure and seeded: no DOM, no three.js, no Math.random.
 *  play/ decides how 22 people move and what happens to the ball. sim/rules.ts decides what it means (downs, clock, score).
 *  Field space is the renderer's: yards, x 0..53.333, z 0..120. In a live play the OFFENCE ALWAYS ATTACKS +z, whoever has the ball,
 *  so the line of scrimmage is z = 10 + state.ballOn, and offence-right is -x (see main.ts: screen-right is -x behind the offence). */
import type { Side } from '../sim/types';
import type { Lineup } from '../sim/lineup';
import type { GameState, PlayOutcome } from '../sim/rules';
import type { Detail } from '../sim/playmodel';
import type { BallView, PlayerView } from '../render/types';

export type Slot = string; // offence: QB RB FB WR1..WR4 TE1..TE3 LT LG C RG RT; defence: DE1 DT1 OLB1 ILB1 CB1 FS SS ...
export interface OffPlay {
  id: string; name: string; formation: string; kind: 'run' | 'pass';
  concept?: string;                      // runs: one of playbook-base "runs"
  routes?: Record<Slot, string>;         // passes: slot -> route name in playbook-base "routes"
  ball?: Slot;                           // runs: who carries it, when it is not the RB
  reads?: Slot[];                        // passes: receivers in the order of the buttons (cross, circle, square, triangle, r1); up to 5
}
export interface DefPlay { id: string; name: string; formation: string; coverage: string; blitz: Slot[];
  look?: 'press' | 'soft' }              // how the corners and safeties line up: tight to their men, or well off them

/** What the person does this frame, already turned from buttons into intent and from screen into field directions. */
export interface PlayInput {
  moveX: number; moveZ: number;          // -1..1 field directions, length <= 1
  sprint: boolean;
  snap: boolean;
  flipPlay: boolean;                     // before the snap: mirror the person's own call, offence or defence. The men walk to their new spots
  throwTo: number | null;                // index into view.receivers, sent once, on release of the button
  throwPower: number;                    // 0 = soft lob .. 1 = bullet, from how long the button was held
  throwAway: boolean; pumpFake: boolean;
  juke: -1 | 0 | 1;                      // -1 = toward -x, 1 = toward +x
  spin: boolean; stiffArm: boolean; hurdle: boolean; truck: boolean; dive: boolean; slide: boolean; protect: boolean;
  switchPlayer: boolean; tackle: boolean; swat: boolean; // defence, stage 4
}
export interface Target { id: string; slot: Slot; x: number; z: number; open: number } // open: 0 covered .. 1 wide open
export interface LiveView {
  phase: 'presnap' | 'live' | 'dead';
  players: PlayerView[]; ball: BallView;
  controlled: string | null;             // the person's player; null when the CPU has both sides
  carrier: string | null;                // who has the ball
  receivers: Target[];                   // eligible throws now, in button order; empty once the ball is gone or past the line
  offTeam?: 0 | 1;                       // which PlayerView.team has the ball at the snap
  losZ: number; firstDownZ: number; elapsed: number;
  flipped?: boolean;                     // the person's call is mirrored right now (it starts as LiveSetup.flip or flipDef)
  shifting?: boolean;                    // men are still walking to their spots after a flip; the ball is not snapped until they are set
}
export interface LiveResult { outcome: PlayOutcome; detail: Detail }
export interface LiveSetup {
  seed: number; state: GameState; off: Lineup; def: Lineup; offSide: Side;
  offPlay: OffPlay; defPlay: DefPlay;
  flip?: boolean;                        // mirror the offence's play. Unflipped, every run goes to the OFFENCE'S RIGHT (-x), as the call sheet draws it
  flipDef?: boolean;                     // mirror the defence's call: the blitz comes from the other side
  user: 'offence' | 'defence' | 'none';
  difficulty: 0 | 1 | 2 | 3;             // changes CPU reaction time and decisions, never the players' ratings
}
export interface LivePlay {
  step(dtSec: number, input: PlayInput): void; // advances in fixed 1/60 s ticks inside; same seed + same inputs = same play
  readonly view: LiveView;                     // same object every frame, updated in place
  readonly result: LiveResult | null;          // set when phase turns 'dead'; feed outcome to applyPlay
}
export const NO_INPUT: PlayInput = { moveX: 0, moveZ: 0, sprint: false, snap: false, flipPlay: false, throwTo: null, throwPower: 0, throwAway: false, pumpFake: false,
  juke: 0, spin: false, stiffArm: false, hurdle: false, truck: false, dive: false, slide: false, protect: false, switchPlayer: false, tackle: false, swat: false };
