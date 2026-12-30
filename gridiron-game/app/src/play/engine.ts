/** One snap, played out tick by tick. Nothing is decided in advance: the result is whatever happens to these 22 bodies.
 *  The offence attacks +z. Nothing in the per-tick path allocates. */
import type { Detail } from '../sim/playmodel';
import { makeRng, type Rng } from '../sim/rng';
import type { Penalty, PlayOutcome, Turnover } from '../sim/rules';
import { autopilot } from './autopilot';
import { athleticism, Body, CENTRE, clamp, TICK, WIDTH } from './body';
import { buildDefence, buildOffence, isBack, isShaped } from './setup';
import { diveSide, OFF_FORMATIONS } from './playbook';
import { NO_INPUT, type LivePlay, type LiveResult, type LiveSetup, type LiveView, type PlayInput, type Target } from './types';

const HIST = 64;
const G = 10.72; // yards per second per second
const OL_SLOTS = new Set(['LT', 'LG', 'C', 'RG', 'RT']);
/** When the ball is handed over, and how far to the side of the snap the hole is. */
// the sets the run blocking was first tuned on
const FIRST_SETS = new Set(['I-Form', 'Singleback Ace', 'Singleback Trips', 'Shotgun Spread 2x2', 'Shotgun Trips', 'Shotgun Bunch', 'Shotgun Tight', 'Shotgun Empty', 'Pistol', 'Goal Line']);
const RUNS: Record<string, { mesh: number; hole: number }> = {
  'Inside Zone': { mesh: 0.7, hole: 1.2 }, 'Outside Zone': { mesh: 0.75, hole: 6.5 }, Power: { mesh: 0.8, hole: 3.8 },
  Counter: { mesh: 0.95, hole: 3.6 }, Draw: { mesh: 1.15, hole: 0.8 }, Toss: { mesh: 0.4, hole: 9 },
  'QB Sneak': { mesh: 9, hole: 0.5 }, 'Read Option': { mesh: 0.75, hole: 2.5 },
  'FB Dive': { mesh: 0.4, hole: 1 }, Sweep: { mesh: 0.3, hole: 8 }, 'QB Power': { mesh: 0.6, hole: 3.6 },
};
/** Newer fronts that are still four even men, whom the line can sort out on its own. */
const EVEN = new Set(['4-4', '4-3 Under']);
/** A man walking to his new spot after a flip. */
interface Shift { b: Body; x: number; z: number; tx: number; tz: number; delay: number; dur: number; bow: number; t: number }
/** Flags, per snap unless said otherwise: about a dozen a game for the two teams together. */
const FOUL = {
  falseStart: 0.012, offside: 0.0085,
  hold: 0.042,        // a beaten blocker grabs instead of letting go
  defHold: 0.008,     // a man defender hanging on to his receiver as the ball leaves
  passInt: 0.13,      // the ball falls with a defender all over the receiver
  offPassInt: 0.014,   // a catch with a defender right there
  faceMask: 0.0042,    // per tackle
};
/** Where the spy waits (deep, and off to one side), when he goes, and how hard: he is a check on the run, not a wall. */
const SPY = { depth: 12, wide: 8, go: -2, pace: 0.75 };
/** A body on the turf, or still picking himself up: nobody to switch to. */
const grounded = (b: Body): boolean => b.down || (b.busy > 0 && (b.anim === 'fall' || b.anim === 'dive' || b.anim === 'getup')) || (b.anim === 'getup' && b.animT > 0);
type Move = 'none' | 'juke' | 'spin' | 'stiff' | 'truck' | 'hurdle' | 'dive' | 'slide';

/** Seconds until a man at full speed can reach a runner who keeps going the way he is; a long time if he never will. */
function meet(b: Body, car: Body): number {
  const dx = car.x - b.x, dz = car.z - b.z, a = car.vx * car.vx + car.vz * car.vz - b.top * b.top, h = dx * car.vx + dz * car.vz, c = dx * dx + dz * dz;
  if (Math.abs(a) < 0.01) return h < 0 ? -c / (2 * h) : 9;
  const q = h * h - a * c;
  if (q < 0) return 9;
  const r = Math.sqrt(q), t1 = (-h - r) / a, t2 = (-h + r) / a, lo = Math.min(t1, t2), hi = Math.max(t1, t2);
  return lo > 0 ? lo : hi > 0 ? hi : 9;
}

export class Engine implements LivePlay {
  readonly view: LiveView;
  result: LiveResult | null = null;
  private readonly rng: Rng;
  private readonly off: Body[];
  private readonly def: Body[];
  private readonly all: Body[];
  private readonly qb: Body;
  private readonly back: Body | null;
  private holdUp = 0.23;               // how fast a run block gives way; a little slower in the sets with more men in close
  private readonly sweeping: boolean;
  private readonly fooled: number;     // with nobody behind the passer they all play pass first, and are late to his run
  private readonly keeper: boolean;   // the man who takes the snap runs it himself, on purpose
  private shaped = false;
  private shifts: Shift[] = [];
  private wantSnap = false;
  private readonly walked = new Set<Body>(); // defenders the person has put somewhere
  private readonly center: Body;
  private readonly losZ: number;
  private readonly hist = new Float32Array(11 * HIST * 4);
  private tick = 0;
  private acc = 0;
  private elapsed = 0;
  private waited = 0;
  private deadFor = 0;
  private readonly cmd: PlayInput = { ...NO_INPUT };

  private mode: 'held' | 'pitch' | 'flight' | 'loose' = 'held';
  private carrier: Body | null;
  private controlled: Body | null = null;
  private readonly isRun: boolean;
  private readonly sneak: boolean;
  private hole = CENTRE;
  private side = -1;
  private handedAt = -1;
  private runSince = -1;       // when it became clear the ball is being run
  private returning = false;   // the defence has the ball
  private turnover: 'interception' | 'fumble' | null = null;
  private turnAt = 0;
  private thrown = false;
  private windup = -1;
  private fakeT = 0;
  private qbManual = false;
  private readonly detail: Detail = {};

  // ball in the air or on the ground
  private bx = 0; private by = 1; private bz = 0;
  private sx = 0; private sy = 2; private sz = 0;
  private tx = 0; private ty = 1.3; private tz = 0;
  private flightT = 0; private flightDur = 1; private arc = 0;
  private bvx = 0; private bvz = 0; private bvy = 0;
  private target: Body | null = null;
  private away = false;        // thrown away on purpose
  private throwIdx = 0; private throwPow = 0;
  private swatT = 0;
  private reaching = false;

  // the person on the other side of the ball, and the flags
  private readonly flags: Penalty[] = [];
  private readonly flagRng: Rng;   // its own stream, so that flags do not change what the bodies do
  private readonly snapAt: number; // when the CPU snaps against a person
  private lately: Body[] = []; private switchedAt = -9; // the men the person has just switched away from
  private wrap: Body | null = null; private wrapT = 0; private wrapBonus = 0; private diving = false;
  private jumper: Body | null = null; // switched to while the ball was in the air
  private hindered = false;          // the receiver was hit before the ball got there
  private beatT = 0;
  private moving = false;            // his man is walking about before the snap
  private readonly returnCmd: PlayInput = { ...NO_INPUT };
  private assigned = false;          // five or more are coming, and each blocker has a man of his own
  private hot = false;               // more are coming than can be blocked: the ball has to come out
  private hotAt = 0.55;              // when the quarterback notices
  private spy: Body | null = null;   // watching a quarterback with nobody beside him

  // the carrier's moves
  private move: Move = 'none';
  private moveT = 0;
  private fresh = 1;
  private moveSide = 1;
  private protecting = false;
  private slideZ = 0;

  private readonly targets: Target[] = [];
  private readonly receiverBodies: Body[] = [];
  private readonly pred = { x: 0, z: 0 };
  private readonly reactShift: [number, number]; // offence, defence: difficulty only slows or quickens the CPU's eyes

  constructor(private s: LiveSetup) {
    this.rng = makeRng(s.seed);
    this.flagRng = makeRng((s.seed ^ 0x5f3759df) >>> 0);
    this.snapAt = 1.5 + this.flagRng.next() * 2.5;
    this.losZ = 10 + clamp(s.state.ballOn, 1, 99);
    this.off = buildOffence(s, this.losZ);
    this.def = buildDefence(s, this.losZ, this.off);
    this.all = [...this.off, ...this.def];
    for (const side of [this.off, this.def]) {
      const edge = athleticism(side.map((b) => b.p));
      for (const b of side) b.rate(edge);
    }
    this.qb = this.off.find((b) => b.slot === 'QB')!;
    this.isRun = s.offPlay.kind === 'run';
    this.sneak = s.offPlay.concept === 'QB Sneak';
    const ball = this.isRun && !this.sneak ? s.offPlay.ball ?? 'RB' : 'RB';
    this.keeper = this.isRun && ball === 'QB';
    this.sweeping = this.isRun && s.offPlay.concept === 'Sweep';
    this.fooled = this.keeper && !Object.entries(OFF_FORMATIONS[s.offPlay.formation] ?? {}).some(([slot, [x]]) => isBack(slot) && Math.abs(x) < 6) ? (s.offPlay.concept === 'QB Power' ? 0.3 : 1) : 0;
    if (!FIRST_SETS.has(s.offPlay.formation)) this.holdUp = 0.19;
    this.back = this.off.find((b) => b.slot === ball) ?? null;
    this.center = this.off.find((b) => b.slot === 'C')!;
    this.carrier = this.qb;
    this.qb.anim = 'idle';
    this.aim();
    if (this.isRun && !this.sneak && this.back) this.back.job = 'back';

    const shift = [0.12, 0.05, 0, -0.04][s.difficulty]!;
    this.reactShift = [s.user === 'offence' ? 0 : shift, s.user === 'defence' ? 0 : shift];
    for (const b of this.all) {
      b.react = clamp(0.24 + (75 - b.r.awareness) * 0.004 + this.reactShift[b.off ? 0 : 1] + this.rng.next() * 0.1, 0.1, 0.65);
      // some men take the runner head on, some run to where he was, a few overrun it
      b.angle = clamp(this.rng.normal(0.82, 0.3) + (b.r.awareness - 74) * 0.006, 0.15, 1.5);
    }
    for (const slot of s.offPlay.reads ?? []) {
      const b = this.off.find((q) => q.slot === slot && q.job === 'route');
      if (!b || this.receiverBodies.length >= 5) continue;
      this.receiverBodies.push(b);
      this.targets.push({ id: b.p.id, slot, x: b.x, z: b.z, open: 1 });
    }
    if (s.user === 'offence') this.controlled = this.qb;
    else if (s.user === 'defence') this.controlled = this.def.find((b) => b.slot === 'ILB1') ?? this.def[this.def.length - 1]!;

    this.view = {
      phase: 'presnap', players: this.all.map((b) => b.view), ball: { x: 0, y: 0.2, z: this.losZ }, controlled: null,
      carrier: this.qb.p.id, receivers: [], flipped: !!(s.user === 'defence' ? s.flipDef : s.flip), shifting: false, losZ: this.losZ, offTeam: this.off[0]!.view.team,
      firstDownZ: Math.min(110, this.losZ + s.state.distance), elapsed: 0,
    };
    this.publish();
  }

  step(dtSec: number, input: PlayInput): void {
    const c = this.cmd, mine = this.s.user !== 'none' ? input : NO_INPUT;
    // one-off presses are kept until a tick has used them
    c.moveX = mine.moveX; c.moveZ = mine.moveZ; c.sprint = mine.sprint; c.protect = mine.protect;
    c.snap ||= mine.snap; c.throwAway ||= mine.throwAway; c.pumpFake ||= mine.pumpFake; c.spin ||= mine.spin;
    c.stiffArm ||= mine.stiffArm; c.hurdle ||= mine.hurdle; c.truck ||= mine.truck; c.dive ||= mine.dive; c.slide ||= mine.slide;
    c.flipPlay ||= mine.flipPlay;
    c.switchPlayer ||= mine.switchPlayer; c.tackle ||= mine.tackle; c.swat ||= mine.swat;
    if (mine.juke) c.juke = mine.juke;
    if (mine.throwTo !== null) { c.throwTo = mine.throwTo; c.throwPower = mine.throwPower; }
    this.acc += Math.min(0.25, Math.max(0, dtSec));
    while (this.acc >= TICK - 1e-9) {
      this.acc -= TICK;
      this.advance();
      c.snap = c.throwAway = c.pumpFake = c.spin = c.stiffArm = c.hurdle = c.truck = c.dive = c.slide = c.switchPlayer = c.tackle = c.swat = c.flipPlay = false;
      c.juke = 0; c.throwTo = null;
    }
  }

