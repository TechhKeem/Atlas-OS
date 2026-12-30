/** A CPU quarterback and runner that sees only what the view shows. */
import type { PlayerView } from '../render/types';
import { NO_INPUT, type LivePlay, type LiveView, type PlayInput } from './types';

const outputs = new WeakMap<LivePlay, PlayInput & { movedAt: number; qbId: string }>();
const WIDTH = 53.333;
/** headings to weigh, as angles from straight ahead */
const ANGLES = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.9, -1.9];

function find(view: LiveView, id: string | null): PlayerView | null {
  if (id) for (const p of view.players) if (p.id === id) return p;
  return null;
}

export function autopilot(play: LivePlay): PlayInput {
  let o = outputs.get(play);
  if (!o) outputs.set(play, (o = { ...NO_INPUT, movedAt: -9, qbId: '' }));
  const view = play.view;
  o.moveX = 0; o.moveZ = 0; o.sprint = false; o.snap = false; o.throwTo = null; o.throwPower = 0; o.throwAway = false;
  o.pumpFake = false; o.juke = 0; o.spin = false; o.stiffArm = false; o.hurdle = false; o.truck = false; o.dive = false; o.slide = false; o.protect = false;
  if (view.phase === 'presnap') { o.snap = true; o.movedAt = -9; o.qbId = view.carrier ?? ''; return o; }
  if (view.phase === 'dead') return o;
  const me = find(view, view.carrier);
  if (!me) return o;
  if (view.receivers.length) { o.qbId = me.id; quarterback(view, me, o); }
  else run(view, me, o);
  return o;
}

function quarterback(view: LiveView, me: PlayerView, o: PlayInput): void {
  const t = view.elapsed;
  let near = 99, nx = 0, nz = 0;
  for (const p of view.players) {
    if (p.team === me.team || p.anim === 'block' || p.anim === 'fall') continue;
    const d = Math.hypot(p.x - me.x, p.z - me.z);
    if (d < near) { near = d; nx = p.x; nz = p.z; }
  }
  if (t < 2.3 && !(t > 1.4 && near < 2.6)) return;
  let best = -1, score = 0, open = 0;
  for (let i = 0; i < view.receivers.length; i++) {
    const r = view.receivers[i]!;
    const who = find(view, r.id)!;
    // where he will be when it gets there, not where he is now
    const air = r.z + Math.cos(who.heading) * who.speed * 0.6 - view.losZ;
    if (air < -1 && t < 2.4) continue;
    // early reads count for a little more; a throw past the sticks counts for more, a bomb for less
    const s = r.open + (air + 3 >= view.firstDownZ - view.losZ ? 0.12 : 0) - i * 0.02 - Math.max(0, air - 4) * 0.065 - Math.max(0, air - 12) * 0.12;
    if (best < 0 || s > score) { best = i; score = s; open = r.open; }
  }
  // he does not feel a man coming from behind until he is on him
  const pressed = near < 2.6;
  const need = Math.max(0.32, 0.95 - (t - 2.3) * 0.45);
  if (best >= 0 && (open >= need || (pressed && open > 0.18))) {
    const r = view.receivers[best]!;
    const dist = Math.hypot(r.x - me.x, r.z - me.z);
    o.throwTo = best;
    o.throwPower = dist > 25 ? 0.3 : r.open < 0.55 ? 0.85 : 0.6;
    return;
  }
  // a free man closing from a few yards with nobody to throw to: get rid of it
  if ((pressed && t > 1.3) || (near < 3 && t > 2.7) || t > 3.8) {
    if (pressed && near < 1.5 && t < 1.6) { flee(me, nx, nz, o); return; }
    o.throwAway = true;
    return;
  }
  if (near < 3) flee(me, nx, nz, o);
}

/** Step away from the nearest rusher and up in the pocket. */
function flee(me: PlayerView, nx: number, nz: number, o: PlayInput): void {
  const dx = me.x - nx, dz = me.z - nz, d = Math.hypot(dx, dz) || 1;
  o.moveX = (dx / d) * 0.6;
  o.moveZ = (dz / d) * 0.3 + 0.25;
}

function run(view: LiveView, me: PlayerView, o: PlayInput & { movedAt: number; qbId: string }): void {
  // if my side did not snap it, I am returning a turnover toward -z
  const up = me.team === view.offTeam ? 1 : -1;
  o.sprint = true;
  const past = (me.z - view.losZ) * up;
  const was = Math.atan2(Math.sin(me.heading), Math.cos(me.heading) * up); // my heading, 0 = goal-ward
  let bestA = 0, bestS = -1e9;
  for (const a of ANGLES) {
    const dx = Math.sin(a), dz = Math.cos(a) * up;
    let s = Math.cos(a) * 3 - Math.abs(a - Math.max(-1.6, Math.min(1.6, was))) * 0.35;
    for (const p of view.players) {
      if (p.team === me.team || p.anim === 'fall') continue;
      // how close does this line bring me to where he is heading
      const px = p.x + Math.sin(p.heading) * p.speed * 0.25 - me.x, pz = p.z + Math.cos(p.heading) * p.speed * 0.25 - me.z;
      const along = px * dx + pz * dz;
      if (along < -0.5 || along > 10) continue;
      const across = Math.abs(px * dz - pz * dx);
      const room = 0.9 + along * 0.3;
      if (across < room) s -= (1 - across / room) * (p.anim === 'block' ? 2.2 : 4.5) * (1 - along / 12);
    }
    const x = me.x + dx * 4;
    if (x < 1.5 || x > WIDTH - 1.5) s -= 2.5;
    if (s > bestS) { bestS = s; bestA = a; }
  }
  o.moveX = Math.sin(bestA);
  o.moveZ = Math.cos(bestA) * up;

  let threat: PlayerView | null = null, near = 99;
  for (const p of view.players) {
    if (p.team === me.team || p.anim === 'fall' || p.anim === 'block') continue;
    const d = Math.hypot(p.x - me.x, p.z - me.z);
    if (d < near) { near = d; threat = p; }
  }
  if (!threat) return;
  const ahead = (threat.z - me.z) * up;
  const goal = up > 0 ? 110 - me.z : me.z - 10;
  // a passer running for his life gets down before he is hit
  if (me.id === o.qbId && past > 4 && near < 2.6 && ahead > -1) { o.slide = true; return; }
  if (goal < 1.8 && near < 2.5) { o.dive = true; return; }
  if (view.elapsed - o.movedAt < 1.6 || near > 1.9 || ahead < -0.3) { o.protect = near < 1.5; return; }
  o.movedAt = view.elapsed;
  const side = Math.abs(threat.x - me.x);
  if (ahead < 0.6) o.stiffArm = true;
  else if (threat.anim === 'dive') o.hurdle = true;
  else if (side > 0.45) o.juke = threat.x > me.x ? -1 : 1;
  else if (me.build !== 'light') o.truck = true;
  else o.spin = true;
}
