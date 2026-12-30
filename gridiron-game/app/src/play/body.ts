/** One person on the field: what his ratings let him do, and how he gets from here to there. */
import type { Player } from '../sim/types';
import type { PlayerView } from '../render/types';

export const TICK = 1 / 60;
export const WIDTH = 53.333;
export const CENTRE = WIDTH / 2;
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** Usual speed/quickness of each position: the yardstick for how athletic a whole side is today. */
const LEGS: Record<string, number> = { QB: 70, RB: 86, FB: 77, WR: 87, TE: 77, OT: 59, OG: 58, C: 57, DE: 77, DT: 63, OLB: 81, ILB: 79, CB: 89, FS: 87, SS: 85 };
export const athleticism = (players: Player[]): number =>
  players.reduce((sum, p) => sum + (p.r.speed + p.r.accel + p.r.agility) / 3 - (LEGS[p.position] ?? 70), 0) / players.length;
const PHYSICAL = ['speed', 'accel', 'agility', 'strength', 'pass_block', 'run_block', 'block_shed', 'tackle', 'break_tackle', 'carry'] as const;
/** A side that is better all round wins more, but not overwhelmingly: most of its shared physical edge is taken off.
 *  Differences between team mates are left whole. */
const DAMP = 0.76;
const SKILL = ['catch', 'route', 'man_cov', 'zone_cov'] as const;

export type Job = 'qb' | 'back' | 'route' | 'block' | 'rush' | 'man' | 'zone';

export class Body {
  x = 0; z = 0; vx = 0; vz = 0; heading = 0;
  top = 8; acc = 10; lat = 14;
  readonly radius: number; readonly mass: number;
  job: Job = 'block';
  slot = '';
  react = 0.25;            // seconds before he acts on what he sees
  busy = 0;                // seconds he cannot steer (stumbling, lunging, beaten)
  down = false;
  angle = 1;               // how well he judges a pursuit angle today (1 = dead on)
  eng: Body | null = null; // locked in a block
  engTime = 0;
  free = 0;                // seconds during which he cannot be (or make) a block
  tackleCd = 0;
  bite = 0;                // fooled by a pump fake or a fake handoff
  anim: PlayerView['anim'] = 'stance';
  animT = 0;               // how long a special animation still shows
  // assignment
  mark: Body | null = null;                  // man to cover, or man to block
  ax = 0; az = 0;                            // zone spot, pass-set spot or alignment
  readonly path = new Float64Array(8);       // route waypoints (x,z)
  npath = 0; wp = 0; settle = false; deep = false;
  moved = false;           // tip attempt already made on this pass
  readonly view: PlayerView;
  r!: Player['r'];         // what he plays with in this snap

  constructor(readonly p: Player, readonly off: boolean, team: 0 | 1) {
    const heavy = p.position === 'OT' || p.position === 'OG' || p.position === 'C' || p.position === 'DT' || p.position === 'DE';
    const light = p.position === 'WR' || p.position === 'CB' || p.position === 'FS' || p.position === 'SS';
    this.radius = heavy ? 0.48 : light ? 0.36 : 0.42;
    this.mass = heavy ? 1.5 : light ? 0.9 : 1.1;
    this.view = { id: p.id, team, number: p.number, x: 0, z: 0, heading: 0, speed: 0, anim: 'stance', build: heavy ? 'heavy' : light ? 'light' : 'medium' };
  }

  /** Sets his legs and strength, given how far his whole side is above or below the usual. */
  rate(side: number): void {
    const r = { ...this.p.r };
    for (const k of PHYSICAL) r[k] = clamp(r[k] - side * DAMP, 20, 99);
    for (const k of SKILL) r[k] = clamp(r[k] - side * 0.2, 20, 99);
    this.r = r;
    this.top = 6.9 + (r.speed - 50) * 0.053;
    this.acc = 7 + (r.accel - 50) * 0.14;
    this.lat = 9 + (r.agility - 50) * 0.2;
  }

  get speed(): number { return Math.sqrt(this.vx * this.vx + this.vz * this.vz); }
  dist(o: { x: number; z: number }): number { const dx = o.x - this.x, dz = o.z - this.z; return Math.sqrt(dx * dx + dz * dz); }

  /** Chase the wanted velocity. Speeding up gets harder near top speed, and turning is limited, so fast men turn wide. */
  drive(wx: number, wz: number, dt: number): void {
    const v = this.speed, ex = wx - this.vx, ez = wz - this.vz;
    if (v < 1.5) {
      const e = Math.sqrt(ex * ex + ez * ez);
      if (e > 1e-9) { const k = Math.min(1, this.acc * dt / e); this.vx += ex * k; this.vz += ez * k; }
      return;
    }
    const ux = this.vx / v, uz = this.vz / v;
    let along = ex * ux + ez * uz, side = ex * -uz + ez * ux;
    along = clamp(along, -this.acc * 1.8 * dt, this.acc * Math.max(0.2, 1 - 0.65 * v / this.top) * dt);
    side = clamp(side, -this.lat * dt, this.lat * dt);
    this.vx += ux * along - uz * side; this.vz += uz * along + ux * side;
  }

  /** Run toward a spot; `arrive` > 0 slows him into it. */
  seek(tx: number, tz: number, speed: number, dt: number, arrive = 0): number {
    const dx = tx - this.x, dz = tz - this.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.05) { this.drive(0, 0, dt); return d; }
    const s = arrive > 0 ? Math.min(speed, d * arrive) : speed;
    this.drive(dx / d * s, dz / d * s, dt);
    return d;
  }

  turnTo(angle: number, dt: number): void {
    let d = (angle - this.heading) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.heading += d * Math.min(1, dt * 12);
  }
  face(x: number, z: number, dt: number): void { this.turnTo(Math.atan2(x - this.x, z - this.z), dt); }
  act(a: PlayerView['anim'], seconds: number): void { this.anim = a; this.animT = seconds; }
}