  private advance(): void {
    if (this.view.phase === 'dead') { this.settleDown(); return; }
    const cpu = this.s.user === 'offence' ? null : autopilot(this);
    const o = cpu ?? this.cmd; // the offence's orders
    if (this.view.phase === 'presnap') {
      this.waited += TICK;
      if (this.cmd.flipPlay && this.s.user !== 'none') this.flipCall();
      if (this.s.user === 'defence') this.lineUp();
      this.shiftOn();
      // a person's snap is remembered while his men are still on the move
      if (this.s.user === 'offence' && o.snap) this.wantSnap = true;
      const go = this.s.user === 'offence' ? this.wantSnap : o.snap && this.waited >= (this.s.user === 'none' ? 0.5 : this.snapAt);
      // the computer waits a moment for a defence on the move, but nobody can hold up the snap by flipping for ever
      if (go && (!this.shifts.length || (this.s.user === 'defence' && this.waited >= this.snapAt + 1.5))) this.snap();
      this.publish();
      return;
    }
    this.tick++;
    this.elapsed += TICK;
    this.record();
    this.timers();
    if (this.mode === 'flight') this.flight();
    else if (this.mode === 'loose') this.loose();
    else if (this.mode === 'pitch') this.pitch();
    if (this.over()) return;
    this.exchange();
    if (this.s.user !== 'none') this.commands();
    if (cpu && this.hot) this.getItOut(cpu);
    this.pickUp();
    this.think(o);
    this.engage();
    this.blocks();
    for (const b of this.all) {
      if (b.down) { b.vx *= 0.9; b.vz *= 0.9; }
      else if (b.busy > 0 && !b.eng) { b.vx *= 0.96; b.vz *= 0.96; }
      const v = b.speed, cap = b.top * 1.03;
      if (v > cap) { b.vx *= cap / v; b.vz *= cap / v; }
      b.x += b.vx * TICK; b.z += b.vz * TICK;
      if (b !== this.carrier) { b.x = clamp(b.x, 0.5, WIDTH - 0.5); b.z = clamp(b.z, 0.5, 119.5); }
    }
    this.separate();
    if (this.over()) return;
    this.lines();
    if (this.over()) return;
    this.lunge();
    if (this.over()) return;
    this.tackles();
    if (this.over()) return;
    // a runner goes on until something stops him; this limit is only a backstop against a stuck play
    if (this.elapsed >= 60 && this.mode === 'held') this.end('tackled', this.carrier?.z ?? this.bz);
    this.publish();
  }

  private over(): boolean { return this.view.phase === 'dead'; }

  /** Which way the run goes: as drawn on the call sheet, to the offence's right (-x), unless flipped. */
  private aim(): void {
    this.side = this.s.flip ? 1 : -1;
    this.hole = CENTRE + this.side * diveSide(this.s.offPlay) * (RUNS[this.s.offPlay.concept ?? ''] ?? RUNS['Inside Zone']!).hole;
  }

  /** The person mirrors his own call before the snap. Both sides are lined up afresh as if it had been called that way,
   *  and the men already on the field take those jobs and walk to those spots. */
  private flipCall(): void {
    const mine = this.s.user === 'offence';
    this.s = mine ? { ...this.s, flip: !this.s.flip } : { ...this.s, flipDef: !this.s.flipDef };
    this.view.flipped = !!(mine ? this.s.flip : this.s.flipDef);
    this.aim();
    const off = buildOffence(this.s, this.losZ);
    const def = buildDefence(this.s, this.losZ, off);
    const same = (list: Body[], b: Body): Body => list.find((q) => q.slot === b.slot)!;
    const moves: Shift[] = [];
    const move = (b: Body, to: Body, delay: number): void => {
      if (Math.abs(to.x - b.x) + Math.abs(to.z - b.z) < 1e-9) { b.vx = b.vz = 0; return; }
      moves.push({ b, x: b.x, z: b.z, tx: to.x, tz: to.z, delay, dur: 0, bow: 0, t: 0 });
    };
    const take = (b: Body, to: Body): void => {
      b.job = to.job; b.ax = to.ax; b.az = to.az; b.deep = to.deep; b.settle = to.settle;
      b.mark = to.mark ? same(this.off, to.mark) : null;
      b.path.set(to.path); b.npath = to.npath; b.wp = 0;
    };
    if (mine) {
      for (const b of this.off) { const to = same(off, b); take(b, to); move(b, to, 0); }
      if (this.isRun && !this.sneak && this.back) this.back.job = 'back';
    }
    for (const b of this.def) {
      const to = same(def, b);
      take(b, to);
      if (!this.walked.has(b) || this.s.defPlay.blitz.includes(b.slot)) move(b, to, mine ? 0.1 + b.react * 0.5 : 0);
    }
    for (const side of [true, false]) {
      const list = moves.filter((h) => h.b.off === side);
      const far = Math.max(0, ...list.map((h) => Math.hypot(h.tx - h.x, h.tz - h.z)));
      for (const h of list) {
        h.dur = clamp(far / 14, 1.5, 2.5);
        h.bow = Math.min(3, Math.abs(h.tx - h.x) / 10) * (side ? -1 : 1); // round the back of his own line, not through it
      }
    }
    this.shifts = moves;
    this.view.shifting = !!moves.length;
  }

  private shiftOn(): void {
    if (!this.shifts.length) return;
    let left = 0;
    for (const h of this.shifts) {
      const b = h.b;
      h.t += TICK;
      const f = clamp((h.t - h.delay) / h.dur, 0, 1);
      const x = f >= 1 ? h.tx : h.x + (h.tx - h.x) * f;
      const z = f >= 1 ? h.tz : clamp(h.z + (h.tz - h.z) * f + h.bow * Math.sin(Math.PI * f), 0.5, 119.5);
      b.vx = (x - b.x) / TICK; b.vz = (z - b.z) / TICK;
      b.x = x; b.z = z;
      if (f >= 1) { b.vx = b.vz = 0; b.heading = b.off ? 0 : Math.PI; continue; }
      if (b.speed > 0.5) b.heading = Math.atan2(b.vx, b.vz);
      this.shifts[left++] = h;
    }
    this.shifts.length = left;
    this.view.shifting = left > 0;
  }

  /** Before the snap the person picks a man and walks him where he likes; over the line at the snap is offside. */
  private lineUp(): void {
    const c = this.cmd;
    if (c.switchPlayer && this.controlled) { // along the defence from left to right as the screen shows it
      const row = [...this.def].sort((p, q) => q.x - p.x || p.z - q.z);
      this.controlled = row[(row.indexOf(this.controlled) + 1) % row.length]!;
    }
    const b = this.controlled!;
    this.moving = !!(c.moveX || c.moveZ);
    if (!this.moving) return;
    this.walked.add(b);
    this.shifts = this.shifts.filter((h) => h.b !== b);
    const v = (c.sprint ? 6 : 4) * TICK;
    b.x = clamp(b.x + c.moveX * v, 1, WIDTH - 1); b.z = clamp(b.z + c.moveZ * v, this.losZ - 1.5, 119);
    for (const q of this.def) { // round his team-mates, not through them
      if (q === b) continue;
      const d = q.dist(b), min = b.radius + q.radius;
      if (d < min && d > 1e-4) { b.x = clamp(q.x + (b.x - q.x) / d * min, 1, WIDTH - 1); b.z = clamp(q.z + (b.z - q.z) / d * min, this.losZ - 1.5, 119); }
    }
    b.heading = Math.PI;
  }

  /** Who blocks whom. The five linemen take the five most dangerous, the inside ones, in order across the line; backs and
   *  tight ends who stayed in take the extras; if there are still too many, the widest man comes free. */
  private protect(): void {
    const rush = this.def.filter((d) => d.job === 'rush').sort((a, b) => Math.abs(a.x - this.qb.x) - Math.abs(b.x - this.qb.x));
    // a plain four-man rush needs no plan; anything with a blitz in it, or five or more, does
    // (the newer fronts always do: their men do not stand where a lineman would find them by himself)
    this.shaped = isShaped(this.s.defPlay.formation);
    if ((!this.shaped || (rush.length === 4 && !this.s.defPlay.blitz.length && EVEN.has(this.s.defPlay.formation))) && rush.length < 5 && (rush.length < 4 || !this.s.defPlay.blitz.length)) return;
    this.assigned = true;
    const five = rush.slice(0, 5).sort((a, b) => a.x - b.x);
    const line = this.off.filter((b) => OL_SLOTS.has(b.slot)).sort((a, b) => a.x - b.x);
    if (five.length === 4) { // the lineman left over is the one whose absence shortens everybody else's trip
      let spare = 0, least = 1e9;
      for (let k = 0; k < 5; k++) {
        const cost = five.reduce((sum, d, i) => sum + Math.abs(d.x - line[i < k ? i : i + 1]!.x), 0);
        if (cost < least) { least = cost; spare = k; }
      }
      line.splice(spare, 1);
    }
    while (line.length > five.length) { // three coming: two more linemen are spare, found the same way
      let spare = 0, least = 1e9;
      for (let k = 0; k < line.length; k++) {
        const cost = five.reduce((sum, d, i) => sum + Math.abs(d.x - line[i < k ? i : i + 1]!.x), 0);
        if (cost < least) { least = cost; spare = k; }
      }
      line.splice(spare, 1);
    }
    five.forEach((d, i) => { line[i]!.mark = d; });
    const help = this.off.filter((b) => b !== this.qb && !OL_SLOTS.has(b.slot) && b.job === 'block');
    for (const d of rush.slice(5)) {
      let best = -1, near = 10;
      for (let i = 0; i < help.length; i++) if (help[i]!.dist(d) < near) { near = help[i]!.dist(d); best = i; }
      if (best < 0) {
        this.hot = true;
        this.hotAt = this.rng.chance(clamp(0.83 + (this.qb.r.awareness - 75) * 0.01, 0.6, 0.95)) ? 0.55 : 1.6; // seen before the snap, or not until it is nearly too late
      }
      else help.splice(best, 1)[0]!.mark = d;
    }
  }

  /** Nobody in the backfield beside the quarterback: a linebacker, or failing him a safety, keeps his eyes on him. */
  private postSpy(): void {
    if (this.off.some((b) => isBack(b.slot) && Math.abs(b.x - this.qb.x) < 6)) return;
    const rank = (d: Body): number => {
      const lb = d.slot.includes('LB');
      if (d.job === 'zone' && !d.deep) return lb ? 0 : 1;
      if (d.job === 'rush') return lb ? 2 : 9;
      if (d.job === 'man') return lb ? 3 : d.slot === 'SS' ? 4 : 9;
      return d.slot === 'SS' ? 5 : 9;
    };
    let best: Body | null = null;
    for (const d of this.def) if (d !== this.controlled && rank(d) < (best ? rank(best) : 9)) best = d;
    this.spy = best;
  }

  private spying(b: Body): void {
    const qb = this.qb;
    // he is on his way somewhere: go and meet him
    if (qb.z > this.losZ - SPY.go) {
      const lead = Math.min(1, b.dist(qb) / b.top) * 0.7;
      b.seek(qb.x + qb.vx * lead, qb.z + qb.vz * lead, b.top * SPY.pace, TICK);
      return;
    }
    b.seek(qb.x + (b.x < qb.x ? -SPY.wide : SPY.wide), this.losZ + SPY.depth, b.top * 0.8, TICK, 3);
  }

