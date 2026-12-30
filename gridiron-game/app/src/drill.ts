import type { PadState } from './input/types';
import type { Anim, BallView, PlayerView } from './render/types';

/** Stage 1 drill: you carry the ball, ten blockers, eleven chasers. Only here to test feel and speed; real play comes from sim/. */
interface Man extends PlayerView { vx: number; vz: number; top: number; busy: number; mark: number; drift: number }
const OFF: [number, number, PlayerView['build'], string][] = [[0, -6, 'medium', '26'], [-3.2, -.9, 'heavy', '68'], [-1.6, -.9, 'heavy', '69'], [0, -.9, 'heavy', '61'], [1.6, -.9, 'heavy', '66'], [3.2, -.9, 'heavy', '65'], [5, -.9, 'medium', '88'], [-19, -.9, 'light', '11'], [18, -1.6, 'light', '14'], [-9, -1.6, 'light', '80'], [1.8, -3.8, 'medium', '10']];
const DEF: [number, number, PlayerView['build'], string][] = [[-4.4, 1.1, 'heavy', '92'], [-1.2, 1.1, 'heavy', '97'], [1.4, 1.1, 'heavy', '95'], [4.6, 1.1, 'heavy', '91'], [-5, 5, 'medium', '51'], [0, 5, 'medium', '54'], [5, 5, 'medium', '50'], [-19, 6, 'light', '24'], [18, 6, 'light', '21'], [-7, 13, 'light', '31'], [8, 13, 'light', '35']];
const CX = 53.333 / 2, LOS = 45;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Drill {
  men: Man[] = []; ball: BallView = { x: CX, y: 1, z: LOS }; call = ''; tds = 0; tackles = 0;
  private over = 0; private shed = 0;
  constructor() { this.reset(); }
  get me(): Man { return this.men[0]!; }
  reset() {
    this.over = 0; this.shed = 0; this.call = '';
    const mk = (team: 0 | 1) => ([dx, dz, build, number]: (typeof OFF)[number], i: number): Man => ({ id: `${team}-${i}`, team, number, build, x: CX + dx, z: LOS + dz, heading: team ? Math.PI : 0, speed: 0, anim: 'stance', vx: 0, vz: 0,
      top: build === 'heavy' ? 5.6 : build === 'medium' ? 7.5 : 8.3, busy: 0, mark: i, drift: i * 1.7 });
    this.men = [...OFF.map(mk(0)), ...DEF.map(mk(1))];
    this.me.anim = 'idle';
  }
  private act(m: Man, a: Anim, s: number) { m.anim = a; m.busy = s; }
  /** busyMode keeps everybody moving, for the speed test. */
  step(dt: number, p: PadState, busyMode: boolean) {
    const me = this.me;
    if (this.over > 0) { this.over -= dt; for (const m of this.men) this.coast(m, dt); if (this.over <= 0) this.reset(); this.hold(); return; }
    // you: the camera looks up the field (+z), where screen-right is -x
    let dx = -p.left.x, dz = -p.left.y;
    if (busyMode && Math.hypot(dx, dz) < .1) { me.drift += dt; dx = Math.sin(me.drift * .9); dz = Math.cos(me.drift * .55); }
    const push = Math.min(1, Math.hypot(dx, dz)), sprint = p.held.r2 || busyMode;
    if (me.busy > 0) { me.busy -= dt; this.coast(me, dt, me.anim === 'dive' ? .985 : .9); }
    else if (p.pressed.cross) { const h = me.heading; me.vx = Math.sin(h) * 8; me.vz = Math.cos(h) * 8; this.act(me, 'dive', .9); }
    else if (p.pressed.circle) { const h = me.heading + Math.PI / 2; me.vx += Math.sin(h) * 6; me.vz += Math.cos(h) * 6; this.shed = .5; this.act(me, 'hit', .3); }
    else if (p.pressed.square) { this.shed = .6; this.act(me, 'block', .45); }
    else if (p.pressed.triangle) this.act(me, 'celebrate', 1.2);
    else this.steer(me, dx, dz, push * (sprint ? 9.2 : 6), dt, 34);
    this.shed -= dt;
    me.x = clamp(me.x, .4, 52.9);
    const live = busyMode || Math.hypot(me.vx, me.vz) > 1 || me.z > LOS - 4;
    for (const m of this.men) {
      if (m === me) continue;
      if (m.busy > 0) { m.busy -= dt; this.coast(m, dt); continue; }
      if (!live) { m.speed = 0; m.anim = 'stance'; continue; }
      if (m.team === 1) {
        const lead = .25, tx = me.x + me.vx * lead - m.x, tz = me.z + me.vz * lead - m.z, d = Math.hypot(tx, tz) || 1;
        const near = this.men.find(o => o.team === 0 && o !== me && o.busy <= 0 && Math.hypot(o.x - m.x, o.z - m.z) < 1.05);
        if (near && d > 2.2) { const a = Math.atan2(near.x - m.x, near.z - m.z); m.heading = a; near.heading = a + Math.PI; m.drift += dt; const slip = Math.sin(m.drift * 3 + m.mark) * .8; m.vx = near.vx = Math.cos(a) * slip; m.vz = near.vz = -Math.sin(a) * slip; m.x += m.vx * dt; m.z += m.vz * dt; m.speed = near.speed = Math.abs(slip); m.anim = near.anim = 'block'; if (m.drift % 4 < dt) this.act(near, 'fall', 1.4); continue; }
        this.steer(m, tx / d, tz / d, m.top, dt, 22);
        if (Math.hypot(me.x - m.x, me.z - m.z) < .95) {
          if (busyMode || this.shed > 0) { this.act(m, 'fall', 1.6); continue; }
          this.act(m, 'tackle', 1.6); this.act(me, 'fall', 2.4); this.tackles++; this.call = `Tackled: ${Math.round(me.z - LOS)} yards`; this.over = 2.4; break;
        }
      } else {
        const foe = this.men[11 + m.mark % 11]!, gx = (foe.x + me.x * .3) / 1.3 - m.x, gz = foe.z - .8 - m.z, d = Math.hypot(gx, gz) || 1;
        this.steer(m, gx / d, gz / d, Math.min(m.top, d * 3), dt, 18);
      }
      m.x = clamp(m.x, .4, 52.9); m.z = clamp(m.z, 1, 119);
    }
    this.separate();
    if (me.z > 110 && this.over <= 0) { if (busyMode) { me.z = 20; } else { this.tds++; this.call = 'Touchdown'; me.vx = me.vz = 0; this.act(me, 'celebrate', 3); this.over = 3; } }
    if (me.z < 1) me.z = 1;
    this.hold();
  }
  private hold() { this.ball = { x: this.me.x, y: 1.1, z: this.me.z, heldBy: this.me.id }; }
  private coast(m: Man, dt: number, keep = .9) { const f = Math.pow(keep, dt * 60); m.vx *= f; m.vz *= f; m.x += m.vx * dt; m.z += m.vz * dt; m.speed = Math.hypot(m.vx, m.vz); }
  private steer(m: Man, dx: number, dz: number, want: number, dt: number, accel: number) {
    const l = Math.hypot(dx, dz) || 1, ex = dx / l * want - m.vx, ez = dz / l * want - m.vz, e = Math.hypot(ex, ez) || 1, a = Math.min(e, accel * dt);
    m.vx += ex / e * a; m.vz += ez / e * a; m.x += m.vx * dt; m.z += m.vz * dt; m.speed = Math.hypot(m.vx, m.vz);
    if (m.speed > .4) { const t = Math.atan2(m.vx, m.vz); let d = (t - m.heading) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; m.heading += d * Math.min(1, dt * 12); }
    m.anim = m.speed < .3 ? 'idle' : m.speed < 2.4 ? 'walk' : m.speed < 6.4 ? 'jog' : 'sprint';
  }
  private separate() {
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { const a = this.men[i]!, b = this.men[j]!, x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); if (d < .8 && d > .001) { const k = (.8 - d) / 2 / d; a.x -= x * k; a.z -= z * k; b.x += x * k; b.z += z * k; } }
  }
}
