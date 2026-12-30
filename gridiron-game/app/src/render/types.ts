/** Renderer contract. The renderer draws what it is told; it never decides football.
 *  Field space, in yards: x = 0..53.333 across, z = 0..120 long (0-10 and 110-120 are end zones), y = up. 1 unit = 1 yard. */
export type Anim = 'idle'|'stance'|'walk'|'jog'|'sprint'|'backpedal'|'throw'|'catch'|'block'|'tackle'|'hit'|'fall'|'getup'|'kick'|'punt'|'celebrate'|'slide'|'dive';
export interface TeamLook { name: string; primary: string; secondary: string; numberColor: string }
export interface PlayerView { id: string; team: 0 | 1; number: string; x: number; z: number; heading: number; // radians, 0 faces +z
  speed: number; anim: Anim; build?: 'light' | 'medium' | 'heavy' }
/** `rest`: standing on a kicking tee, or on the turf under a holder's hand. `tumble`: end over end, as a place kick flies. */
export interface BallView { x: number; y: number; z: number; heldBy?: string; rest?: 'tee' | 'hold'; tumble?: boolean }
export type CameraMode = 'behind' | 'broadcast' | 'high';
export interface FrameStats { fps: number; low1pct: number; drawCalls: number; triangles: number; pixelRatio: number }
export interface Renderer {
  setTeams(home: TeamLook, away: TeamLook): void;
  setPlayers(players: PlayerView[]): void;                       // call every frame; same ids keep their model
  setBall(ball: BallView | null): void;
  setControlled(id: string | null): void;                        // ring under the user's player
  setLines(losZ: number | null, firstDownZ: number | null): void; // scrimmage and first-down lines on the turf
  setTargets(t: { id: string; label: string; open: number }[]): void; // button badges over receivers; open 0..1
  // reverse: 'behind' looks toward -z, for a man returning a kick. `live`: the play is on, so a change of direction swings round
  // instead of cutting. `kick`: rise with a kicked ball and follow it down the field.
  setCamera(mode: CameraMode, focus: { x: number; z: number }, reverse?: boolean, live?: boolean, kick?: boolean): void;
  warm(): void;                                                  // call once after setTeams: prepares everything a play can show
  render(dtSec: number): void; resize(): void; stats(): FrameStats; dispose(): void;
}