  /** A CPU quarterback with a man running free does not wait: the best short man, now. */
  private getItOut(o: PlayInput): void {
    const qb = this.qb;
    if (this.isRun || this.thrown || this.carrier !== qb || this.windup >= 0 || this.elapsed < this.hotAt) return;
    if (this.elapsed < this.hotAt + 0.45 && !this.def.some((d) => d.job === 'rush' && !d.eng && !d.down && d.dist(qb) < 5)) return;
    let best = -1, score = -1e9;
    for (let i = 0; i < this.receiverBodies.length; i++) {
      const r = this.receiverBodies[i]!, air = r.z - this.losZ;
      const s = this.openness(r) - Math.max(0, air - 7) * 0.09;
      if (s > score) { score = s; best = i; }
    }
    if (best < 0) return;
    o.throwTo = best; o.throwPower = 0.7; o.throwAway = false;
  }

  /** A person's man who is coming for the passer is somebody's job: a blocker with nobody to block, or else a back. */
  private pickUp(): void {
    const me = this.controlled;
    if (this.s.user !== 'defence' || !me || me.off || me.job === 'rush' || me.eng || me.down) return;
    if (this.isRun || this.thrown || this.carrier !== this.qb || me.z > this.losZ + 1.5) return;
    if (this.off.some((b) => b.mark === me && !b.down && b.z < me.z + 0.5)) return;
    let best: Body | null = null, bs = 1e9;
    for (const b of this.off) {
      if (b === this.qb || b.eng || b.down || b.busy > 0) continue;
      const back = isBack(b.slot);
      if (b.job !== 'block' && !back) continue;
      const busy = b.mark && b.mark !== me && b.mark.job === 'rush' && !b.mark.down;
      // how far he is from getting in the way
      const q = Math.hypot(b.x - (me.x + this.qb.x) / 2, b.z - (me.z + this.qb.z) / 2) + (busy ? 8 : 0) + (back ? 1 : 0);
      if (q < bs) { bs = q; best = b; }
    }
    if (!best) return;
    best.mark = me; best.job = 'block';
  }

  private flag(p: Penalty): void {
    if (!this.flags.some((q) => q.on === p.on)) this.flags.push(p);
  }

  private snap(): void {
    if (this.flagRng.chance(FOUL.falseStart)) { // dead ball: there is no play
      this.result = { outcome: { type: 'presnap_penalty', yards: 0, penalties: [{ on: 'offense', code: 'false_start', yards: 5, preSnap: true }] }, detail: {} };
      this.view.phase = 'dead';
      return;
    }
    // the play runs on; the offence chooses afterwards
    const mine = this.s.user === 'defence' ? this.controlled : null;
    if ((mine && mine.z < this.losZ) || this.flagRng.chance(FOUL.offside)) this.flag({ on: 'defense', code: 'offside', yards: 5 });
    this.view.phase = 'live';
    this.shifts.length = 0;
    this.view.shifting = false;
    if (!this.isRun) { this.protect(); this.postSpy(); }
    for (const b of this.all) { b.vx = b.vz = 0; b.anim = 'idle'; b.busy = b.off ? 0 : b.react * 0.7; }
    if (this.back?.job === 'back' && this.s.offPlay.concept === 'QB Sneak') this.back.job = 'block';
  }

  private record(): void {
    const k = this.tick % HIST;
    for (let i = 0; i < 11; i++) {
      const b = this.off[i]!, at = (i * HIST + k) * 4;
      this.hist[at] = b.x; this.hist[at + 1] = b.z; this.hist[at + 2] = b.vx; this.hist[at + 3] = b.vz;
    }
  }

  private timers(): void {
    for (const b of this.all) {
      if (b.busy > 0) { b.busy -= TICK; if (b.busy <= 0 && b.anim === 'fall') b.act('getup', 0.3); }
      if (b.free > 0) b.free -= TICK;
      if (b.tackleCd > 0) b.tackleCd -= TICK;
      if (b.bite > 0) b.bite -= TICK;
      if (b.animT > 0) b.animT -= TICK;
    }
    this.fresh = Math.min(1, this.fresh + TICK * 0.28);
    if (this.moveT > 0) { this.moveT -= TICK; if (this.moveT <= 0) this.moveEnds(); }
    if (this.fakeT > 0) this.fakeT -= TICK;
    if (this.swatT > 0) this.swatT -= TICK;
    if (this.beatT > 0) this.beatT -= TICK;
  }

  // ---------------------------------------------------------------- the person, without the ball
  private commands(): void {
    const c = this.cmd;
    if (!this.controlled || this.controlled === this.carrier || this.controlled.off !== this.returning) return;
    if (c.switchPlayer) this.switchMan();
    const b = this.controlled;
    if (grounded(b)) return;
    // held up by a blocker, going for the runner means getting off the block first
    if (b.eng) { if ((c.spin || c.stiffArm || c.dive || c.tackle) && this.beatT <= 0) this.beatBlock(b, b.eng, c.spin); return; }
    if (b.busy > 0 || this.wrapT > 0) return;
    if (c.swat) { this.swatT = 0.45; b.act('catch', 0.45); }
    if (!c.tackle && !c.dive) return;
    const car = this.carrier;
    if (this.mode === 'flight') { // laying a hand on the receiver before the ball is there
      const t = this.target;
      if (t && !b.off && b.dist(t) < 1.4 && this.flightDur - this.flightT > 0.12) {
        this.hindered = true; t.vx *= 0.3; t.vz *= 0.3; b.act('hit', 0.4);
        this.flag(this.interference(Math.round(this.tz - this.losZ)));
      }
      if (!c.dive || this.hindered) return;
    }
    const there = this.mode === 'held' && !!car && car.off !== b.off, d = there ? b.dist(car!) || 1 : 99;
    if (!there && !c.dive) return;
    // committed: he goes now, and if he does not get there he has missed. Nobody near to go for, he lays out the way he is running
    const lead = Math.min(0.25, d / 12), at = d < 9, steer = c.moveX || c.moveZ;
    const dx = at ? car!.x + car!.vx * lead - b.x : steer ? c.moveX : Math.sin(b.heading), dz = at ? car!.z + car!.vz * lead - b.z : steer ? c.moveZ : Math.cos(b.heading), l = Math.sqrt(dx * dx + dz * dz) || 1;
    this.diving = c.dive;
    const go = Math.max(b.speed, 6) + (this.diving ? 3 : 1);
    const square = (Math.sin(b.heading) * dx + Math.cos(b.heading) * dz) / l;
    b.vx = dx / l * go; b.vz = dz / l * go; b.heading = Math.atan2(dx, dz);
    this.wrap = b; this.wrapT = this.diving ? 0.36 : 0.22;
    this.wrapBonus = (this.diving ? -0.06 : d < 1.8 ? 0.08 : 0) + 0.04 * square;
    b.busy = this.wrapT; b.act(this.diving ? 'dive' : 'tackle', this.diving ? 0.6 : 0.4);
  }

  private lunge(): void {
    const b = this.wrap;
    if (!b || this.wrapT <= 0) return;
    this.wrapT -= TICK;
    const car = this.carrier;
    if (car && this.mode === 'held' && car.off !== b.off && this.move !== 'slide' && b.dist(car) < b.radius + car.radius + (this.diving ? 0.65 : 0.5)) {
      this.wrapT = 0;
      const front = car.speed > 1 && (b.x - car.x) * car.vx + (b.z - car.z) * car.vz > 0 ? 0.04 : 0;
      this.attempt(b, car, this.wrapBonus + front, this.diving);
      if (this.carrier === car && !this.over()) { b.busy = this.diving ? 1.3 : 0.8; b.down = false; }
      return;
    }
    if (this.wrapT <= 0) { b.busy = this.diving ? 1.3 : 0.7; b.act(this.diving ? 'fall' : 'hit', 0.6); b.tackleCd = 0.8; }
  }

  private beatBlock(d: Body, b: Body, spin: boolean): void {
    this.beatT = 1.1;
    const edge = spin ? d.r.agility - b.r.agility * 0.5 - b.r.pass_block * 0.5 : d.r.strength * 0.5 + d.r.block_shed * 0.5 - b.r.strength * 0.5 - b.r.pass_block * 0.5;
    if (this.rng.chance(clamp(0.4 + edge * 0.01, 0.15, 0.75))) { this.shed(b, d); d.act('hit', 0.35); }
    else b.engTime = 0; // he is squared up again
  }

  /** Seconds it would take this man to get to the ball, or to the man who has it. */
  private reachTime(d: Body): number {
    const slow = (d.eng ? 0.9 : 0) + (d.busy > 0 ? d.busy : 0);
    if (this.mode === 'flight') return Math.hypot(this.tx - d.x, this.tz - d.z) / d.top + slow;
    const car = this.carrier ?? this.target;
    const x = car ? car.x : this.bx, z = car ? car.z : this.bz, vx = car ? car.vx : this.bvx, vz = car ? car.vz : this.bvz;
    for (let t = 0.1; t < 4; t += 0.1) if (Math.hypot(x + vx * t - d.x, z + vz * t - d.z) <= d.top * t + 0.8) return t + slow;
    return 4 + Math.hypot(x - d.x, z - d.z) / d.top + slow;
  }

  private switchMan(): void {
    // the man nearest the play first; each press soon after that moves on to the next, so he can go round them all
    if (this.elapsed - this.switchedAt > 1.6) this.lately = [];
    if (this.controlled) this.lately.push(this.controlled);
    this.switchedAt = this.elapsed;
    const nearest = (): Body | null => {
      let best: Body | null = null, bs = 1e9;
      for (const d of this.returning ? this.off : this.def) {
        if (this.lately.includes(d) || grounded(d)) continue;
        const s = this.reachTime(d);
        if (s < bs) { bs = s; best = d; }
      }
      return best;
    };
    let best = nearest();
    if (!best) { this.lately = this.controlled ? [this.controlled] : []; best = nearest(); }
    if (!best) return;
    this.controlled = best;
    if (this.mode === 'flight' && this.flightDur - this.flightT > 0.2) this.jumper = best;
  }

  private interference(airYards: number): Penalty {
    return { on: 'defense', code: 'pass_interference', yards: 0, autoFirst: true, enforce: 'spot', spot: Math.min(99, this.s.state.ballOn + Math.max(1, airYards)) };
  }

  // ---------------------------------------------------------------- handing the ball over
  private exchange(): void {
    if (!this.isRun || this.handedAt >= 0 || this.mode !== 'held' || this.carrier !== this.qb || this.returning) return;
    const concept = this.s.offPlay.concept ?? '';
    const run = RUNS[concept] ?? RUNS['Inside Zone']!;
    if (concept === 'QB Sneak') { if (this.elapsed > 0.15) this.runIsOn(); return; }
    if (this.keeper) {
      if (this.elapsed >= (concept === 'Draw' ? 0.7 : 0.3)) { this.handedAt = this.elapsed; this.detail.rusher = this.qb.p; this.fresh = 1; this.runIsOn(); }
      return;
    }
    const back = this.back;
    if (concept === 'Toss' && this.elapsed > run.mesh - 0.25 && this.qb.animT <= 0) this.qb.act('throw', 0.55);
    if (!back || this.elapsed < run.mesh) return;
    if (concept === 'Toss') { this.pitchTo(back); return; }
    if (this.qb.dist(back) > 1.5 && this.elapsed < run.mesh + (concept === 'Sweep' ? 1.5 : 0.7)) return;
    if (this.qb.dist(back) > 3) { this.handedAt = this.elapsed; back.job = 'block'; this.runIsOn(); return; } // never reached him: keep it
    if (concept === 'Read Option' && this.keepIt()) { this.handedAt = this.elapsed; back.job = 'block'; this.runIsOn(); return; }
    if (concept === 'Sweep') { const k = this.qb.az < this.losZ - 2.5 ? 0.62 : 0.75; back.vx *= k; back.vz *= k; } // taking it on the run costs him a step
    this.give(back);
  }

  private keepIt(): boolean {
    if (this.s.user === 'offence') return this.cmd.protect;
    // the unblocked end on the hand-off side: if he chases the back, keep it
    for (const d of this.def) if (d.job === 'rush' && !d.eng && d.dist(this.qb) < 6 && (d.x - CENTRE) * this.side > 1) return true;
    return this.rng.chance(0.12);
  }

