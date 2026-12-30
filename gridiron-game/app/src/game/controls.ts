/** Turns controller state into football intent. The only place that knows which button does what. */
import type { Button, PadState } from '../input/types';
import type { LiveView } from '../play/types';
import type { KickInput, KickView } from '../play/kick-types';
import { NO_KICK_INPUT } from '../play/kick';

export const THROW_BUTTONS: Button[] = ['cross', 'circle', 'square', 'triangle', 'r1'];
export const THROW_LABELS = ['✕', '○', '□', '△', 'R1'];
const LOB_MS = 90, BULLET_MS = 380; // tap = lob, hold = bullet
const FLICK = 0.6;

export type Mode = 'presnap' | 'align' | 'pass' | 'run' | 'defence' | 'kick' | 'receive' | 'watch';
export const isKick = (v: LiveView): v is KickView => 'meter' in v;
/** What the buttons mean now. `me` is the person's team number in the view. */
export function modeOf(v: LiveView, me: 0 | 1 = 0): Mode {
  if (v.phase === 'dead') return 'watch';
  const mine = (v.offTeam ?? 0) === me;
  if (v.controlled !== null && v.controlled === v.carrier && v.phase === 'live' && !(isKick(v) && mine)) return v.receivers.length ? 'pass' : 'run';
  if (isKick(v)) {
    if (mine) {
      if (v.meter.stage !== 'done') return 'kick';
      // nothing to do until the ball is on its way, or, on a kick at the posts, until the other team has it
      const holder = v.players.find((p) => p.id === v.ball?.heldBy);
      return holder ? (holder.team !== me ? 'defence' : 'watch') : v.kind === 'field_goal' || v.kind === 'extra_point' ? 'watch' : 'defence';
    }
    return v.kind === 'punt' || v.kind === 'kickoff' ? 'receive' : 'defence';
  }
  if (!mine) return v.phase === 'presnap' ? 'align' : 'defence';
  if (v.phase === 'presnap') return 'presnap';
  const holder = v.carrier === null ? undefined : v.players.find((p) => p.id === v.carrier);
  return v.controlled !== null && holder && holder.team !== me ? 'defence' : 'watch'; // chasing down a takeaway
}

export class Controls {
  private out: KickInput = { ...NO_KICK_INPUT };
  private armed = new Set<Button>(); // pressed during this pass phase, so the button that snapped the ball cannot also throw it
  private mode: Mode = 'watch';
  private flicked = false;
  private way: 1 | -1 = 1; private held: { x: number; y: number } | null = null;

  /** Which way "up" on the stick points. When the camera turns round mid-run, a stick already held keeps its meaning until it is let go or swung. */
  private direction(p: PadState, reverse: boolean): 1 | -1 {
    const want = reverse ? -1 : 1, { x, y } = p.left, size = Math.hypot(x, y);
    // waiting under a kick the stick moves nobody, so there is nothing to keep
    if (want === this.way || this.mode === 'receive') { this.way = want; this.held = null; return want; }
    if (size > 0.3) {
      this.held ??= { x: x / size, y: y / size };
      if (this.held.x * x + this.held.y * y > 0.6 * size) return this.way;
    }
    this.held = null; this.way = want;
    return want;
  }

  /** The camera looks up the field (+z), so screen-right is -x; `reverse` is the camera at the other end. */
  read(p: PadState, v: LiveView, carrierIsQb: boolean, me: 0 | 1 = 0, reverse = false): KickInput {
    const o = Object.assign(this.out, NO_KICK_INPUT), mode = modeOf(v, me), way = this.direction(p, reverse);
    if (mode !== this.mode) { this.armed.clear(); this.mode = mode; }
    o.moveX = -p.left.x * way; o.moveZ = -p.left.y * way;
    o.sprint = p.held.r2;
    const { x, y } = p.right, out = Math.hypot(x, y) > FLICK, flick = out && !this.flicked, side = Math.abs(x) >= Math.abs(y);
    this.flicked = out;
    if (mode === 'presnap') { o.snap = p.pressed.cross; o.flipPlay = p.pressed.square; return o; }
    if (mode === 'align') { o.switchPlayer = p.pressed.circle; o.flipPlay = p.pressed.square; return o; }
    if (mode === 'kick') { const a = Math.abs(p.right.x) > Math.abs(p.left.x) ? p.right.x : p.left.x; o.aimX = -a * way; o.kick = p.pressed.cross; return o; }
    if (mode === 'receive') { o.fairCatch = p.pressed.triangle; return o; }
    if (mode === 'defence') {
      o.switchPlayer = p.pressed.circle; o.dive = p.pressed.square; o.tackle = p.pressed.cross; o.swat = p.pressed.triangle;
      if (flick) { if (side) o.spin = true; else o.stiffArm = true; } // ways past a blocker
      return o;
    }
    if (mode === 'pass') {
      o.pumpFake = p.pressed.l2; o.throwAway = p.pressed.r3;
      THROW_BUTTONS.forEach((b, i) => {
        if (p.pressed[b]) this.armed.add(b);
        if (p.released[b] && this.armed.delete(b) && i < v.receivers.length && o.throwTo === null) {
          o.throwTo = i; o.throwPower = Math.min(1, Math.max(0, (p.heldMs[b] - LOB_MS) / (BULLET_MS - LOB_MS)));
        }
      });
      return o;
    }
    if (mode === 'run') {
      if (p.pressed.cross) { if (carrierIsQb) o.slide = true; else o.dive = true; }
      o.spin = p.pressed.circle; o.stiffArm = p.pressed.square; o.hurdle = p.pressed.triangle; o.protect = p.held.r1;
      if (flick) { if (side) o.juke = (x > 0) === !reverse ? -1 : 1; else if (y < 0) o.truck = true; else o.spin = true; }
    }
    return o;
  }
}
