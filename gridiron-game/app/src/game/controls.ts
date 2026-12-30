/** Turns controller state into football intent. The only place that knows which button does what. */
import type { Button, PadState } from '../input/types';
import { NO_INPUT, type LiveView, type PlayInput } from '../play/types';

export const THROW_BUTTONS: Button[] = ['cross', 'circle', 'square', 'triangle', 'r1'];
export const THROW_LABELS = ['✕', '○', '□', '△', 'R1'];
const LOB_MS = 90, BULLET_MS = 380; // tap = lob, hold = bullet
const FLICK = 0.6;

export type Mode = 'presnap' | 'pass' | 'run' | 'watch';
export const modeOf = (v: LiveView): Mode => v.phase === 'presnap' ? 'presnap' : v.phase === 'dead' ? 'watch'
  : v.controlled !== null && v.controlled === v.carrier ? (v.receivers.length ? 'pass' : 'run') : 'watch';

export class Controls {
  private out: PlayInput = { ...NO_INPUT };
  private armed = new Set<Button>(); // pressed during this pass phase, so the button that snapped the ball cannot also throw it
  private mode: Mode = 'watch';
  private flicked = false;

  /** The camera looks up the field (+z), so screen-right is -x. */
  read(p: PadState, v: LiveView, carrierIsQb: boolean): PlayInput {
    const o = Object.assign(this.out, NO_INPUT), mode = modeOf(v);
    if (mode !== this.mode) { this.armed.clear(); this.mode = mode; }
    o.moveX = -p.left.x; o.moveZ = -p.left.y;
    o.sprint = p.held.r2;
    if (mode === 'presnap') { o.snap = p.pressed.cross; return o; }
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
      const { x, y } = p.right, out = Math.hypot(x, y) > FLICK;
      if (out && !this.flicked) { if (Math.abs(x) >= Math.abs(y)) o.juke = x > 0 ? -1 : 1; else if (y < 0) o.truck = true; else o.spin = true; }
      this.flicked = out;
    }
    return o;
  }
}