  private give(back: Body): void {
    this.handedAt = this.elapsed;
    this.carrier = back;
    this.detail.rusher = back.p;
    if (this.controlled === this.qb) this.controlled = back;
    this.fresh = 1;
    this.runIsOn();
  }

  private pitchTo(back: Body): void {
    this.mode = 'pitch'; this.carrier = null; this.target = back;
    this.sx = this.qb.x; this.sz = this.qb.z; this.flightT = 0; this.flightDur = clamp(this.qb.dist(back) / 14, 0.15, 0.5);
  }
  private pitch(): void {
    const back = this.target!;
    this.flightT += TICK;
    const f = Math.min(1, this.flightT / this.flightDur);
    this.bx = this.sx + (back.x - this.sx) * f; this.bz = this.sz + (back.z - this.sz) * f; this.by = 1 + f * (1 - f) * 1.5;
    if (f >= 1) { this.mode = 'held'; this.target = null; this.give(back); }
  }

  private runIsOn(): void { if (this.runSince < 0) this.runSince = this.elapsed; }

  // ---------------------------------------------------------------- what everybody wants to do
  private think(o: PlayInput): void {
    const car = this.carrier;
    if (!this.isRun && car && car.off && !this.returning && (this.thrown || car !== this.qb || car.z > this.losZ + 0.3)) this.runIsOn();
    for (const b of this.all) {
      if (b.down || b.busy > 0 || b.eng) continue;
      if (b === car) { this.carry(b, o); continue; }
      // with the stick let go he plays his assignment
      if (b === this.controlled && this.s.user !== 'none' && b.off === this.returning && (this.cmd.moveX || this.cmd.moveZ)) { this.userDefender(b); continue; }
      if (this.mode === 'loose') { if (b.dist({ x: this.bx, z: this.bz }) < 12) { b.seek(this.bx, this.bz, b.top, TICK); this.look(b); continue; } }
      if (this.returning) { if (b.off) this.chase(b, car!); else this.escort(b, car!); }
      else if (b.off) this.offence(b);
      else if (b === this.spy && car === this.qb && this.mode === 'held' && !this.thrown) this.spying(b);
      else this.defence(b);
      this.look(b);
    }
  }

  private look(b: Body): void {
    const v = b.speed;
    if (b.job === 'zone' || b.job === 'man') {
      // backpedal while still facing the offence
      if (this.runSince < 0 && this.mode !== 'flight' && b.vz > 0.4 && v < 5.3) { b.turnTo(Math.PI, TICK); return; }
    }
    if (b.off && b.job === 'block' && this.runSince < 0) { b.turnTo(0, TICK); return; }
    if (v > 0.5) b.turnTo(Math.atan2(b.vx, b.vz), TICK);
    else if (this.carrier) b.face(this.carrier.x, this.carrier.z, TICK);
  }

  private userDefender(b: Body): void {
    const c = this.cmd;
    // rushing a passer he goes at a rusher's pace, hands and feet busy, like everybody else up front
    const rushing = !this.isRun && !this.thrown && this.mode === 'held' && this.carrier === this.qb && this.elapsed < 4 && b.z < this.losZ + 1.5;
    const pace = b.top * (rushing ? 0.72 : c.sprint ? 1 : 0.84);
    b.drive(c.moveX * pace, c.moveZ * pace, TICK);
    if (b.speed > 0.5) b.turnTo(Math.atan2(b.vx, b.vz), TICK);
  }

  private offence(b: Body): void {
    if (b === this.qb) {
      if (this.isRun && this.handedAt < 0 && this.keeper) { // a draw sells the throw; a power run waits for its blockers
        if (this.s.offPlay.concept === 'QB Power') b.seek(b.ax + this.side * 1.5, b.az + 0.5, 4, TICK, 3);
        else b.seek(b.ax, b.az - 1, 3, TICK, 3);
      } else if (this.isRun && this.handedAt < 0 && this.back) { // turn to the mesh
        const under = this.qb.az > this.losZ - 2.5, dive = this.s.offPlay.concept === 'FB Dive';
        // (on a dive he gets out of the fullback's road and hands it to him as he goes by)
        b.seek(this.qb.ax + this.side * (dive ? -0.5 * diveSide(this.s.offPlay) : 0.3), under ? this.qb.az - (dive ? 0.5 : 2.4) : this.qb.az, 4.5, TICK, 3);
      } else b.drive(0, 0, TICK);
      return;
    }
    if (this.mode === 'flight' && b === this.target) { this.toBall(b); return; }
    if (b.job === 'back') { this.backPath(b); return; }
    const car = this.carrier;
    if (b.job === 'route') {
      if (car && car !== this.qb) this.blockFor(b, car);
      else this.route(b);
      return;
    }
    if (!this.isRun) {
      if (car && car !== this.qb) this.blockFor(b, car);
      else if (this.runSince >= 0 && car) this.blockFor(b, car);
      else if (this.mode === 'flight') b.drive(0, 0, TICK);
      else this.passSet(b);
      return;
    }
    if (this.s.offPlay.concept === 'Draw' && this.elapsed < (this.keeper ? 1 : 0.85)) { this.passSet(b); return; }
    this.runBlock(b);
  }

  private backPath(b: Body): void {
    const concept = this.s.offPlay.concept;
    if (concept === 'Toss') { b.seek(CENTRE + this.side * 6, this.qb.az - 0.5, b.top * 0.85, TICK); return; }
    if (concept === 'FB Dive') { // a back from beside the quarterback has to cross in front of him first
      const meet = this.qb.az < this.losZ - 2.5 && Math.abs(b.x - this.qb.x) > 1;
      b.seek(meet ? this.qb.x : CENTRE + this.side * 0.9 * diveSide(this.s.offPlay), meet ? this.qb.z + 0.8 : this.losZ + 1, b.top * 0.75, TICK); return;
    }
    if (concept === 'Sweep') { // across the formation at speed, past the quarterback's hands
      b.seek(this.qb.x + this.side * 3, this.qb.az > this.losZ - 2.5 ? this.qb.az - 2 : this.qb.z + 0.4, b.top * 0.9, TICK); return;
    }
    if (concept === 'Counter' && this.elapsed < 0.35) { b.seek(b.ax - this.side * 2, b.az + 0.3, 4, TICK); return; }
    const under = this.qb.az > this.losZ - 2.5;
    const mz = under ? this.qb.az - 2.6 : this.qb.az - 0.1;
    if (concept === 'Draw' && this.elapsed < 0.8) { b.drive(0, 0, TICK); return; }
    b.seek(this.qb.x + this.side * 0.6, mz, b.top * 0.62, TICK, 4);
  }

  private route(b: Body): void {
    if (b.wp < b.npath) {
      const wx = b.path[b.wp * 2]!, wz = b.path[b.wp * 2 + 1]!;
      const d = b.seek(wx, wz, b.top * 0.96, TICK);
      if (d < 0.5 + b.speed * 0.07) {
        const nx = b.wp + 1 < b.npath ? b.path[b.wp * 2 + 2]! - wx : 0, nz = b.wp + 1 < b.npath ? b.path[b.wp * 2 + 3]! - wz : 0;
        const n = Math.sqrt(nx * nx + nz * nz), v = b.speed;
        if (n > 0.1 && v > 1) { // the cut: a good route runner keeps more of his speed through it
          const turn = Math.acos(clamp((b.vx * nx + b.vz * nz) / (v * n), -1, 1));
          const keep = 1 - (turn / Math.PI) * clamp(0.75 - (b.r.route - 50) * 0.008, 0.2, 0.75);
          b.vx = nx / n * v * keep; b.vz = nz / n * v * keep;
        }
        b.wp++;
      }
      return;
    }
    if (b.settle || b.npath === 0) { // sit, and slide away from whoever is closest
      const d = this.nearest(this.def, b.x, b.z);
      if (this.elapsed > 2.2 && d && d.dist(b) < 3.5) b.seek(clamp(b.x + (b.x - d.x) * 2, 2, WIDTH - 2), clamp(b.z + (b.z - d.z), this.losZ - 3, 118), b.top * 0.6, TICK);
      else b.drive(0, 0, TICK);
      return;
    }
    const n = b.npath - 1;
    let dx = b.path[n * 2]! - (n > 0 ? b.path[n * 2 - 2]! : b.ax), dz = b.path[n * 2 + 1]! - (n > 0 ? b.path[n * 2 - 1]! : b.az);
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    dx /= l; dz /= l;
    // turn up the field rather than run out of bounds or through the back of the end zone
    if ((b.x < 2.5 && dx < 0) || (b.x > WIDTH - 2.5 && dx > 0)) dx = 0;
    if (b.z > 117 && dz > 0) dz = 0;
    b.drive(dx * b.top * 0.96, dz * b.top * 0.96, TICK);
  }

  private nearest(list: Body[], x: number, z: number): Body | null {
    let best: Body | null = null, bd = 1e9;
    for (const d of list) {
      if (d.down) continue;
      const q = (d.x - x) * (d.x - x) + (d.z - z) * (d.z - z);
      if (q < bd) { bd = q; best = d; }
    }
    return best;
  }

  private passSet(b: Body): void {
    const qb = this.qb;
    // keep the man he has; otherwise take the most dangerous rusher nobody else has
    let t = b.mark;
    const me = this.s.user === 'defence' ? this.controlled : null;
    if (!t || t.down || (t.eng && t.eng !== b) || (t.job !== 'rush' && t !== me)) {
      let best = 1e9; t = null;
      for (const d of this.def) {
        if (d.job !== 'rush' || d.down || d.eng) continue;
        let claimed = false;
        // against the newer fronts a man already busy with somebody else has given up his claim, so the spare man takes it over
        for (const q of this.off) if (q !== b && q.mark === d && !(this.shaped && q.eng && q.eng !== d)) { claimed = true; break; }
        if (claimed) continue;
        const score = Math.abs(d.x - b.x) * 2 + d.dist(qb) * 0.4;
        if (Math.abs(d.x - b.x) < (isBack(b.slot) ? 14 : 6) && score < best) { best = score; t = d; }
      }
      b.mark = t;
    }
    const back = isBack(b.slot);
    // a blocking back lined up straight behind a passer in the pistol (or a fullback close behind one under center)
    // is in his road as he drops: he gets out to one side first
    if (back && Math.abs(b.ax - qb.ax) < 1 && (qb.az < this.losZ - 2.5 || b.az > this.losZ - 5) && Math.abs(b.x - qb.x) < 1.6 && b.z < qb.z + 0.8) {
      b.seek(qb.x + (b.x < qb.x ? -2.2 : 2.2), qb.z + 0.5, b.top * 0.9, TICK); return;
    }
    if (t && t === me) { // step into his path
      b.seek(t.x + (qb.x - t.x) * 0.3, t.z + (qb.z - t.z) * 0.3, b.top * 0.95, TICK, 6);
    } else if (t) {
      const depth = back ? qb.z + 1.5 : clamp(t.z - 0.9, qb.z + 2.2, this.losZ - 1.4);
      const x = t.x + (qb.x - t.x) * 0.22;
      if (!back || t.dist(qb) < 8) b.seek(x, depth, b.top * 0.85, TICK, 5);
      else b.seek(qb.x + (t.x > qb.x ? 1.5 : -1.5), qb.z + 0.8, 4, TICK, 3);
    } else { // nobody of his own: drop and help the nearest block
      b.seek(b.ax, Math.max(qb.z + 2.5, this.losZ - 2.2), 3.5, TICK, 3);
    }
  }

  private runBlock(b: Body): void {
    const car = this.carrier;
    const lead = isBack(b.slot) && b !== this.back && Math.abs(b.ax - CENTRE) < 4;
    let t = b.mark;
    if (!t || t.down || (t.eng && t.eng !== b) || t.free > 0 || (car && car !== this.qb && t.z < car.z - 2)) {
      t = null;
      let best = 1e9;
      const hx = this.hole, hz = this.losZ + 2;
      const fromZ = car && car !== this.qb ? Math.max(b.z, car.z) : b.z;
      for (const d of this.def) {
        if (d.down || d.eng || d.free > 0 || d.z < fromZ - 1.2) continue;
        let claimed = 0;
        for (const q of this.off) if (q !== b && q.mark === d) claimed++;
        let score = d.dist(b) + claimed * 7;
        if (lead) score = Math.hypot(d.x - hx, d.z - hz) + d.dist(b) * 0.3 + claimed * 7;
        else if (b.slot.startsWith('WR')) score += d.slot.startsWith('CB') ? -4 : d.deep ? -1 : 3;
        else score += Math.abs(d.x - hx) * 0.15 + (d.job === 'rush' && d.z - this.losZ < 2 ? -2 : 0);
        if (score < best) { best = score; t = d; }
      }
      b.mark = t;
    }
    if (!t) { b.seek(b.x, Math.min(b.z + 4, 118), b.top * 0.7, TICK); return; }
    // get between him and the hole
    const gx = t.x + Math.sign(this.hole - t.x) * 0.45 + t.vx * 0.2, gz = t.z - 0.35 + t.vz * 0.2;
    b.seek(gx, gz, b.top * 0.9, TICK);
  }

  /** After a catch or a scramble: find the chaser nearest the carrier and get in his way. */
  private blockFor(b: Body, car: Body): void {
    let t: Body | null = null, best = 1e9;
    for (const d of this.def) {
      if (d.down || d.eng || d.free > 0) continue;
      const s = d.dist(b) + d.dist(car) * 0.4;
      if (s < best) { best = s; t = d; }
    }
    b.mark = t;
    if (!t || best > 22) { b.seek(car.x + (b.x - car.x) * 0.6, Math.min(car.z + 3, 118), b.top * 0.8, TICK); return; }
    b.seek(t.x + (car.x - t.x) * 0.15, t.z + (car.z - t.z) * 0.15, b.top * 0.9, TICK);
  }

  private defence(b: Body): void {
    const car = this.carrier;
    if (this.mode === 'flight') {
      const T = this.flightDur - this.flightT;
      const dx = this.tx - b.x, dz = this.tz - b.z, d = Math.sqrt(dx * dx + dz * dz);
      const jump = b === this.jumper;
      const near = jump || (b.job === 'zone' ? d < b.top * T + 5 : b.job === 'man' ? b.mark === this.target || d < 6 : false);
      if (!this.away && near && (jump || this.flightT > b.react * (b.job === 'man' ? 0.9 : 1.1))) {
        // a man defender trails his receiver's hip; a zone defender breaks on the ball itself
        if (b.job === 'man' && this.target) b.seek(this.tx + (b.x - this.tx) * 0.12, this.tz + (b.z - this.tz) * 0.12, b.top, TICK);
        else b.seek(this.tx, this.tz, b.top, TICK, 6);
        return;
      }
      if (b.job === 'rush') { b.seek(this.qb.x, this.qb.z, b.top * 0.4, TICK, 2); return; }
    }
    // a passer who will not let it go: coverage gives up and everybody hunts him
    if (!this.isRun && !this.thrown && this.mode === 'held' && car === this.qb && this.elapsed > 6.5) { this.chase(b, car); return; }
    if (car && car.off) {
      // does he know yet that it is a run?
      const seen = this.runSince >= 0 && this.elapsed - this.runSince > (this.thrown ? 0.5 : 1) * (b.job === 'rush' || this.sneak ? 0.1 : b.react + (b.job === 'zone' && b.deep ? 0.3 : 0.05) + this.fooled);
      if (seen && !(this.mode === 'held' && car === this.qb && this.isRun && this.handedAt < 0)) { this.chase(b, car); return; }
    }
    if (b.job === 'rush') { this.rush(b); return; }
    // a man coming across at full speed is hard to miss: whoever is not deep slides the way he is going
    if (this.sweeping && this.handedAt < 0 && !b.deep && this.elapsed > b.react + 0.1) { b.seek(b.x + this.side * 4, Math.max(this.losZ + 1.5, b.z - 0.5), b.top * 0.6, TICK); return; }
    if (b.bite > 0) { b.seek(this.qb.x, this.losZ + 2, b.top * 0.6, TICK); return; }
    if (b.job === 'man') this.man(b);
    else this.zone(b);
  }

  private rush(b: Body): void {
    const t = this.carrier && this.carrier.off ? this.carrier : this.qb;
    let tx = t.x, tz = t.z;
    // go round the nearest blocker rather than through him
    if (t.z < b.z - 1.5) for (const q of this.off) {
      if (q.eng || q.down || q.free > 0 || q.z > b.z || q.z < t.z) continue;
      const dx = q.x - b.x, dz = q.z - b.z;
      if (dx * dx + dz * dz < 6) { tx = q.x + (b.x >= q.x ? 1.8 : -1.8); tz = q.z - 0.5; break; }
    }
    b.seek(tx, tz, b.top * (this.elapsed > 4 ? 1 : b.free > 0 ? 0.93 : 0.82), TICK);
  }

  private man(b: Body): void {
    const r = b.mark;
    if (!r) { b.drive(0, 0, TICK); return; }
    if (r.job !== 'route' && r.job !== 'back') { // he stayed in to block: watch the quarterback
      b.seek(r.x, this.losZ + 6, b.top * 0.6, TICK, 2);
      return;
    }
    const i = this.off.indexOf(r);
    const lag = Math.min(HIST - 1, Math.round(clamp(b.react - (b.r.man_cov - 75) * 0.004, 0.08, 0.6) * 60));
    const at = (i * HIST + ((this.tick - Math.min(lag, this.tick - 1)) % HIST)) * 4;
    const dt = Math.min(lag, this.tick) * TICK * 0.8;
    const vx = this.hist[at + 2]!, vz = this.hist[at + 3]!;
    const cushion = Math.max(0.5, 3.5 - this.elapsed * 1.6);
    const gx = this.hist[at]! + vx * dt + (r.x < CENTRE ? 0.5 : -0.5), gz = this.hist[at + 1]! + vz * dt + cushion;
    let wx = vx + (gx - b.x) * 3, wz = vz + (gz - b.z) * 3;
    const w = Math.sqrt(wx * wx + wz * wz);
    if (w > b.top) { wx *= b.top / w; wz *= b.top / w; }
    b.drive(wx, wz, TICK);
  }

  private zone(b: Body): void {
    let t: Body | null = null, best = 1e9;
    for (const r of this.off) {
      if (r.job !== 'route' || Math.abs(r.x - b.ax) > (b.deep ? 11 : 9)) continue;
      if (b.deep ? r.z < b.az - 9 : Math.abs(r.z - b.az) > 7) continue;
      const s = b.deep ? -r.z : r.dist(b);
      if (s < best) { best = s; t = r; }
    }
    if (!t) { b.seek(b.ax, b.az, b.top * 0.7, TICK, 2.5); return; }
    const i = this.off.indexOf(t);
    const lag = Math.min(HIST - 1, Math.round(clamp(b.react - (b.r.zone_cov - 75) * 0.004, 0.08, 0.6) * 60), this.tick - 1);
    const at = (i * HIST + ((this.tick - lag) % HIST)) * 4;
    const x = this.hist[at]! + this.hist[at + 2]! * 0.3, z = this.hist[at + 1]! + this.hist[at + 3]! * 0.3;
    if (b.deep) { // stay on top of the deepest man
      const gz = Math.min(119, Math.max(b.az, z + 3.5));
      b.seek(b.ax + (x - b.ax) * 0.7, gz, z > b.z - 5 ? b.top : b.top * 0.7, TICK, 3);
    } else b.seek(b.ax + (x - b.ax) * 0.75, b.az + (z - b.az) * 0.6 + 0.8, b.top * 0.85, TICK, 4);
  }

  private chase(b: Body, car: Body): void {
    const d = b.dist(car);
    let time = Math.min(1.6, d / b.top);
    // against a run that has got wide he works out where they will meet, instead of trailing a man who is running away from him
    if (this.isRun && !this.returning && Math.abs(car.x - CENTRE) > 5) time = Math.min(2.6, meet(b, car));
    const lead = time * (this.thrown ? 0.9 : b.angle);
    let tx = car.x + car.vx * lead, tz = car.z + car.vz * lead;
    if (b.deep && !this.returning && d > 4 && (this.thrown || b.angle > 0.8)) tz = Math.min(119, Math.max(tz, car.z + 2)); // a sound last man stays on top
    b.seek(clamp(tx, 0.5, WIDTH - 0.5), tz, b.top, TICK);
  }

  private escort(b: Body, car: Body): void {
    const t = this.nearest(this.off, car.x, car.z);
    if (t && b.dist(t) < 10) b.seek((t.x + car.x) / 2, (t.z + car.z) / 2, b.top * 0.85, TICK);
    else b.seek(car.x + (b.x > car.x ? 3 : -3), car.z - 3, b.top * 0.85, TICK);
  }

  // ---------------------------------------------------------------- the man with the ball
  private carry(b: Body, o: PlayInput): void {
    // whose orders is he under?
    let mine = !this.returning ? o : this.s.user === 'defence' ? this.cmd : autopilot(this);
    if (this.returning && this.s.user === 'defence' && !this.cmd.moveX && !this.cmd.moveZ) { // hands off: he finds his own way back
      const a = autopilot(this), m = Object.assign(this.returnCmd, this.cmd);
      m.moveX = a.moveX; m.moveZ = a.moveZ; m.sprint = true;
      mine = m;
    }
    if (this.move === 'slide' || this.move === 'dive') { b.vx *= 0.975; b.vz *= 0.975; return; }
    const passer = b === this.qb && !this.isRun && !this.thrown && !this.returning && b.z <= this.losZ + 0.3;
    const meshing = b === this.qb && this.isRun && this.handedAt < 0 && this.s.offPlay.concept !== 'QB Sneak';
    if (meshing) { this.offence(b); b.turnTo(Math.PI * 0.85 * -this.side, TICK); return; }
    this.protecting = mine.protect && !passer;
    this.moves(b, mine);
    const going = this.move as Move; // moves() may just have started one
    if (this.moveT > 0 && (going === 'dive' || going === 'slide')) return;

    let mx = mine.moveX, mz = mine.moveZ;
    // the computer's runner stays on the drawn path until he is where the play is going
    if (this.isRun && !this.returning && this.s.user !== 'offence' && this.handedAt >= 0 && this.elapsed < this.handedAt + 0.7 && b.z < this.losZ) {
      const concept = this.s.offPlay.concept;
      if (concept === 'Sweep' && (b.x - CENTRE) * this.side < 7) { mx = this.side * 0.95; mz = 0.3; }
      else if ((concept === 'QB Power' || concept === 'Power') && (b.x - this.hole) * this.side < 0) { mx = this.side * 0.6; mz = 0.8; }
      else if (this.keeper && concept === 'Inside Zone' && (b.x - CENTRE) * this.side < 0.9) { mx = this.side * 0.35; mz = 0.9; }
    }
    const l = Math.sqrt(mx * mx + mz * mz);
    if (l > 1) { mx /= l; mz /= l; }
    const top = b.top * (mine.sprint ? 1 : 0.8) * (this.protecting ? 0.93 : 1);
    if (passer) {
      if (l > 0.15) this.qbManual = true;
      if (this.qbManual) b.drive(mx * top, mz * top, TICK);
      else { // drop back and set
        const under = b.az > this.losZ - 2.5;
        // (from the pistol, a little deeper than from the shotgun's two-step, though he starts nearer)
        b.seek(b.ax, under ? b.az - 5.5 : b.az - (b.az > this.losZ - 4.5 ? 2.2 : 1.2), 4.6, TICK, 2.5);
      }
      if (b.speed > 3.5 && b.vz > 1) b.turnTo(Math.atan2(b.vx, b.vz), TICK); else b.turnTo(0, TICK);
      this.passing(b, mine);
      return;
    }
    if (b === this.qb && !this.isRun) this.detail.rusher = b.p;
    // a sneak is a shove into a pile, not a sprint: a short burst and then heavy going
    const cap = this.sneak && b === this.qb ? Math.min(top, this.elapsed < 0.55 ? 5.8 : 3.7) : top;
    b.drive(mx * cap, mz * cap, TICK);
    if (this.sneak && b === this.qb && b.speed > cap) { b.vx *= cap / b.speed; b.vz *= cap / b.speed; }
    if (this.move === 'spin' && this.moveT > 0) b.heading += TICK * 14 * this.moveSide;
    else if (b.speed > 0.5) b.turnTo(Math.atan2(b.vx, b.vz), TICK);
  }

  private moves(b: Body, o: PlayInput): void {
    if (this.moveT > 0) return;
    const agi = clamp(0.6 + (b.r.agility - 60) * 0.012, 0.5, 1.1);
    if (o.slide) { this.slideZ = b.z; this.begin(b, 'slide', 0.35, 1); b.act('slide', 2); }
    else if (o.dive) {
      const h = b.heading, v = b.speed;
      this.begin(b, 'dive', 0.3, 1); b.act('dive', 2);
      const push = Math.max(v, 4) + 1;
      b.vx = Math.sin(h) * push; b.vz = Math.cos(h) * push;
    } else if (o.juke) {
      this.moveSide = o.juke;
      this.begin(b, 'juke', 0.35, 0.72);
      // sideways to the way he is running
      let px = Math.cos(b.heading), pz = -Math.sin(b.heading);
      if (px * o.juke < 0) { px = -px; pz = -pz; }
      const kick = 4.6 * agi * (0.4 + 0.6 * this.fresh);
      b.vx += px * kick; b.vz += pz * kick;
    } else if (o.spin) { this.moveSide = b.x < CENTRE ? 1 : -1; this.begin(b, 'spin', 0.45, 0.72); }
    else if (o.stiffArm) { this.begin(b, 'stiff', 0.5, 0.93); b.act('block', 0.5); }
    else if (o.truck) { this.begin(b, 'truck', 0.5, 0.9); b.act('hit', 0.5); }
    else if (o.hurdle) { this.begin(b, 'hurdle', 0.45, 0.85); b.act('dive', 0.3); }
  }

  /** Every move costs speed and freshness, so doing them over and over stops working. */
  private begin(b: Body, m: Move, t: number, keep: number): void {
    this.move = m; this.moveT = t; b.vx *= keep; b.vz *= keep;
    this.fresh = Math.max(0, this.fresh - 0.4);
  }

  private moveEnds(): void {
    const b = this.carrier;
    if (!b) { this.move = 'none'; return; }
    if (this.move === 'slide') { this.down(b, 'tackled', this.slideZ); return; }
    if (this.move === 'dive') { this.down(b, 'tackled', b.z + 0.4); return; }
    this.move = 'none';
  }

  private down(b: Body, end: 'tackled' | 'out_of_bounds', z: number): void {
    b.down = true;
    this.end(end, z);
  }

  // ---------------------------------------------------------------- throwing
  private passing(qb: Body, o: PlayInput): void {
    if (this.windup >= 0) {
      this.windup -= TICK;
      if (this.windup < 0) this.release(qb);
      return;
    }
    if (this.fakeT > 0) return;
    if (o.pumpFake) {
      this.fakeT = 0.4; qb.act('throw', 0.4);
      for (const d of this.def) if (d.job === 'zone' && this.rng.chance(clamp((88 - d.r.awareness) * 0.02, 0.05, 0.6))) d.bite = 0.45;
      return;
    }
    if (this.elapsed < 0.35) return;
    if (o.throwAway) { this.away = true; this.throwIdx = -1; this.throwPow = 0.7; this.windup = 0.26; qb.act('throw', 0.6); return; }
    if (o.throwTo !== null && o.throwTo >= 0 && o.throwTo < this.receiverBodies.length) {
      this.throwIdx = o.throwTo; this.throwPow = clamp(o.throwPower, 0, 1); this.windup = 0.29 - 0.09 * this.throwPow; qb.act('throw', 0.6);
    }
  }

  /** Where a man will be in t seconds if he keeps to his route. Written into this.pred. */
  private predict(b: Body, t: number): void {
    let x = b.x, z = b.z;
    const speed = Math.max(b.speed, b.top * 0.75);
    let left = speed * Math.max(0, t - (speed > b.speed ? 0.15 : 0)), wp = b.wp;
    let dx = 0, dz = 0;
    while (b.job === 'route' && wp < b.npath && left > 0) {
      const ex = b.path[wp * 2]! - x, ez = b.path[wp * 2 + 1]! - z, d = Math.sqrt(ex * ex + ez * ez);
      if (d > 0.01) { dx = ex / d; dz = ez / d; }
      const s = Math.min(d, left);
      x += dx * s; z += dz * s; left -= s;
      if (s >= d - 1e-6) wp++; else break;
    }
    if (left > 0 && b.job === 'route' && !b.settle) {
      if (!dx && !dz) { const v = b.speed || 1; dx = b.vx / v; dz = b.vz / v; }
      x += dx * left; z += dz * left;
    } else if (b.job !== 'route') { x = b.x + b.vx * t; z = b.z + b.vz * t; }
    this.pred.x = clamp(x, 1, WIDTH - 1); this.pred.z = clamp(z, 1, 118.8);
  }

  private airSpeed(qb: Body, power: number): number { return 15.5 + (qb.r.throw_power - 70) * 0.12 + power * 9; }

  private release(qb: Body): void {
    const r = qb.r;
    this.sx = qb.x; this.sz = qb.z; this.sy = 2.1;
    let pressure = false;
    for (const d of this.def) if (!d.down && !d.eng && d.dist(qb) < 2.2) pressure = true;
    const speed = this.airSpeed(qb, this.throwPow);
    if (this.away) {
      const right = qb.x > CENTRE;
      this.target = null;
      this.tx = right ? WIDTH + 3 : -3; this.tz = Math.min(119, Math.max(this.losZ + 4, qb.z + 10)); this.ty = 0.2;
    } else {
      const t = this.receiverBodies[this.throwIdx]!;
      this.target = t;
      let T = t.dist(qb) / speed;
      for (let i = 0; i < 4; i++) { this.predict(t, T); T = Math.hypot(this.pred.x - qb.x, this.pred.z - qb.z) / speed; }
      let x = this.pred.x, z = this.pred.z;
      const dist = Math.hypot(x - qb.x, z - qb.z);
      const sigma = (0.3 + dist * 0.028 + Math.max(0, dist - 15) * 0.07) * clamp(1 + (78 - r.throw_acc) / 32, 0.6, 2.4)
        * (pressure ? 1.7 : 1) * (1 + qb.speed * 0.07) * (this.throwPow > 0.8 ? 1.12 : 1);
      x += this.rng.normal(0, sigma); z += this.rng.normal(0, sigma);
      const reach = 40 + (r.throw_power - 60) * 0.7;
      const d = Math.hypot(x - qb.x, z - qb.z);
      if (d > reach) { x = qb.x + (x - qb.x) * reach / d; z = qb.z + (z - qb.z) * reach / d; }
      this.tx = x; this.tz = z; this.ty = 1.3;
      this.detail.receiver = t.p;
      this.detail.airYards = Math.round(z - this.losZ);
      const air = this.detail.airYards;
      this.detail.depth = air < 0 ? 'screen' : air < 10 ? 'short' : air < 19 ? 'medium' : 'deep';
    }
    this.detail.passer = qb.p;
    this.thrown = true;
    this.mode = 'flight';
    this.carrier = null;
    this.flightT = 0;
    this.flightDur = Math.max(0.15, Math.hypot(this.tx - this.sx, this.tz - this.sz) / speed);
    this.arc = G * this.flightDur * this.flightDur / 8;
    const hung = this.target && this.def.find((d) => d.job === 'man' && d.mark === this.target && !d.down && !d.eng && d.dist(this.target!) < 1.6);
    if (hung && this.flagRng.chance(FOUL.defHold)) this.flag({ on: 'defense', code: 'defensive_holding', yards: 5, autoFirst: true });
    for (const b of this.all) b.moved = false;
    this.reaching = false;
    if (this.controlled === qb && this.target) this.controlled = this.target;
  }

  private toBall(b: Body): void {
    const left = Math.max(0.05, this.flightDur - this.flightT);
    const d = Math.hypot(this.tx - b.x, this.tz - b.z);
    // keep running the route until the ball can be seen coming
    if (this.flightT < 0.18 && b.wp < b.npath) { this.route(b); return; }
    b.seek(this.tx, this.tz, Math.min(b.top, Math.max(3, d / left * 1.15)), TICK);
    this.look(b);
  }

  private flight(): void {
    this.flightT += TICK;
    const f = Math.min(1, this.flightT / this.flightDur);
    this.bx = this.sx + (this.tx - this.sx) * f;
    this.bz = this.sz + (this.tz - this.sz) * f;
    this.by = this.sy + (this.ty - this.sy) * f + 4 * this.arc * f * (1 - f);
    // a low ball can be batted down or picked on the way: that is the price of throwing through people
    if (!this.away && f < 0.82 && this.by < 3.0) {
      for (const d of this.def) {
        const up = this.s.user === 'defence' && d === this.controlled && this.swatT > 0 ? 0.4 : 0; // hands up in time
        if (d.moved || d.down || Math.hypot(d.x - this.bx, d.z - this.bz) > (d.eng ? 0.45 : 0.7) + up) continue;
        d.moved = true;
        if (f * this.flightDur < 0.04) continue;
        const u = this.rng.next();
        if (!d.eng && u < 0.05) { this.pick(d); return; }
        if (u < (d.eng ? 0.1 : 0.3) + up) {
          d.act('catch', 0.5);
          const t = this.target;
          if (t && !t.down && Math.hypot(t.x - this.bx, t.z - this.bz) < 3) t.act('catch', 0.5);
          this.incomplete(d); return;
        }
      }
    }
    if (!this.away && !this.reaching && (1 - f) * this.flightDur <= 0.3) this.reach();
    if (f < 1) return;
    this.arrive();
  }

  /** Whoever is going to be at the ball puts his hands up in time. */
  private reach(): void {
    this.reaching = true;
    const t = this.target;
    if (t && !t.down && Math.hypot(t.x - this.tx, t.z - this.tz) < 3) t.act('catch', 0.5);
    const d = this.nearest(this.def, this.tx, this.tz);
    if (d && !d.eng && Math.hypot(d.x - this.tx, d.z - this.tz) < 2) d.act('catch', 0.5);
  }

  private arrive(): void {
    const t = this.target;
    const x = this.tx, z = this.tz;
    if (this.away || !t || x < 0.2 || x > WIDTH - 0.2 || z > 120 || z < 0) { this.incomplete(); return; }
    const miss = Math.hypot(t.x - x, t.z - z);
    let d: Body | null = null, dd = 1e9;
    for (const q of this.def) {
      if (q.down) continue;
      const s = Math.hypot(q.x - x, q.z - z);
      if (s < dd) { dd = s; d = q; }
    }
    const zip = this.throwPow;
    const canCatch = !t.down && miss < 1.6;
    if (this.hindered) { this.incomplete(); return; }
    const me = this.s.user === 'defence' && this.controlled && !this.controlled.off && !this.controlled.eng && !grounded(this.controlled) ? this.controlled : null;
    if (me) { // a person's man gets something for being timed right
      const md = Math.hypot(me.x - x, me.z - z), swat = this.swatT > 0 && md < 2.2, jumped = me === this.jumper && md < 1.7;
      if (swat || jumped) {
        const cov = me.job === 'man' ? me.r.man_cov : me.r.zone_cov;
        if (md < 1.3 && this.rng.chance(clamp((swat ? 0.07 : 0.1) + (cov - 75) * 0.003, 0.02, 0.2))) { this.pick(me); return; }
        if (this.rng.chance(clamp((swat ? 0.7 : 0.35) - md * 0.2 + (cov - 75) * 0.004, 0.05, 0.75))) { if (me.anim !== 'catch' || me.animT <= 0) me.act('catch', 0.4); this.incomplete(me); return; }
      }
    }
    const draped = d && !d.eng && d.dist(t) < 1.6;
    if (d && dd < 1.7 && !d.eng) {
      const cov = d.job === 'man' ? d.r.man_cov : d.r.zone_cov;
      const swat = d === this.controlled && this.swatT > 0 ? 0.2 : 0;
      const inFront = dd < miss + 0.25; // he is at least as close to the ball as the receiver
      const u = this.rng.next();
      const pick = (inFront ? 0.14 : 0.022) + (cov - 75) * 0.0025 + (miss > 1.6 ? 0.12 : 0) - swat;
      if (dd < 1.25 && u < clamp(pick, 0.004, 0.45)) { this.pick(d); return; }
      const breakUp = (inFront ? 0.55 : 0.34) + (cov - t.r.catch) * 0.007 - dd * 0.14 - zip * 0.06 + swat;
      if (this.rng.chance(clamp(breakUp, 0.04, 0.75))) {
        if (d.anim !== 'catch' || d.animT <= 0) d.act('catch', 0.4);
        if (draped && this.flagRng.chance(FOUL.passInt)) this.flag(this.interference(this.detail.airYards ?? 8));
        this.incomplete(d); return;
      }
    }
    if (!canCatch) { this.incomplete(); return; }
    const contested = d && dd < 1.5 ? 0.09 : 0;
    const p = 0.952 + (t.r.catch - 80) * 0.006 - Math.max(0, miss - 0.55) * 0.34 - zip * 0.05 - contested;
    if (!this.rng.chance(clamp(p, 0.15, 0.98))) {
      if (draped && this.flagRng.chance(FOUL.passInt)) this.flag(this.interference(this.detail.airYards ?? 8));
      this.incomplete(); return;
    }
    if (draped && this.flagRng.chance(FOUL.offPassInt)) this.flag({ on: 'offense', code: 'offensive_pass_interference', yards: 10 });
    // caught
    this.mode = 'held';
    this.carrier = t;
    t.vx *= 0.58; t.vz *= 0.58;
    this.fresh = 1;
    if (this.s.user === 'offence') this.controlled = t;
    this.runIsOn();
  }

  private incomplete(knocked: Body | null = null): void {
    // the ball carries on from where it was, or comes off the defender's hand
    this.bvx = knocked ? (this.bx - knocked.x) * 3 + this.rng.normal(0, 1.5) : (this.tx - this.sx) / this.flightDur * 0.3;
    this.bvz = knocked ? (this.bz - knocked.z) * 3 + this.rng.normal(0, 1.5) : (this.tz - this.sz) / this.flightDur * 0.3;
    this.bvy = knocked ? 2 : 0;
    this.end('incomplete', this.losZ);
  }

  private pick(d: Body): void {
    this.mode = 'held';
    this.carrier = d;
    this.returning = true;
    this.turnover = 'interception';
    this.turnAt = clamp(Math.round(d.z - 10), 1, 109);
    this.detail.interceptor = d.p;
    if (d.anim !== 'catch' || d.animT <= 0) d.act('catch', 0.35);
    d.vx *= 0.5; d.vz *= 0.5;
    this.fresh = 1;
    this.flip(d);
  }

  private flip(carrier: Body): void {
    for (const b of this.all) { if (b.eng) { b.eng = null; } b.mark = null; }
    if (this.s.user === 'defence') this.controlled = carrier;
    else if (this.s.user === 'offence') this.controlled = this.nearest(this.off, carrier.x, carrier.z);
  }

  private loose(): void {
    this.flightT += TICK;
    this.bx += this.bvx * TICK; this.bz += this.bvz * TICK;
    this.bvx *= 0.96; this.bvz *= 0.96;
    this.bvy -= G * TICK; this.by += this.bvy * TICK;
    if (this.by < 0.2) { this.by = 0.2; this.bvy = Math.abs(this.bvy) * 0.45; }
    if (this.bx < 0 || this.bx > WIDTH || this.bz < 0 || this.bz > 120) {
      if (this.bz <= 10 || this.bz >= 110) {
        this.turnover = 'fumble';
        this.turnAt = this.bz >= 110 ? 100 : 0;
        this.end('out_of_bounds', this.bz, true);
      } else { this.turnover = null; this.end('out_of_bounds', this.bz); }
      return;
    }
    if (this.flightT < 0.3) return;
    let got: Body | null = null, best = this.flightT > 2 ? 1e9 : 0.9;
    for (const b of this.all) {
      if (b.down || b.eng) continue;
      const d = Math.hypot(b.x - this.bx, b.z - this.bz) + this.rng.next() * 0.3;
      if (d < best) { best = d; got = b; }
    }
    if (!got) return;
    if (got.off) {
      this.turnover = null;
      this.carrier = got; this.mode = 'held';
      this.down(got, 'tackled', got.z);
      return;
    }
    this.turnover = 'fumble';
    this.turnAt = clamp(Math.round(this.bz - 10), 0, 109);
    this.detail.recoverer = got.p;
    this.carrier = got; this.mode = 'held'; this.returning = true;
    this.fresh = 1;
    this.flip(got);
    if (this.rng.chance(0.55)) this.down(got, 'tackled', this.bz);
  }

  // ---------------------------------------------------------------- blocking
  private engage(): void {
    if (this.returning || this.mode === 'loose') return;
    for (const b of this.off) {
      if (b.eng || b.down || b.busy > 0 || b.free > 0 || b === this.carrier || b === this.target || b === this.qb) continue;
      if (b.job === 'back') continue;
      if (b.job === 'route' && !(this.carrier && this.carrier !== this.qb)) continue;
      let t: Body | null = null, best = b.radius + (!this.isRun && this.runSince < 0 ? 1.0 : 0.82); // a pass blocker gets his hands out
      for (const d of this.def) {
        if (d.eng || d.down || d.free > 0 || d === this.carrier) continue;
        if (this.assigned && b.mark && d !== b.mark && this.spokenFor(b, d)) continue;
        const q = d.dist(b) - (this.assigned && d === b.mark ? 0.6 : 0); // ready for his own man, he steps across to meet him
        if (q < best) { best = q; t = d; }
      }
      if (!t) continue;
      b.eng = t; t.eng = b; b.engTime = t.engTime = 0;
      b.anim = t.anim = 'block';
    }
  }

  /** In protection a man does not leave his own to take somebody else's, while both of those two are still waiting. */
  private spokenFor(b: Body, d: Body): boolean {
    const mine = b.mark!;
    if (mine.eng || mine.down || mine.dist(b) > 3.5) return false;
    for (const q of this.off) if (q !== b && q.mark === d && !q.eng && !q.down && q.dist(d) < 2.5) return true;
    return false;
  }

  private blocks(): void {
    const car = this.carrier;
    for (const b of this.off) {
      const d = b.eng;
      if (!d) continue;
      b.engTime += TICK;
      if (car && !car.off) { b.eng = d.eng = null; continue; }
      // (on a quarterback's own run the line holds its men the way it does for a pass, until he is through)
      const passPro = (!this.isRun && this.runSince < 0) || (this.keeper && this.elapsed < 1.1);
      const br = b.r, dr = d.r;
      const skill = passPro ? br.pass_block : br.run_block;
      const hold = Math.max(skill, 50) * 0.75 + br.strength * 0.25;
      const fight = Math.max(dr.block_shed, 52) * 0.75 + dr.strength * 0.15 + dr.speed * 0.1;
      const edge = clamp(fight - hold, -18, 22);
      let help = 1;
      for (const q of this.off) if (q !== b && !q.eng && !q.down && q.mark === null && q.job === 'block' && q.dist(d) < 1.8) help = 0.55;
      let hazard = (passPro ? 0.085 : this.holdUp) * Math.exp(edge / (passPro ? 55 : 28)) * help;
      const toCar = car ? d.dist(car) : 99;
      // nobody holds a block for ever; on a sneak the middle of the line closes on the quarterback
      if (this.elapsed > 4) hazard *= 1 + (this.elapsed - 4) * 1.5;
      if (this.sneak && Math.abs(d.x - CENTRE) < 4) hazard *= 1.6;
      if (!passPro && toCar < 3.2) hazard *= 3;
      if (b.engTime > 0.45 && this.rng.chance(hazard * TICK)) {
        if (this.flagRng.chance(FOUL.hold)) { this.flag({ on: 'offense', code: 'holding', yards: 10 }); b.engTime = 0; }
        else { this.shed(b, d); continue; }
      }
      if (!passPro && car && car !== this.qb && car.z > d.z + 2.5) { this.shed(b, d); continue; }

      // who is driving whom
      let ux: number, uz: number, v: number;
      const wob = Math.sin(this.elapsed * 5 + d.ax * 3);
      if (passPro) {
        ux = this.qb.x - d.x; uz = this.qb.z - d.z;
        v = clamp(0.55 + edge * 0.012, 0.15, 1.2);
      } else {
        ux = (d.x >= this.hole ? 1 : -1) * 0.8; uz = 0.65;
        v = clamp(0.2 - edge * 0.014, -0.5, 1.4);
      }
      const l = Math.sqrt(ux * ux + uz * uz) || 1;
      ux /= l; uz /= l;
      const vx = ux * v - uz * wob * 0.35, vz = uz * v + ux * wob * 0.35;
      // hold them chest to chest
      const gx = d.x - b.x, gz = d.z - b.z, g = Math.sqrt(gx * gx + gz * gz) || 1;
      const pull = (g - (b.radius + d.radius)) * 4;
      b.vx = vx + gx / g * pull; b.vz = vz + gz / g * pull;
      d.vx = vx - gx / g * pull; d.vz = vz - gz / g * pull;
      b.face(d.x, d.z, TICK); d.face(b.x, b.z, TICK);
      b.anim = d.anim = 'block';
      // an arm out as the runner goes by
      if (car && toCar < 1.05 && d.tackleCd <= 0) this.attempt(d, car, -0.62);
      if (this.over()) return;
    }
  }

  private shed(b: Body, d: Body): void {
    b.eng = d.eng = null;
    b.mark = null;
    d.free = 1.4; b.free = 1.1; b.busy = 0.55;
    const t = this.carrier ?? this.qb;
    const dx = t.x - d.x, dz = t.z - d.z, l = Math.sqrt(dx * dx + dz * dz) || 1;
    d.vx = dx / l * 3; d.vz = dz / l * 3;
    b.anim = 'idle'; d.anim = 'jog';
  }

  // ---------------------------------------------------------------- bodies, lines, tackles
  private separate(): void {
    const all = this.all;
    for (let i = 0; i < 22; i++) {
      const a = all[i]!;
      for (let j = i + 1; j < 22; j++) {
        const b = all[j]!;
        const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz;
        const min = (a.radius + b.radius) * (a.down || b.down ? 0.5 : 1);
        if (q >= min * min) continue;
        const d = Math.sqrt(q), nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
        const wa = b.mass / (a.mass + b.mass), wb = 1 - wa, push = (min - d) * 0.8;
        a.x -= nx * push * wa; a.z -= nz * push * wa; b.x += nx * push * wb; b.z += nz * push * wb;
        const close = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (close > 0 && a.eng !== b) { a.vx -= nx * close * wa * 0.6; a.vz -= nz * close * wa * 0.6; b.vx += nx * close * wb * 0.6; b.vz += nz * close * wb * 0.6; }
      }
    }
  }

  private lines(): void {
    const c = this.carrier;
    if (!c) return;
    const goal = c.off ? c.z >= 110 : c.z <= 10;
    const out = c.x < 0.25 || c.x > WIDTH - 0.25;
    if (goal && !out) { c.act('celebrate', 9); this.end('tackled', c.z); return; }
    if (out) { c.x = clamp(c.x, 0, WIDTH); this.end('out_of_bounds', this.move === 'slide' ? this.slideZ : c.z); return; }
    if (c.z > 119.8 || c.z < 0.2) this.end('out_of_bounds', c.z);
  }

  private tackles(): void {
    const c = this.carrier;
    if (!c || this.mode !== 'held' || this.move === 'slide') return;
    for (const d of c.off ? this.def : this.off) {
      if (d.down || d.busy > 0 || d.tackleCd > 0 || d.eng || (d === this.wrap && this.wrapT > 0)) continue;
      const q = d.dist(c);
      if (d.animT <= 0 && q < 4 && Math.hypot(c.x + (c.vx - d.vx) * 0.3 - d.x, c.z + (c.vz - d.vz) * 0.3 - d.z) < c.radius + d.radius + 0.3) d.act('tackle', 0.6);
      if (q < c.radius + d.radius + 0.38) this.attempt(d, c, 0);
      else if (q < 2.1) { // he is getting away: leave the feet
        const sep = ((c.vx - d.vx) * (c.x - d.x) + (c.vz - d.vz) * (c.z - d.z)) / q;
        if (sep > 0.8) {
          d.vx += (c.x - d.x) / q * 2.5; d.vz += (c.z - d.z) / q * 2.5;
          d.act('dive', 0.5);
          this.attempt(d, c, -0.36, true);
          if (this.carrier === c && !this.over()) { d.busy = 1.3; d.down = false; }
        }
      }
      if (this.over() || this.carrier !== c) return;
    }
  }

  private attempt(d: Body, c: Body, bonus: number, diving = false): void {
    if (this.move === 'slide' && this.moveT > 0) return;
    d.tackleCd = 1.0;
    const tackle = Math.max(d.r.tackle, 52);
    let p = 0.8 + bonus + (tackle - 74) * 0.007 - (c.r.break_tackle - 68) * 0.0035 - (c.r.strength - d.r.strength) * 0.0008;
    // is the tackler in front of him?
    const v = c.speed, ahead = v > 1 ? ((d.x - c.x) * c.vx + (d.z - c.z) * c.vz) / (v * (d.dist(c) || 1)) : 0;
    if (this.move !== 'none' && this.moveT > 0) {
      const f = 0.25 + 0.75 * Math.min(1, this.fresh + 0.4);
      const str = clamp(c.r.strength / 65, 0.6, 1.35), agi = clamp(c.r.agility / 80, 0.55, 1.2);
      if (this.move === 'juke') p -= 0.3 * f * agi;
      else if (this.move === 'spin') p -= 0.27 * f * agi;
      else if (this.move === 'stiff') p -= (Math.abs(ahead) < 0.8 ? 0.3 : 0.12) * f * str;
      else if (this.move === 'truck') p -= ahead > 0.3 ? 0.3 * f * str : 0;
      else if (this.move === 'hurdle') p += diving ? -0.55 * f : 0.08;
    }
    if (c === this.qb && !this.isRun && !this.thrown && c.z <= this.losZ) p += 0.1;
    // wrapping up a man at speed with grass around him is harder than in the pile
    const loose = !this.thrown && !this.sneak && c.off && c.z > this.losZ + 4 && v > 4.5 && this.alone(d, c);
    if (loose) p -= d.deep ? 0.52 : 0.42; // one on one with grass around: this is where long gains come from
    if (!this.rng.chance(clamp(p, 0.04, 0.97))) {
      if (bonus > -0.5) { d.busy = 0.9; d.act('fall', 0.6); if (this.move === 'none') c.act('hit', 0.4); const keep = loose ? 0.98 : 0.74; c.vx *= keep; c.vz *= keep; }
      return;
    }
    d.down = true; d.act('tackle', 9);
    if (!this.detail.tackler) this.detail.tackler = d.p;
    let fum = 0.011 * clamp(1 + (75 - c.r.carry) / 30, 0.45, 2.6);
    if (this.move === 'truck' || this.move === 'hurdle' || this.move === 'spin') fum *= 1.8;
    if (this.protecting) fum *= 0.35;
    if (c === this.qb && !this.isRun && !this.thrown && c.z <= this.losZ) fum *= 3;
    if (!this.returning && this.rng.chance(fum)) { this.fumble(c, d); return; }
    // he falls forward with whatever he had
    const forward = c.off ? Math.max(0, c.vz) : Math.max(0, -c.vz);
    const fall = forward * (this.move === 'truck' ? 0.2 : 0.1) - (ahead > 0.6 && d.mass >= c.mass ? 0.2 : 0);
    const z = c.z + (c.off ? fall : -fall);
    if (c.off && !this.turnover && this.flagRng.chance(FOUL.faceMask * (diving || ahead < -0.3 ? 1.6 : 1))) {
      this.flag({ on: 'defense', code: 'face_mask', yards: 15, autoFirst: true, enforce: z > this.losZ ? 'end' : 'previous' });
    }
    c.act('fall', 9);
    this.down(c, 'tackled', z);
  }

  /** Is this tackler the only one there? */
  private alone(d: Body, c: Body): boolean {
    for (const q of this.def) if (q !== d && !q.down && !q.eng && q.busy <= 0 && q.dist(c) < 4) return false;
    return true;
  }

  private fumble(c: Body, d: Body): void {
    this.detail.fumbler = c.p;
    this.mode = 'loose';
    this.carrier = null;
    c.act('fall', 9); c.busy = 1.2;
    this.moveT = 0; this.move = 'none';
    d.busy = 0.8; d.down = false;
    this.bx = c.x; this.bz = c.z; this.by = 1;
    this.bvx = this.rng.normal(c.vx * 0.5, 2.5); this.bvz = this.rng.normal(c.vz * 0.3, 2.5); this.bvy = 2;
    this.flightT = 0;
  }

  // ---------------------------------------------------------------- the whistle
  private end(end: 'tackled' | 'out_of_bounds' | 'incomplete', z: number, outOfEndZone = false): void {
    if (this.view.phase === 'dead') return;
    const on = this.s.state.ballOn;
    const spot = z - 10;
    const scrimmageYards = spot >= 100 ? 100 - on : spot <= 0 ? -on : clamp(Math.round(z - this.losZ), 1 - on, 99 - on);
    const behind = !this.isRun && !this.thrown && (this.turnover === 'fumble' ? this.detail.fumbler === this.qb.p && this.turnAt <= on
      : this.carrier === this.qb && z <= this.losZ + 0.001);
    const type: PlayOutcome['type'] = this.thrown ? 'pass' : behind ? 'sack' : 'run';
    const d = this.detail;
    const o: PlayOutcome = { type, end: end === 'incomplete' ? 'incomplete' : end, duration: Math.max(1, Math.round(this.elapsed)), yards: 0 };
    if (this.turnover) {
      const t: Turnover = { type: this.turnover, at: this.turnAt };
      if (outOfEndZone) t.outOfEndZone = true;
      else {
        // yards back toward the offence's goal; 100 - at + returnYards is where the new team ends up
        const final = spot <= 0 ? 0 : clamp(Math.round(spot), 1, 99);
        t.returnYards = this.turnAt - (spot >= 100 ? 100 : final);
        d.returnYards = t.returnYards;
      }
      o.turnover = t;
      o.yards = this.turnover === 'interception' ? 0 : clamp(this.turnAt - on, -on, 100 - on);
      o.end = 'tackled';
    } else if (end !== 'incomplete') o.yards = scrimmageYards;
    if (type === 'sack') { d.sacker = d.tackler; delete d.rusher; delete d.passer; delete d.receiver; d.passer = this.qb.p; }
    else if (type === 'run') {
      d.concept = this.isRun ? this.s.offPlay.concept : 'Scramble';
      if (!d.rusher) d.rusher = this.qb.p;
    } else delete d.rusher;
    if (this.flags.length) o.penalties = this.flags;
    this.result = { outcome: o, detail: d };
    this.view.phase = 'dead';
    for (const b of this.all) b.eng = null;
    this.publish();
  }

  private settleDown(): void {
    if (this.deadFor > 3) return;
    this.deadFor += TICK;
    if (this.mode === 'flight' && this.result?.outcome.end === 'incomplete') { // let the dead ball fall
      this.bvy -= G * TICK;
      this.bx += this.bvx * TICK; this.bz += this.bvz * TICK; this.by = Math.max(0.15, this.by + this.bvy * TICK);
      if (this.by <= 0.15) { this.bvx *= 0.9; this.bvz *= 0.9; this.bvy = 0; }
    }
    for (const b of this.all) {
      b.vx *= 0.94; b.vz *= 0.94;
      b.x = clamp(b.x + b.vx * TICK, 0, WIDTH); b.z = clamp(b.z + b.vz * TICK, 0, 120);
      if (b.animT > 0) b.animT -= TICK;
    }
    this.separate();
    this.publish();
  }

  // ---------------------------------------------------------------- what the screen sees
  private openness(r: Body): number {
    const qb = this.qb;
    const t = 0.2 + r.dist(qb) / 22;
    this.predict(r, t);
    const x = this.pred.x, z = this.pred.z, lx = x - qb.x, lz = z - qb.z, len = lx * lx + lz * lz || 1;
    let min = 9, lane = 1;
    for (const d of this.def) {
      if (d.down) continue;
      const k = Math.min(t, 0.4);
      // a long throw gives him time to close what looks like room now
      const m = Math.hypot(d.x + d.vx * k - x, d.z + d.vz * k - z) - Math.max(0, t - 0.55) * 3;
      if (m < min) min = m;
      const f = ((d.x - qb.x) * lx + (d.z - qb.z) * lz) / len;
      if (f > 0.15 && f < 0.75 && !d.eng && Math.hypot(d.x - qb.x - lx * f, d.z - qb.z - lz * f) < 0.9) lane = 0.6;
    }
    return clamp((min - 0.4) / 3, 0, 1) * lane;
  }

  private publish(): void {
    const v = this.view;
    for (const b of this.all) {
      const s = b.speed, p = b.view;
      p.x = b.x; p.z = b.z; p.heading = b.heading; p.speed = s;
      if (v.phase === 'presnap') { if (s > 0.3 && this.shifts.length) { p.anim = s < 3 ? 'walk' : s < 8 ? 'jog' : 'sprint'; continue; } if (this.moving && b === this.controlled) { p.anim = 'walk'; p.speed = 2; continue; } p.anim = b === this.qb || !(b.off ? OL_SLOTS.has(b.slot) : b.slot.startsWith('D')) ? 'idle' : 'stance'; continue; }
      if (b.animT > 0) p.anim = b.anim;
      else if (b.down) p.anim = 'fall';
      else if (b.eng) p.anim = 'block';
      else if (b.busy > 0 && b.anim === 'fall') p.anim = 'fall';
      else if (s < (p.anim === 'idle' ? 0.45 : 0.25)) p.anim = 'idle';
      else if (b.vx * Math.sin(b.heading) + b.vz * Math.cos(b.heading) < -0.5 && s < 5.7) p.anim = 'backpedal';
      else { // a little give at each change of gait, so it does not flicker
        const walk = p.anim === 'walk' ? 2.7 : 2.2, jog = p.anim === 'jog' ? 6.3 : p.anim === 'sprint' ? 5.6 : 6;
        p.anim = s < walk ? 'walk' : s < jog ? 'jog' : 'sprint';
      }
    }
    const ball = v.ball, c = this.carrier;
    if (v.phase === 'presnap') { ball.x = this.center.x; ball.y = 0.2; ball.z = this.losZ; ball.heldBy = undefined; }
    else if (c && this.mode === 'held') { ball.x = c.x; ball.z = c.z; ball.y = c.down ? 0.3 : 1.1; ball.heldBy = c.p.id; }
    else { ball.x = this.bx; ball.y = this.by; ball.z = this.bz; ball.heldBy = undefined; }
    v.carrier = c ? c.p.id : null;
    v.controlled = this.controlled ? this.controlled.p.id : null;
    v.elapsed = this.elapsed;
    const open = v.phase !== 'dead' && !this.isRun && !this.thrown && c === this.qb && this.qb.z <= this.losZ + 0.3;
    if (!open) { v.receivers.length = 0; return; }
    for (let i = 0; i < this.receiverBodies.length; i++) {
      const b = this.receiverBodies[i]!, t = this.targets[i]!;
      t.x = b.x; t.z = b.z;
      if (v.phase === 'presnap') t.open = 1;
      else if (this.tick % 6 === i) t.open = this.openness(b);
      v.receivers[i] = t;
    }
  }
}
