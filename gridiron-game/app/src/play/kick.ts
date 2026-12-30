/** Live kickoffs, punts, field goals and extra points. The KICKING team always attacks +z; a return runs toward -z.
 *  The meter sets how the ball leaves the foot; everything after that is what the ball and 22 bodies do.
 *  Seeded, fixed 1/60 s ticks, no DOM. */
import type { Detail } from '../sim/playmodel';
import { makeRng, type Rng } from '../sim/rng';
import { RULES, trySpot, type KickInfo, type PlayOutcome } from '../sim/rules';
import type { Player } from '../sim/types';
import { athleticism, Body, CENTRE, clamp, TICK, WIDTH } from './body';
import { KICK_MOTION } from './kick-motion';
import type { KickInput, KickKind, KickMeter, KickSetup, KickView, LiveKick } from './kick-types';
import { NO_INPUT, type LiveResult } from './types';

export const NO_KICK_INPUT: KickInput = { ...NO_INPUT, aimX: 0, kick: false, fairCatch: false };

const G = 10.72;                  // yards per second per second
const BAR = 10 / 3;               // crossbar height, yards
const POST = 6.17 / 2;            // half the width between the posts
const SWEEP = 1.1;                // seconds for the meter to run from one end to the other
const CLOCK = 10;                 // the person's play clock on the meter: everything must finish within 25 s
const SWEET = 0.3;                // where on the bar accuracy is perfect
const SLIP = 0.5;                 // radians of aim lost per unit of the bar missed by
const AIM = 0.3;                  // radians at full stick
const RUN_UP = { x: 2.8, z: -7.2, seconds: 1.4 };    // kickoff: where the kicker starts, from the ball, and how long he takes to reach his plant
const STEPS = { x: 2, z: -2.9, seconds: 0.68 };      // the same on a kick at the posts
const PUNT = { hit: 0.48, drop: 0.3, reach: 0.86, high: 0.82, steps: 0.72 }; // seconds into the clip of the hit, seconds the ball falls, yards ahead of him and up where he meets it
const ROTATE = 1.6;               // presses of the switch button this close together keep moving on to somebody new

/** The tuning knobs, set against sim/tuning.ts by test/kick.test.ts. */
const K = {
  fgSigma: 0.054,                 // CPU aim scatter of an average kicker, radians
  fgRange: 65,                    // yards an average leg clears the bar from at full power
  slipFg: 0.0017, slipPunt: 0.0010, // chance per rusher of coming clean
  koCarry: 67, puntCarry: 69, puntHang: 4.4, koHang: 4.0,
  holdKo: 2.5, holdPunt: 1.1,     // seconds an even block lasts
  tackle: 0.8,
  muff: 0.006, fumble: 0.008,
};

type Role = 'kicker' | 'holder' | 'snapper' | 'cover' | 'protect' | 'returner' | 'block' | 'rush';
type Mode = 'held' | 'air' | 'loose' | 'kickedAway';
type Move = 'none' | 'juke' | 'spin' | 'stiff' | 'truck' | 'hurdle' | 'dive';

interface Man { b: Body; role: Role; lane: number; slipped: boolean }

const fold = (x: number): number => { const m = ((x % 2) + 2) % 2; return m > 1 ? 2 - m : m; };
/** Normal cumulative distribution, good enough for a meter readout. */
const phi = (z: number): number => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.39894228 * Math.exp(-z * z / 2) * t * (0.31938153 + t * (-0.35656378 + t * (1.78147794 + t * (-1.82125598 + t * 1.33027443))));
  return z > 0 ? 1 - d : d;
};

export class Kick implements LiveKick {
  readonly view: KickView;
  result: LiveResult | null = null;
  private readonly rng: Rng;
  private readonly men: Man[] = [];
  private readonly kickers: Man[] = [];
  private readonly others: Man[] = [];
  private readonly kicker: Man;
  private readonly returner: Man;
  private readonly losZ: number;          // line of scrimmage or kick spot
  private readonly ballOn: number;
  private readonly spotZ: number;         // where the foot meets the ball
  private readonly place: boolean;        // field goal or extra point
  private readonly scrim: boolean;        // there is a snap
  private readonly kickAt: number;        // seconds from the meter finishing to the ball leaving the foot
  private readonly wind: { x: number; z: number };
  private readonly detail: Detail = {};
  private readonly meter: KickMeter;
  private readonly cmd: KickInput = { ...NO_KICK_INPUT };
  private readonly cpu: KickInput = { ...NO_KICK_INPUT };

  // the CPU's intentions, drawn once from the kicker's ratings
  private readonly cpuPower: number;
  private readonly cpuError: number;
  private readonly cpuAim: number;

  private acc = 0;
  private total = 0;        // every tick, meter included
  private stageT = 0;
  private t = -1;           // seconds since the meter finished; < 0 while it runs
  private error = 0;        // radians off the aim
  private deadFor = 0;

  private mode: Mode = 'held';
  private carrier: Man | null = null;
  private controlled: Man | null = null;
  private bx = CENTRE; private by = 0.16; private bz = 0;
  private bvx = 0; private bvy = 0; private bvz = 0;
  private kicked = false;
  private landX = CENTRE; private landZ = 0; private hang = 1; private airT = 0;
  private blocked = false;
  private muffed = false;
  private fairCaught = false;
  private letGo = false;                  // the returner is leaving a punt alone
  private looseT = 0;
  private fielder: Man | null = null;      // a team mate going for a ball the returner has left
  private lately: Man[] = []; private switchedAt = -9;           // the men just switched away from
  private lunger: Man | null = null; private lungeT = 0; private diving = false;

  private caughtZ = 0;                    // where the return started
  private returning = false;
  private runT = 0;
  private move: Move = 'none';
  private moveT = 0;
  private fresh = 1;
  private movedAt = -9;

  constructor(private readonly s: KickSetup) {
    this.rng = makeRng(s.seed);
    const kind = s.kind;
    this.place = kind === 'field_goal' || kind === 'extra_point';
    this.scrim = this.place || kind === 'punt';
    this.ballOn = kind === 'extra_point' ? trySpot('extra_point', s.state.tryOffset) : clamp(s.state.ballOn, 1, 99);
    this.losZ = 10 + this.ballOn;
    this.spotZ = this.losZ - (this.place ? RULES.FG_HOLD_DEPTH : kind === 'punt' ? 13 : 0);
    this.kickAt = this.place ? 1.3 : kind === 'punt' ? 2.0 : RUN_UP.seconds + KICK_MOTION.hit;
    this.wind = s.wind ?? { x: 0, z: 0 };

    this.build();
    for (const side of [this.kickers, this.others]) {
      const edge = athleticism(side.map((m) => m.b.p));
      for (const m of side) m.b.rate(edge);
    }
    this.kicker = this.kickers.find((m) => m.role === 'kicker')!;
    this.returner = this.others.find((m) => m.role === 'returner') ?? this.others[this.others.length - 1]!;
    this.detail.kicker = this.kicker.b.p;
    if (!this.place) this.detail.returner = this.returner.b.p;
    if (this.place) this.detail.distance = this.fgDistance();

    const q = this.kicker.b.p.r, rng = this.rng;
    const sigma = clamp(K.fgSigma - (q.kick_acc - 85) * 0.001, 0.02, 0.1) * (kind === 'extra_point' ? 1.25 : 1);
    // reaching for distance costs some straightness
    this.cpuError = rng.normal(0, this.place ? sigma * (1 + Math.max(0, this.fgDistance() - 45) * 0.014) : kind === 'punt' ? 0.035 : 0.04);
    let aim = 0, power = 0.95;
    if (this.place) {
      // lean into the wind, not always by enough
      const flight = this.fgDistance() / 24;
      aim = -Math.atan2(this.wind.x * 0.6 * flight * rng.normal(1, 0.25), this.fgDistance()) / AIM;
      power = clamp(rng.normal(0.93, 0.03), 0.7, 1);
    } else if (kind === 'punt') {
      // go for distance, or drop it inside the twenty
      let gross = K.puntCarry + (q.kick_power - 87) * 0.25 - 9;
      if (this.ballOn + gross > 90) gross = Math.max(18, 100 - this.ballOn - rng.int(5, 17));
      power = this.powerFor(gross + 9);
      power = clamp(power + rng.normal(0, 0.045), 0.05, 1);
      aim = rng.normal(0, 0.25);
      if (rng.chance(0.14)) aim = (rng.chance(0.5) ? 1 : -1) * (0.55 + rng.next() * 0.45);
    } else if (kind === 'kickoff') {
      const carry = 100 - this.ballOn - rng.normal(2.3, 2) + (q.kick_power - 87) * 0.25;
      power = clamp(this.powerFor(carry) + rng.normal(0, 0.075), 0.05, 1);
      aim = rng.normal(0, 0.36);
    } else {
      power = clamp(rng.normal(0.5, 0.15), 0.2, 0.85);
      aim = (rng.chance(0.5) ? 1 : -1) * (2.0 + rng.next() * 0.8);
    }
    this.cpuPower = power;
    this.cpuAim = clamp(aim, -1, 1);

    this.meter = { stage: 'aim', value: 0, power: 0, sweet: this.sweetBand(), aimX: 0, distance: 0, chance: 0 };
    this.bz = this.losZ;
    if (this.scrim) this.carrier = this.kickers.find((m) => m.role === 'snapper')!;
    if (s.user === 'kicking') this.controlled = this.kicker;
    else if (s.user === 'receiving') this.controlled = this.place ? this.others[4]! : this.returner;

    this.view = {
      kind, meter: this.meter, phase: 'presnap', players: this.men.map((m) => m.b.view), ball: { x: CENTRE, y: 0.16, z: this.losZ },
      controlled: null, carrier: null, receivers: [], losZ: this.losZ, offTeam: s.kickingSide === 'home' ? 0 : 1,
      firstDownZ: Math.min(110, this.losZ + (this.scrim ? s.state.distance : 10)), elapsed: 0, total: 0, coming: false,
    };
    this.readMeter();
    this.publish();
  }

  // ---------------------------------------------------------------- who is out there
  private build(): void {
    const s = this.s, kl = s.kicking, rl = s.receiving, los = this.losZ;
    const used = new Set<string>();
    const pick = (l: KickSetup['kicking'], want: Player | undefined): Player => {
      const pool = [l.CB, l.OLB, l.ILB, [l.SS, l.FS], l.WR, l.TE, l.RB, [l.FB], l.DE, l.OL, l.DT, [l.LS, l.K, l.P, l.KR], l.QB].flat() as Player[];
      const p = want && !used.has(want.id) ? want : pool.find((q) => !used.has(q.id)) ?? want ?? pool[0]!;
      used.add(p.id);
      return p;
    };
    const add = (p: Player, kicking: boolean, role: Role, x: number, z: number): Man => {
      const team = (s.kickingSide === 'home') === kicking ? 0 : 1;
      const b = new Body(p, kicking, team);
      b.x = b.ax = clamp(x, 1, WIDTH - 1); b.z = b.az = clamp(z, 1, 119); b.heading = kicking ? 0 : Math.PI;
      const m = { b, role, lane: b.x, slipped: false };
      this.men.push(m); (kicking ? this.kickers : this.others).push(m);
      return m;
    };
    const k = pick(kl, s.kind === 'punt' ? kl.P : kl.K);
    if (!this.scrim) {
      add(k, true, 'kicker', CENTRE + RUN_UP.x, los + RUN_UP.z);
      const cov = [kl.CB[2], kl.ILB[0], kl.OLB[0], kl.SS, kl.TE[1] ?? kl.TE[0], kl.ILB[1], kl.OLB[1], kl.FS, kl.WR[3] ?? kl.WR[2], kl.CB[3] ?? kl.CB[1]];
      cov.forEach((p, i) => {
        const x = i < 5 ? 4 + i * 4.6 : CENTRE + 4.5 + (i - 5) * 4.6;
        add(pick(kl, p), true, 'cover', x, los - (s.kind === 'onside' ? 2 : 1));
      });
    } else {
      const deep = s.kind === 'punt' ? 14 : RULES.FG_HOLD_DEPTH;
      add(k, true, 'kicker', CENTRE + (this.place ? STEPS.x : 0), los - deep + (this.place ? STEPS.z : -1.6));
      add(pick(kl, kl.LS), true, 'snapper', CENTRE, los - 0.6);
      const line = [-6, -4, -2, 2, 4, 6];
      const men = [kl.TE[0], kl.OL[0], kl.OL[1], kl.OL[3], kl.OL[4], kl.TE[1] ?? kl.FB];
      line.forEach((x, i) => add(pick(kl, men[i]), true, 'protect', CENTRE + x * (this.place ? 0.75 : 0.9), los - 0.7));
      if (this.place) {
        add(pick(kl, kl.QB[1] ?? kl.P), true, 'holder', CENTRE - 0.7, los - deep).b.heading = Math.PI / 2;
        add(pick(kl, kl.FB), true, 'protect', CENTRE - 6, los - 1.6);
        add(pick(kl, kl.ILB[0]), true, 'protect', CENTRE + 6, los - 1.6);
      } else {
        add(pick(kl, kl.CB[2]), true, 'cover', 4, los - 0.7);             // gunners
        add(pick(kl, kl.CB[3] ?? kl.WR[2]), true, 'cover', WIDTH - 4, los - 0.7);
        add(pick(kl, kl.FB), true, 'protect', CENTRE - 1.5, los - 5);
      }
    }
    used.clear();
    const kr = pick(rl, rl.KR);
    if (s.kind === 'kickoff') {
      add(kr, false, 'returner', CENTRE, los + 100 - this.ballOn - 4);
      const spots: [number, number][] = [[10, 16], [21, 16], [32, 16], [43, 16], [16, 27], [27, 25], [37, 27], [18, 42], [35, 42], [CENTRE, 36]];
      const men = [rl.ILB[0], rl.OLB[0], rl.OLB[1], rl.TE[0], rl.ILB[1], rl.SS, rl.FB, rl.CB[2], rl.WR[2], rl.TE[1]];
      spots.forEach(([x, z], i) => add(pick(rl, men[i]), false, 'block', x, los + z));
    } else if (s.kind === 'onside') {
      add(kr, false, 'returner', CENTRE, los + 40);
      const spots: [number, number][] = [[5, 11], [12, 12], [19, 11], [34, 11], [41, 12], [48, 11], [10, 17], [27, 16], [43, 17], [27, 25]];
      const men = [rl.WR[0], rl.WR[1], rl.TE[0], rl.CB[0], rl.CB[1], rl.WR[2], rl.RB[0], rl.FS, rl.SS, rl.ILB[0]];
      spots.forEach(([x, z], i) => add(pick(rl, men[i]), false, 'block', x, los + z));
    } else if (s.kind === 'punt') {
      add(kr, false, 'returner', CENTRE, Math.min(114, los + 45));
      for (const [i, x] of [4, WIDTH - 4].entries()) add(pick(rl, rl.CB[i]), false, 'block', x, los + 1.5); // jammers
      const men = [rl.DE[0], rl.DT[0], rl.OLB[0], rl.ILB[0], rl.ILB[1], rl.OLB[1], rl.DE[1], rl.SS];
      [-7, -5, -3, -1, 1, 3, 5, 7].forEach((x, i) => add(pick(rl, men[i]), false, i % 4 === 3 ? 'block' : 'rush', CENTRE + x, los + 1));
    } else {
      const men = [rl.DE[0], rl.DT[0], rl.DT[1], rl.DE[1], rl.OLB[0], rl.OLB[1], rl.ILB[0], rl.ILB[1], rl.CB[0], rl.CB[1]];
      [-7, -4.6, -2.3, 0, 2.3, 4.6, 7, 1.1].forEach((x, i) => add(pick(rl, men[i]), false, 'rush', CENTRE + x, los + (i === 7 ? 1.8 : 0.9)));
      for (const [i, x] of [-11, 11].entries()) add(pick(rl, men[8 + i]), false, 'rush', CENTRE + x, los + 1);
      add(kr, false, 'returner', CENTRE, Math.min(118, los + 14));
    }
    for (const m of this.men) m.b.react = clamp(0.24 + (75 - m.b.p.r.awareness) * 0.004 + this.rng.next() * 0.1, 0.1, 0.6);
  }

  // ---------------------------------------------------------------- the meter
  private fgDistance(): number { return 100 - this.ballOn + RULES.FG_EXTRA_YARDS; }
  private fgRange(power: number): number { return (K.fgRange + (this.kicker.b.p.r.kick_power - 87) * 0.4) * (0.35 + 0.65 * power); }
  /** Yards the ball carries from the foot at this power. */
  private reach(power: number): number {
    const kp = this.kicker.b.p.r.kick_power - 87;
    if (this.s.kind === 'onside') return 7 + 11 * power;
    if (this.s.kind === 'punt') return (K.puntCarry + kp * 0.35) * (0.3 + 0.7 * power);
    return (K.koCarry + kp * 0.4) * (0.35 + 0.65 * power);
  }
  private powerFor(carry: number): number {
    const full = this.reach(1), floor = this.s.kind === 'punt' ? 0.3 : 0.35;
    return clamp((carry / full - floor) / (1 - floor), 0.05, 1);
  }
  private sweetBand(): [number, number] {
    const acc = this.kicker?.b.p.r.kick_acc ?? 80;
    let half = clamp(0.055 + (acc - 70) * 0.0016, 0.035, 0.1);
    half *= this.place ? clamp(45 / this.fgDistance(), 0.7, 1.5) : 1.1;
    if (this.s.user === 'kicking') half *= [1.3, 1.15, 1, 0.85][this.s.difficulty]!;
    return [SWEET - half, SWEET + half];
  }

  private readMeter(): void {
    const m = this.meter;
    const power = m.stage === 'aim' ? 1 : m.stage === 'power' ? m.value : m.power;
    if (this.place) {
      const d = this.fgDistance(), flight = d / 24;
      const off = d * Math.tan(m.aimX * AIM) + this.wind.x * 0.6 * flight, sd = d * 0.022;
      m.distance = d;
      const reach = phi((this.fgRange(1) - d) / 2);
      m.chance = clamp((phi((POST - off) / sd) - phi((-POST - off) / sd)) * reach * 0.99, 0, 1);
    } else {
      m.distance = Math.round(this.reach(power) + this.wind.z * 2 - (this.s.kind === 'punt' ? this.losZ - this.spotZ - 6 : 0));
      m.chance = 0;
    }
  }

  private meterTick(press: boolean, aimX: number): void {
    const m = this.meter, mine = this.s.user === 'kicking';
    this.stageT += TICK;
    if (m.stage === 'aim') {
      m.aimX = clamp(mine ? aimX : this.cpuAim, -1, 1);
      if (press) { m.stage = 'power'; this.stageT = 0; m.value = 0; }
    } else if (m.stage === 'power') {
      m.value = fold(this.stageT / SWEEP);
      if (press) { m.power = m.value; m.stage = 'accuracy'; this.stageT = 0; }
    } else if (m.stage === 'accuracy') {
      m.value = fold(m.power - this.stageT / SWEEP);
      if (press) {
        const [lo, hi] = m.sweet;
        const miss = m.value > hi ? m.value - hi : m.value < lo ? m.value - lo : 0;
        this.error = clamp(miss * SLIP, -0.16, 0.16);
        this.strike();
      }
    }
    // nobody pressed in time: a hurried, weak kick
    if (mine && m.stage !== 'done' && this.total >= CLOCK) {
      if (m.stage !== 'accuracy') m.power = 0.45;
      this.error = (this.rng.chance(0.5) ? 1 : -1) * (0.03 + this.rng.next() * 0.07);
      this.strike();
    }
    this.readMeter();
  }

  private strike(): void {
    this.meter.stage = 'done';
    this.t = 0;
    this.view.phase = 'live';
    // protection: once in a while a rusher comes clean
    const lineRate = this.place ? K.slipFg : K.slipPunt;
    for (const r of this.others) {
      if (!this.scrim || r.role !== 'rush') continue;
      let best: Man | null = null;
      for (const o of this.kickers) if (o.role === 'protect' && (!best || Math.abs(o.b.x - r.b.x) < Math.abs(best.b.x - r.b.x))) best = o;
      const edge = r.b.r.block_shed - (best?.b.r.pass_block ?? 60);
      r.slipped = this.rng.chance(lineRate * clamp(Math.exp(edge / 18), 0.4, 3));
    }
  }

  /** The presses a CPU kicker makes on this meter. */
  private cpuMeter(o: KickInput): void {
    const m = this.meter;
    o.aimX = this.cpuAim;
    if (m.stage === 'aim') o.kick = this.total > 0.5;
    else if (m.stage === 'power') o.kick = m.value >= this.cpuPower - TICK / SWEEP / 2;
    else if (m.stage === 'accuracy') {
      const [lo, hi] = m.sweet;
      const want = this.cpuError > 0 ? hi + this.cpuError / SLIP : this.cpuError < 0 ? lo + this.cpuError / SLIP : SWEET;
      o.kick = m.value <= clamp(want, 0.005, 0.99) + TICK / SWEEP / 2;
    }
  }

  // ---------------------------------------------------------------- the loop
  step(dtSec: number, input: KickInput): void {
    const c = this.cmd, mine = this.s.user !== 'none' ? input : NO_KICK_INPUT;
    c.moveX = mine.moveX; c.moveZ = mine.moveZ; c.sprint = mine.sprint; c.aimX = mine.aimX;
    c.kick ||= mine.kick; c.fairCatch ||= mine.fairCatch; c.spin ||= mine.spin; c.stiffArm ||= mine.stiffArm;
    c.hurdle ||= mine.hurdle; c.truck ||= mine.truck; c.dive ||= mine.dive; c.tackle ||= mine.tackle; c.switchPlayer ||= mine.switchPlayer;
    if (mine.juke) c.juke = mine.juke;
    this.acc += Math.min(0.25, Math.max(0, dtSec));
    while (this.acc >= TICK - 1e-9) {
      this.acc -= TICK;
      this.tick();
      c.kick = c.spin = c.stiffArm = c.hurdle = c.truck = c.dive = c.tackle = c.switchPlayer = false;
      c.juke = 0;
      if (this.t < 0) c.fairCatch = false;
    }
  }

  private tick(): void {
    if (this.result) { this.settle(); return; }
    this.total += TICK;
    this.view.total = this.total;
    if (this.cmd.switchPlayer && this.s.user === 'receiving' && this.place && !this.returning) this.nextRusher();
    if (this.t < 0) {
      let press = this.cmd.kick;
      if (this.s.user !== 'kicking') { const o = this.cpu; this.cpuMeter(o); press = o.kick; o.kick = false; }
      this.meterTick(press, this.cmd.aimX);
      if (this.t < 0) { this.publish(); return; }
    }
    this.t += TICK;
    if (this.scrim || this.returning) this.view.elapsed += TICK; // a kickoff takes no time off the clock until it is fielded
    for (const m of this.men) {
      const b = m.b;
      if (b.busy > 0) b.busy -= TICK;
      if (b.tackleCd > 0) b.tackleCd -= TICK;
      if (b.free > 0) b.free -= TICK;
      if (b.animT > 0) b.animT -= TICK;
    }
    if (this.cmd.switchPlayer && this.s.user === 'kicking') this.rotate();
    if (!this.kicked) this.beforeKick();
    else {
      if (this.moveT > 0) { this.moveT -= TICK; if (this.moveT <= 0) this.moveEnds(); }
      if (this.result) return;
      this.fresh = Math.min(1, this.fresh + TICK * 0.18);
      this.sendFielder();
      for (const m of this.men) this.think(m);
      this.lunge();
      if (this.result) return;
      this.engagements();
      this.ballTick();
    }
    if (this.result) return;
    this.physics();
    this.approach();
    if (this.returning && this.carrier) this.tackles();
    if (this.result) return;
    this.checkBounds();
    if (this.total >= 24.4) this.force();
    this.publish();
  }

  private beforeKick(): void {
    const left = this.kickAt - this.t;
    if (this.scrim) {
      // the snap travels back; the holder spots it, or the punter takes it
      const holder = this.place ? this.kickers.find((m) => m.role === 'holder')! : this.kicker;
      const dur = this.place ? 0.6 : 0.8, f = Math.min(1, this.t / dur);
      const to = this.place ? this.spotZ : this.kicker.b.az + 0.45;
      this.bx = CENTRE; this.bz = this.losZ + (to - this.losZ) * f;
      this.by = this.place ? (f < 1 ? 0.6 - 0.44 * f * f : 0.16) : 0.6 + 0.6 * f;
      // spotted on the turf, or in the punter's hands until he drops it on to his foot
      this.carrier = f >= 1 && !this.place && left > PUNT.drop ? holder : null;
      if (f >= 1 && !this.place && left <= PUNT.drop) {
        const u = clamp(1 - left / PUNT.drop, 0, 1), k = this.kicker.b;
        this.bx = CENTRE; this.bz = k.z + 0.42 + (this.spotZ - k.z - 0.42) * u; this.by = 1.12 - (1.12 - PUNT.high) * u * u;
      }
      if (!this.place && f < 1 && dur - this.t < 0.3 && holder.b.anim !== 'catch') holder.b.act('catch', 0.5); // (a holder is down on the turf already)
    }
    for (const m of this.men) {
      const b = m.b;
      // the person can move his rusher or returner before the ball is kicked; a blocker in his face slows him to a crawl
      if (m === this.controlled && this.s.user === 'receiving' && this.cmd.dive && m.role === 'rush' && b.busy <= 0) { // laying out for the block
        const dx = CENTRE - b.x, dz = this.spotZ + 1 - b.z, l = Math.hypot(dx, dz) || 1;
        b.vx = dx / l * 8; b.vz = dz / l * 8; b.heading = Math.atan2(dx, dz); b.act('dive', 0.6); b.busy = 0.5;
        continue;
      }
      if (b.busy > 0 && b.anim === 'dive') continue;
      if (m === this.controlled && this.s.user === 'receiving' && (this.scrim || left < 0.9) && (this.cmd.moveX || this.cmd.moveZ)) {
        const held = this.kickers.some((o) => o.role === 'protect' && b.dist(o.b) < 1.3);
        const top = b.top * (held ? 0.3 : this.cmd.sprint ? 1 : 0.84);
        b.drive(this.cmd.moveX * top, this.cmd.moveZ * top, TICK);
        continue;
      }
      if (m.role === 'kicker') continue; // see approach()
      if (m.role === 'holder') b.turnTo(Math.PI / 2, TICK);
      else if (!this.scrim) {
        if (m.role === 'cover') { if (left < 0.9) b.seek(m.lane, this.losZ, 3, TICK); else b.drive(0, 0, TICK); } // moving up with the kick
        else b.turnTo(Math.PI, TICK);
      } else if (m.role === 'rush') {
        if (m.slipped) b.seek(CENTRE + (b.x > CENTRE ? 0.6 : -0.6), this.spotZ + 1.4, b.top, TICK);
        else b.seek(CENTRE + (b.ax - CENTRE) * 0.8, this.losZ - 0.3, 2, TICK, 2);
      } else if (m.role === 'protect' && !this.place && this.t > 1) b.seek(b.ax, this.losZ + 14, b.top * 0.8, TICK); // release downfield
      else if (m.role === 'protect') b.seek(b.ax, b.az - 0.8, 2, TICK, 3);
      else if (m.role === 'cover') b.seek(m.lane, this.losZ + (this.t > 0.2 ? 20 : 0), b.top * 0.75, TICK);
      else if (m.role === 'block') { const g = this.kickers.find((o) => o.role === 'cover' && Math.abs(o.b.x - b.x) < 8); if (g) b.seek(g.b.x, g.b.z + 0.8, b.top * 0.8, TICK); }
      else b.turnTo(m.b.off ? 0 : Math.PI, TICK);
    }
    if (this.t >= this.kickAt) this.launch();
  }

  /** The kicker's run-up, plant and swing. He is moved along the motion itself, so his foot meets the ball at the tick it leaves. */
  private approach(): void {
    const b = this.kicker.b;
    if (b.down || b.eng || this.carrier === this.kicker && this.kicked) return;
    const punt = this.scrim && !this.place, hit = punt ? PUNT.hit : KICK_MOTION.hit, clip = this.t - (this.kickAt - hit);
    if (clip > (punt ? 1.1 : KICK_MOTION.seconds)) return;
    const path = KICK_MOTION.path, was = { x: b.x - b.vx * TICK, z: b.z - b.vz * TICK }; // (before this tick's step)
    if (clip >= 0) {
      if (b.anim !== (punt ? 'punt' : 'kick')) b.act(punt ? 'punt' : 'kick', punt ? 1.1 : KICK_MOTION.seconds);
      if (this.kicked) b.busy = Math.max(b.busy, TICK * 2);
      if (punt) { const u = clamp(clip / 0.32, 0, 1); b.x = CENTRE + 0.05; b.z = this.spotZ - PUNT.reach - 0.35 * (1 - u) * (1 - u); }
      else {
        let i = 0;
        while (i < path.length - 2 && clip >= path[i + 1]![0]) i++;
        const p = path[i]!, q = path[i + 1]!, u = clamp((clip - p[0]) / (q[0] - p[0]), 0, 1);
        b.x = CENTRE + p[1] + (q[1] - p[1]) * u; b.z = this.spotZ + p[2] + (q[2] - p[2]) * u;
      }
      b.turnTo(0, TICK);
    } else {
      // from where he stands to the start of the motion, arriving at its speed
      const T = punt ? PUNT.steps : (this.place ? STEPS : RUN_UP).seconds, u = clamp(1 + clip / T, 0, 1);
      const e = punt ? [CENTRE + 0.05, this.spotZ - PUNT.reach - 0.35, 0, 2.2] : [CENTRE + path[0]![1], this.spotZ + path[0]![2], (path[2]![1] - path[0]![1]) / path[2]![0], (path[2]![2] - path[0]![2]) / path[2]![0]];
      const a = u * u * (3 - 2 * u), v = (u * u * u - u * u) * T;
      b.x = b.ax + (e[0]! - b.ax) * a + e[2]! * v; b.z = b.az + (e[1]! - b.az) * a + e[3]! * v;
      if (b.speed > 1) b.turnTo(Math.atan2(b.vx, b.vz), TICK);
    }
    b.vx = (b.x - was.x) / TICK; b.vz = (b.z - was.z) / TICK;
  }

  private launch(): void {
    this.kicked = true;
    const punt = this.s.kind === 'punt';
    for (const m of this.others) {
      if (!m.slipped && !(m === this.controlled && m.role === 'rush')) continue;
      if (m.b.dist({ x: CENTRE, z: this.spotZ + 1 }) < 2.7) { this.block(m); return; }
    }
    const aim = this.meter.aimX * (this.place ? AIM : AIM * 1.8) + this.error, power = this.meter.power;
    this.bx = CENTRE; this.bz = this.spotZ; this.by = punt ? PUNT.high : 0.16;
    this.carrier = null;
    this.mode = 'air';
    this.airT = 0;
    if (this.place) {
      // the elevation is fixed; the leg decides how fast, and so how far it stays above the bar
      const el = 0.66, range = this.fgRange(power) * (1 - 0.25 * Math.abs(this.error)) * clamp(this.rng.normal(1, 0.045), 0.9, 1.1);
      const v = Math.sqrt(G * range * range / (2 * Math.cos(el) ** 2 * Math.max(1, range * Math.tan(el) - BAR)));
      const h = v * Math.cos(el);
      this.bvx = h * Math.sin(aim); this.bvz = h * Math.cos(aim); this.bvy = v * Math.sin(el);
      this.mode = 'kickedAway';
      return;
    }
    const carry = this.reach(power) * (1 - 0.6 * Math.abs(this.error)) * clamp(this.rng.normal(1, punt ? 0.05 : 0.025), 0.85, 1.12);
    const base = this.s.kind === 'onside' ? 1.45 : punt ? K.puntHang : K.koHang;
    // capped so the ball never climbs past about 31 yards, where the camera could not follow
    this.hang = this.s.kind === 'onside' ? base : Math.min(4.7, base * (0.65 + 0.35 * power) * clamp(this.rng.normal(1, 0.04), 0.85, 1.12));
    this.landX = CENTRE + carry * Math.sin(aim) + this.wind.x * this.hang * 0.8;
    this.landZ = this.spotZ + carry * Math.cos(aim) + this.wind.z * this.hang * 0.8;
    this.bvx = (this.landX - this.bx) / this.hang; this.bvz = (this.landZ - this.bz) / this.hang;
    this.bvy = (G * this.hang * this.hang / 2 - this.by) / this.hang;
    this.assignBlocks();
    if (this.s.user === 'kicking') this.takeNearest(null);
  }

  private block(by: Man): void {
    this.blocked = true;
    this.mode = 'loose';
    this.carrier = null;
    by.b.act('hit', 0.4);
    this.bx = CENTRE; this.bz = this.spotZ + 0.5; this.by = 1;
    this.bvx = this.rng.normal(0, 3.5); this.bvz = -this.rng.next() * 6 + 1; this.bvy = 3;
    this.detail.distance = this.place ? this.detail.distance : 0;
    for (const m of this.others) if (m.role === 'rush') m.role = 'block';
    for (const m of this.kickers) if (m.role === 'protect' || m.role === 'holder' || m.role === 'snapper') m.role = 'cover';
    if (this.s.user === 'kicking') this.takeNearest(null);
  }

  private assignBlocks(): void {
    for (const m of this.kickers) {
      if (m.role === 'protect' || m.role === 'snapper' || m.role === 'holder') { m.role = 'cover'; m.b.free = 0; }
      m.lane = m.role === 'kicker' ? CENTRE : clamp(m.b.x, 3, WIDTH - 3);
    }
    if (this.scrim) this.kickers.forEach((m, i) => { if (m.role === 'cover' && Math.abs(m.b.x - CENTRE) < 12) m.lane = 6 + (i * 4.7) % 41; });
    // protectors hold their man for a moment, then everybody runs
    for (const m of this.men) m.b.eng = null;
    const taken = new Set<Man>();
    const blockers = this.others.filter((m) => m.role === 'block' || m.role === 'rush');
    const cover = this.kickers.filter((m) => m.role === 'cover').sort((a, b) => b.b.z - a.b.z || a.b.x - b.b.x);
    for (const c of cover) {
      let best: Man | null = null, score = 1e9;
      for (const b of blockers) {
        if (taken.has(b)) continue;
        const d = Math.abs(b.b.x - c.b.x) + Math.abs(b.b.z - c.b.z) * 0.3;
        if (d < score) { score = d; best = b; }
      }
      if (!best) break;
      taken.add(best); best.role = 'block'; best.b.mark = c.b;
    }
    for (const b of blockers) if (!taken.has(b)) { b.role = 'block'; b.b.mark = this.kicker.b; }
  }

  // ---------------------------------------------------------------- the ball
  private ballTick(): void {
    if (this.mode === 'held') { const c = this.carrier!.b; this.bx = c.x; this.bz = c.z; this.by = 1; return; }
    this.airT += TICK;
    this.bx += this.bvx * TICK; this.bz += this.bvz * TICK;
    this.by += this.bvy * TICK - G * TICK * TICK / 2; this.bvy -= G * TICK;
    if (this.mode === 'kickedAway') this.placeFlight();
    else if (this.mode === 'air') this.kickFlight();
    else this.looseBall();
  }

  private placeFlight(): void {
    const prevZ = this.bz - this.bvz * TICK;
    this.bvx += this.wind.x * 0.6 * 2 / Math.max(1, this.fgDistance() / 24) * TICK;
    if (prevZ < 120 && this.bz >= 120) {
      const f = (120 - prevZ) / (this.bz - prevZ), x = this.bx - this.bvx * TICK * (1 - f), y = this.by - this.bvy * TICK * (1 - f);
      this.finishPlace(y > BAR && Math.abs(x - CENTRE) < POST ? 'good' : 'missed');
    } else if (this.by <= 0.1) this.finishPlace('missed');
  }

  private finishPlace(result: 'good' | 'missed' | 'blocked', extra?: Partial<KickInfo>): void {
    const kick: KickInfo = { result, ...extra };
    if (this.s.kind === 'extra_point') this.finish({ type: 'extra_point', good: result === 'good', kick });
    else this.finish({ type: 'field_goal', kick });
  }

  private kickFlight(): void {
    const onside = this.s.kind === 'onside', left = this.hang - this.airT;
    const r = this.returner.b;
    if (!onside && left < 0.3 && !this.letGo && r.dist({ x: this.landX, z: this.landZ }) < 1.6 && r.anim !== 'catch') r.act('catch', 0.45);
    if (this.bx < 0 || this.bx > WIDTH) {
      // out in the air: spotted where it crossed
      if (!onside) { this.dead('out_of_bounds', this.bz); return; }
      this.onsideOver(false, this.bz); return;
    }
    if (onside && this.by < 2.6 && this.airT > 0.3 && this.scramble()) return;
    if (this.by > 0.6 || left > 0.05) {
      if (this.by > 0.15) return;
    }
    if (onside) { this.bounce(); return; }
    if (this.bz >= 110) { this.dead('touchback', this.bz); return; }
    const f = this.reached(this.fielder) ? this.fielder! : !this.letGo && this.reached(this.returner) ? this.returner : null;
    if (f) { this.fieldIt(f); return; }
    this.bounce();
  }

  private bounce(): void {
    this.mode = 'loose';
    this.by = 0.15;
    const onside = this.s.kind === 'onside';
    const keep = onside ? 0.55 + this.rng.next() * 0.35 : -0.1 + this.rng.next() * 0.7;
    this.bvz = this.bvz * keep + this.rng.normal(0, 1);
    this.bvx = this.bvx * keep + this.rng.normal(0, onside ? 2.5 : 1.6);
    this.bvy = onside ? 2 + this.rng.next() * 4 : 2.5 + this.rng.next() * 2.5;
  }

  private looseBall(): void {
    this.looseT += TICK;
    if (this.by <= 0.15 && this.bvy < 0) {
      this.by = 0.15;
      this.bvy = this.bvy < -2 ? -this.bvy * 0.45 : 0;
      const v = Math.hypot(this.bvx, this.bvz), slow = this.bvy ? 0.75 : Math.max(0, v - 6 * TICK) / (v || 1);
      this.bvx *= slow; this.bvz *= slow;
    }
    const live = !this.blocked && !this.muffed;
    if (this.s.kind === 'onside') {
      if (this.bx < 0 || this.bx > WIDTH) { this.onsideOver(false, this.bz); return; }
      this.scramble(); return;
    }
    if (live && this.bz >= 110) { this.dead(this.s.kind === 'punt' ? 'touchback' : 'rolled_touchback', this.bz); return; }
    if (this.blocked && this.bz <= 10 && (this.bz < 0 || this.bx < 0 || this.bx > WIDTH)) { this.blockedOut(); return; }
    if (this.bx < 0 || this.bx > WIDTH || this.bz < 0) {
      if (this.blocked) this.blockedDead(this.bz);
      else if (this.muffed) this.deadWhereItLies();
      else this.dead('out_of_bounds', this.bz);
      return;
    }
    const still = this.bvy === 0 && Math.hypot(this.bvx, this.bvz) < 0.5;
    if (this.by > 1.5) return;
    if (this.blocked) {
      for (const m of this.others) if (this.looseT > 0.35 && !m.b.down && m.b.dist({ x: this.bx, z: this.bz }) < 1.1) { this.startReturn(m); return; }
      if (this.looseT > 4) this.blockedDead(this.bz);
      return;
    }
    if (this.muffed) {
      for (const m of this.men) {
        if (this.looseT < 0.3 || m.b.down || m.b.busy > 0 || m.b.dist({ x: this.bx, z: this.bz }) > 1 || !this.rng.chance(0.15)) continue;
        if (m.b.off) this.lost(this.bz, m); else this.startReturn(m);
        return;
      }
      if (this.looseT > 3.5) this.deadWhereItLies();
      return;
    }
    if (this.s.kind === 'punt') {
      // the coverage downs it; the returner leaves it alone
      for (const m of this.kickers) {
        if (this.looseT > 0.3 && m.b.dist({ x: this.bx, z: this.bz }) < 1.2 && (this.bz > 100 || Math.hypot(this.bvx, this.bvz) < 4)) { this.dead('downed', this.bz); return; }
      }
      if (!this.letGo && this.s.user !== 'receiving' && this.returner.b.dist({ x: this.bx, z: this.bz }) < 1 && this.looseT > 0.4 && this.bz < 100 && this.coverNear(this.bx, this.bz) > 7) { this.startReturn(this.returner); return; }
      if (this.s.user === 'receiving' && this.controlled === this.returner && (this.cmd.moveX || this.cmd.moveZ) && this.returner.b.dist({ x: this.bx, z: this.bz }) < 1) { this.startReturn(this.returner); return; }
      if (this.reached(this.fielder)) { this.startReturn(this.fielder!); return; }
      if (still || this.looseT > 4) this.deadWhereItLies();
      return;
    }
    // a kickoff on the ground is anybody's ball
    for (const m of this.men) {
      if (m.b.down || m.b.dist({ x: this.bx, z: this.bz }) > 1) continue;
      if (m.b.off) { this.caughtZ = this.bz; this.lost(this.bz, m); } else this.startReturn(m);
      return;
    }
    if (this.reached(this.fielder)) { this.startReturn(this.fielder!); return; }
    // nobody came for it: dead on the spot
    if (this.looseT > 6) this.deadWhereItLies();
  }

  /** Is he close enough to get his hands on the ball? Nobody fields it from further off. */
  private reached(m: Man | null): boolean { return !!m && !m.b.down && m.b.dist({ x: this.bx, z: this.bz }) <= 1.2; }

  /** When the returner leaves a kick, the nearest team mate goes to get it. */
  private sendFielder(): void {
    const kind = this.s.kind, punt = kind === 'punt', mine = this.s.user === 'receiving';
    if (this.place || kind === 'onside' || this.blocked || this.muffed || this.returning) { this.fielder = null; return; }
    const r = this.returner.b, air = this.mode === 'air';
    const at = air ? { x: this.landX, z: this.landZ } : { x: this.bx, z: this.bz };
    const left = this.hang - this.airT;
    const gone = air ? mine && left < 2 && r.dist(at) > r.top * Math.max(0, left) * 0.8 + 1.5
      : this.looseT > 0.25 && r.dist(at) > 2.5 && (mine || !punt) && (!punt || this.coverNear(at.x, at.z) > 6);
    if (!gone) { this.fielder = null; return; }
    if (this.fielder && !this.fielder.b.down) return;
    let best: Man | null = null, d = 1e9;
    for (const m of this.others) {
      if (m === this.returner || m.b.down) continue;
      const q = m.b.dist(at) + (m.b.eng ? 3 : 0);
      if (q < d) { d = q; best = m; }
    }
    this.fielder = best;
    const e = best?.b.eng;
    if (best && e) { e.eng = null; best.b.eng = null; }
  }

  /** An onside kick: first clean hands win it. */
  private scramble(): boolean {
    for (let i = 0; i < this.men.length; i++) {
      const m = this.men[(i * 7 + (this.s.seed & 15)) % this.men.length]!;
      const b = m.b;
      if (b.busy > 0 || Math.hypot(b.x - this.bx, b.z - this.bz) > 0.95) continue;
      if (b.off && this.bz - this.losZ < 10) continue; // it has not gone ten yards
      b.act('catch', 0.4);
      if (this.rng.chance(clamp((b.r.catch - 20) / 90, 0.2, 0.75) * (b.off ? 0.25 : 1))) { this.onsideOver(b.off, this.bz); return true; }
      b.busy = 0.5;
      this.bvx = this.rng.normal(0, 4); this.bvz = this.rng.normal(1, 4); this.bvy = 3; this.mode = 'loose'; this.by = Math.max(this.by, 0.5);
      return false;
    }
    if (this.looseT > 4) { this.onsideOver(false, this.bz); return true; }
    return false;
  }

  private onsideOver(recovered: boolean, z: number): void {
    const distance = clamp(Math.round(z - this.losZ), recovered ? 10 : 1, 99 - this.ballOn);
    this.detail.distance = distance;
    this.finish({ type: 'onside', kick: { result: recovered ? 'recovered' : 'lost', distance } });
  }

  private fieldIt(m: Man): void {
    const r = m.b, punt = this.s.kind === 'punt';
    const near = this.coverNear(r.x, r.z);
    this.caughtZ = clamp(this.bz, 11, 109);
    const fair = punt && this.s.user === 'receiving' ? this.cmd.fairCatch : punt && this.fairCaught;
    const muff = K.muff * clamp(1 + (70 - r.r.catch) / 30, 0.4, 2.5) * (near < 3 && !fair ? 2.2 : 1) * (punt ? 1.3 : 0.6);
    if (this.rng.chance(muff)) {
      this.muffed = true; this.mode = 'loose'; this.looseT = 0; r.busy = 0.7; r.act('fall', 0.5);
      this.bvx = this.rng.normal(0, 3); this.bvz = this.rng.normal(2, 3); this.bvy = 3;
      return;
    }
    if (fair) { this.carrier = m; this.mode = 'held'; this.detail.returner = r.p; this.dead('fair_catch', this.caughtZ); return; }
    this.startReturn(m);
  }

  private startReturn(m: Man, from = this.bz): void {
    this.caughtZ = clamp(from, this.blocked ? 1 : 11, 119);
    this.carrier = m;
    this.mode = 'held';
    this.returning = true;
    this.runT = 0;
    this.detail.returner = m.b.p;
    m.role = 'returner';
    m.b.eng = null; m.b.busy = 0;
    this.bx = m.b.x; this.bz = m.b.z;
    for (const o of this.kickers) o.b.react = Math.min(o.b.react, 0.35);
    if (this.s.user === 'receiving') this.controlled = m;
    else if (this.s.user === 'kicking') this.takeNearest(null);
  }

  /** The switch button: the man nearest the play first, and each press soon after that moves on to the next. */
  private rotate(): void {
    if (this.total - this.switchedAt > ROTATE) this.lately = [];
    if (this.controlled) this.lately.push(this.controlled);
    const was = this.controlled;
    this.takeNearest(null, this.lately);
    if (this.controlled === was) { this.lately = was ? [was] : []; this.takeNearest(was); }
    this.switchedAt = this.total;
  }

  /** Before and during a kick at the posts: along the rush from left to right as the screen shows it. */
  private nextRusher(): void {
    const men = this.others.filter((m) => m.role !== 'returner' && !m.b.down).sort((a, b) => b.b.ax - a.b.ax);
    if (men.length) this.controlled = men[(men.indexOf(this.controlled!) + 1) % men.length]!;
  }

  private takeNearest(not: Man | null, skip: Man[] = []): void {
    const at = this.carrier && this.returning ? this.carrier.b : { x: this.kicked ? this.landX : CENTRE, z: this.kicked ? this.landZ : this.losZ };
    const spot = this.blocked && !this.returning ? { x: this.bx, z: this.bz } : at;
    let best: Man | null = null, d = 1e9;
    for (const m of this.kickers) {
      if (m === not || m.b.down || skip.includes(m)) continue;
      const q = m.b.dist(spot) + (m.b.eng ? 8 : 0) + (m.b.z < spot.z && this.returning ? 4 : 0);
      if (q < d) { d = q; best = m; }
    }
    if (best) this.controlled = best;
  }

  private coverNear(x: number, z: number): number {
    let d = 99;
    for (const m of this.kickers) if (!m.b.down && !m.b.eng) d = Math.min(d, Math.hypot(m.b.x - x, m.b.z - z));
    return d;
  }

  // ---------------------------------------------------------------- what each man does after the kick
  private think(m: Man): void {
    const b = m.b;
    if (b.down) { b.drive(0, 0, TICK); return; }
    if (b.busy > 0 || b.eng) return;
    if (m === this.fielder && !this.returning) {
      const air = this.mode === 'air';
      b.seek(air ? this.landX : this.bx + this.bvx * 0.2, air ? this.landZ : this.bz + this.bvz * 0.2, b.top, TICK, air ? 3.5 : 0);
      this.turn(b);
      return;
    }
    if (this.returning && m === this.carrier) { this.carry(b); return; }
    const user = m === this.controlled && this.s.user !== 'none';
    if (user && this.userSteers(m)) return;
    const car = this.returning ? this.carrier!.b : null;
    if (this.mode === 'loose' && (this.blocked || this.muffed || this.s.kind !== 'punt')) {
      if (this.s.kind === 'onside' || b.dist({ x: this.bx, z: this.bz }) < 15) { b.seek(this.bx + this.bvx * 0.3, this.bz + this.bvz * 0.3, b.top, TICK); this.turn(b); return; }
    }
    if (this.place) { if (this.blocked && car) this.chase(b, car); else b.drive(0, 0, TICK); return; }
    if (b.off) {
      // covering
      if (car) {
        if (this.runT < b.react) b.seek(m.lane, this.caughtZ, b.top * 0.9, TICK);
        else this.chase(b, car, m.lane - CENTRE);
      } else if (m.role === 'kicker' && !this.blocked) b.seek(CENTRE, Math.min(this.landZ - 22, this.losZ + 20), b.top * 0.6, TICK, 1);
      else if (this.mode === 'loose' && this.s.kind === 'punt') b.seek(this.bx + this.bvx * 0.4, this.bz + this.bvz * 0.4, b.top, TICK, 4);
      else {
        // run your lane, then close on where the ball is coming down
        const dz = this.landZ - b.z, f = clamp(1 - dz / 35, 0, 1);
        b.seek(m.lane + (this.landX - m.lane) * f, this.s.kind === 'onside' ? this.landZ : this.landZ - 2, b.top * (this.s.kind === 'onside' ? 1 : 0.94), TICK);
      }
    } else if (m === this.returner && !car) this.settleUnder(b);
    else if (this.s.kind === 'onside' && !car) b.seek(this.landZ - b.z < 8 ? this.landX + (b.x - this.landX) * 0.6 : b.ax, this.landZ, b.top * 0.8, TICK, 2);
    else this.blockFor(m, car);
    this.turn(b);
  }

  private turn(b: Body): void { if (b.speed > 0.6) b.turnTo(Math.atan2(b.vx, b.vz), TICK); }

  private chase(b: Body, car: Body, leverage = 0): void {
    const d = b.dist(car);
    const lead = Math.min(1.2, d / (b.top + 2)) * b.angle;
    // far off he keeps to his side of the runner, so nobody gets outside everybody
    const wide = d > 9 ? clamp(leverage * 0.3, -7, 7) : 0;
    b.seek(clamp(car.x + car.vx * lead + wide, 0, WIDTH), car.z + car.vz * lead, b.top, TICK);
    if (d < 4 && b.animT <= 0 && Math.hypot(car.x + (car.vx - b.vx) * 0.3 - b.x, car.z + (car.vz - b.vz) * 0.3 - b.z) < car.radius + b.radius + 0.4) b.act('tackle', 0.6);
  }

  private blockFor(m: Man, car: Body | null): void {
    const b = m.b;
    let t = b.mark;
    if (!t || t.down || t.eng || (car && t.z < car.z - 3)) {
      let best: Body | null = null, d = 14;
      for (const o of this.kickers) {
        if (o.b.down || o.b.eng || (car && o.b.z < car.z - 2)) continue;
        const q = b.dist(o.b);
        if (q < d) { d = q; best = o.b; }
      }
      t = b.mark = best;
    }
    if (!t) { b.seek(b.x, (car ? car.z : this.landZ) - 8, b.top * 0.8, TICK, 2); return; }
    const gx = car ? car.x : this.landX, gz = car ? car.z : this.landZ;
    const dx = gx - t.x, dz = gz - t.z, l = Math.hypot(dx, dz) || 1, step = Math.min(1.2, l * 0.4);
    b.seek(t.x + t.vx * 0.35 + dx / l * step, t.z + t.vz * 0.35 + dz / l * step, b.top * 0.95, TICK);
  }

  private settleUnder(r: Body): void {
    if (this.mode === 'held') return;
    const punt = this.s.kind === 'punt', left = this.hang - this.airT;
    if (punt && this.mode === 'air' && left < 1.2 && !this.fairCaught && !this.letGo) {
      if (this.landZ > 101 && this.landZ < 110 && this.s.user !== 'receiving') this.letGo = true;
      else this.fairCaught = this.coverNear(this.landX, this.landZ) < 9;
    }
    if (this.mode === 'loose') {
      if (!punt) r.seek(this.bx + this.bvx * 0.3, this.bz + this.bvz * 0.3, r.top, TICK);
      else if (this.letGo || this.coverNear(this.bx, this.bz) < 6) r.seek(r.x + (this.bx > r.x ? -4 : 4), r.z, r.top * 0.6, TICK, 2);
      else r.seek(this.bx, this.bz, r.top * 0.9, TICK, 3);
    } else if (this.letGo) r.seek(this.landX + 5, this.landZ - 6, r.top * 0.7, TICK, 2);
    else r.seek(this.landX, this.landZ, r.top * (r.dist({ x: this.landX, z: this.landZ }) > 6 ? 0.95 : 0.8), TICK, 3.5);
    if (r.speed > 1 && r.dist({ x: this.landX, z: this.landZ }) > 3) this.turn(r); else r.turnTo(Math.PI, TICK);
  }

  /** The person's man, when he is not carrying. Returns false to let him play on by himself. */
  private userSteers(m: Man): boolean {
    const b = m.b, c = this.cmd;
    const car = this.returning ? this.carrier!.b : null;
    if ((c.tackle || c.dive) && b.off && b.tackleCd <= 0 && this.lungeT <= 0) {
      // he goes now: at the runner if he is anywhere near, otherwise the way he is running
      const d = car ? b.dist(car) : 99, near = car && d < 7, lead = Math.min(0.25, d / 12);
      let dx = near ? car.x + car.vx * lead - b.x : c.moveX || c.moveZ ? c.moveX : Math.sin(b.heading), dz = near ? car.z + car.vz * lead - b.z : c.moveX || c.moveZ ? c.moveZ : Math.cos(b.heading);
      const l = Math.hypot(dx, dz) || 1;
      this.diving = c.dive; this.lunger = m; this.lungeT = c.dive ? 0.36 : 0.22;
      const go = Math.max(b.speed, 6) + (c.dive ? 3 : 1);
      dx /= l; dz /= l;
      b.vx = dx * go; b.vz = dz * go; b.heading = Math.atan2(dx, dz);
      b.busy = this.lungeT + TICK; b.act(c.dive ? 'dive' : 'tackle', c.dive ? 0.6 : 0.4);
      return true;
    }
    if (!c.moveX && !c.moveZ) return false;
    const top = b.top * (c.sprint ? 1 : 0.84);
    b.drive(c.moveX * top, c.moveZ * top, TICK);
    this.turn(b);
    return true;
  }

  /** The person's man in the air: he gets there, or he is on the grass. */
  private lunge(): void {
    if (this.lungeT <= 0 || !this.lunger) return;
    this.lungeT -= TICK;
    const b = this.lunger.b, car = this.returning ? this.carrier!.b : null;
    if (b.down) { this.lungeT = 0; return; }
    if (car && b.dist(car) < b.radius + car.radius + (this.diving ? 0.65 : 0.5)) {
      this.lungeT = 0;
      this.attempt(b, car, this.diving ? 0 : 0.08);
      if (!b.down) { b.busy = this.diving ? 1.2 : 0.8; b.vx *= 0.3; b.vz *= 0.3; }
      return;
    }
    if (this.lungeT <= 0) { b.busy = this.diving ? 1.2 : 0.6; b.act(this.diving ? 'fall' : 'hit', 0.6); b.tackleCd = 0.8; b.vx *= 0.25; b.vz *= 0.25; }
  }

  // ---------------------------------------------------------------- the returner
  private carry(b: Body): void {
    this.runT += TICK;
    let o: KickInput = this.cmd;
    if (this.s.user !== 'receiving') { o = this.cpu; this.runner(b, o); }
    if (this.move === 'dive') { b.vx *= 0.975; b.vz *= 0.975; return; }
    if (this.moveT <= 0) this.moves(b, o);
    if ((this.move as Move) === 'dive') return;
    let mx = o.moveX, mz = o.moveZ;
    const l = Math.hypot(mx, mz);
    if (l > 1) { mx /= l; mz /= l; }
    const top = b.top * (o.sprint ? 1 : 0.8);
    b.drive(mx * top, mz * top, TICK);
    if (this.move === 'spin' && this.moveT > 0) b.heading += TICK * 14;
    else if (b.speed > 0.5) this.turn(b);
    else b.turnTo(Math.PI, TICK);
  }

  private moves(b: Body, o: KickInput): void {
    const agi = clamp(0.6 + (b.r.agility - 60) * 0.012, 0.5, 1.1);
    if (o.dive) {
      this.begin(b, 'dive', 0.3, 1); b.act('dive', 2);
      const push = Math.max(b.speed, 4) + 1;
      b.vx = Math.sin(b.heading) * push; b.vz = Math.cos(b.heading) * push;
    } else if (o.juke) {
      this.begin(b, 'juke', 0.35, 0.72);
      let px = Math.cos(b.heading), pz = -Math.sin(b.heading);
      if (px * o.juke < 0) { px = -px; pz = -pz; }
      const kick = 4.6 * agi * (0.4 + 0.6 * this.fresh);
      b.vx += px * kick; b.vz += pz * kick;
    } else if (o.spin) this.begin(b, 'spin', 0.45, 0.72);
    else if (o.stiffArm) { this.begin(b, 'stiff', 0.5, 0.93); b.act('block', 0.5); }
    else if (o.truck) { this.begin(b, 'truck', 0.5, 0.9); b.act('hit', 0.5); }
    else if (o.hurdle) { this.begin(b, 'hurdle', 0.45, 0.85); b.act('dive', 0.3); }
  }
  private begin(b: Body, m: Move, t: number, keep: number): void {
    this.move = m; this.moveT = t; b.vx *= keep; b.vz *= keep;
    this.fresh = Math.max(0, this.fresh - 0.4);
  }
  private moveEnds(): void {
    const m = this.move;
    this.move = 'none';
    if (m === 'dive' && this.returning && this.carrier) { this.carrier.b.down = true; this.returnOver(this.carrier.b.z - 0.4); }
  }

  /** How a CPU returner picks his lane, and the move he tries when a man arrives. */
  private runner(me: Body, o: KickInput): void {
    o.moveX = 0; o.moveZ = -1; o.sprint = true; o.juke = 0; o.spin = o.stiffArm = o.hurdle = o.truck = o.dive = false;
    const was = Math.atan2(Math.sin(me.heading), -Math.cos(me.heading));
    let bestA = 0, best = -1e9;
    for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35]) {
      const dx = Math.sin(a), dz = -Math.cos(a);
      let s = Math.cos(a) * 3 - Math.abs(a - clamp(was, -1.6, 1.6)) * 0.35;
      for (const m of this.kickers) {
        const p = m.b;
        if (p.down) continue;
        const px = p.x + p.vx * 0.25 - me.x, pz = p.z + p.vz * 0.25 - me.z, along = px * dx + pz * dz;
        if (along < -0.5 || along > 12) continue;
        const across = Math.abs(px * dz - pz * dx), room = 0.9 + along * 0.3;
        if (across < room) s -= (1 - across / room) * (p.eng ? 1.8 : 4.5) * (1 - along / 14);
      }
      const x = me.x + dx * 4;
      if (x < 1.5 || x > WIDTH - 1.5) s -= 2.5;
      if (s > best) { best = s; bestA = a; }
    }
    o.moveX = Math.sin(bestA); o.moveZ = -Math.cos(bestA);
    let threat: Body | null = null, near = 99;
    for (const m of this.kickers) {
      if (m.b.down || m.b.eng || m.b.busy > 0) continue;
      const d = me.dist(m.b);
      if (d < near) { near = d; threat = m.b; }
    }
    if (!threat || this.runT - this.movedAt < 1.6 || near > 1.9) return;
    const ahead = me.z - threat.z;
    if (ahead < -0.3) return;
    this.movedAt = this.runT;
    if (ahead < 0.6) o.stiffArm = true;
    else if (threat.anim === 'dive') o.hurdle = true;
    else if (Math.abs(threat.x - me.x) > 0.45) o.juke = threat.x > me.x ? -1 : 1;
    else o.spin = true;
  }

  // ---------------------------------------------------------------- blocks, bodies, tackles
  private engagements(): void {
    if (!this.kicked) return;
    for (const o of this.others) {
      const b = o.b, c = b.eng;
      if (c) {
        b.engTime -= TICK;
        const push = clamp((c.r.block_shed - b.r.run_block) * 0.015, -0.6, 0.9);
        const car = this.returning ? this.carrier!.b : null;
        const dx = (car ? car.x : this.landX) - c.x, dz = (car ? car.z : this.landZ) - c.z, l = Math.hypot(dx, dz) || 1;
        b.vx = c.vx = dx / l * push; b.vz = c.vz = dz / l * push;
        if (b.engTime <= 0 || (car && c.dist(car) < 1.8 && this.rng.chance(TICK * 5))) {
          b.eng = null; c.eng = null; b.free = 1.4; b.busy = 0.6; c.free = 0.8; b.mark = null;
        }
        continue;
      }
      if (o === this.carrier || b.down || b.busy > 0 || b.free > 0 || o.role === 'returner') continue;
      if (this.s.user === 'receiving' && o === this.controlled) continue;
      for (const k of this.kickers) {
        const t = k.b;
        if (t.eng || t.down || t.free > 0 || b.dist(t) > b.radius + t.radius + 0.35) continue;
        b.eng = t; t.eng = b;
        const hold = this.s.kind === 'punt' ? K.holdPunt : K.holdKo;
        b.engTime = hold * clamp(1 + (b.r.run_block - t.r.block_shed) * 0.025, 0.35, 2) * (0.3 + this.rng.next() * 1.4);
        break;
      }
    }
  }

  private physics(): void {
    for (const m of this.men) {
      const b = m.b;
      if (b.down) { b.vx *= 0.9; b.vz *= 0.9; }
      b.x += b.vx * TICK; b.z += b.vz * TICK;
      if (m !== this.carrier) { b.x = clamp(b.x, 0.3, WIDTH - 0.3); b.z = clamp(b.z, 0.3, 119.7); }
    }
    this.separate();
    if (this.mode === 'held' && this.carrier && this.kicked) { this.bx = this.carrier.b.x; this.bz = this.carrier.b.z; }
  }

  private separate(): void {
    for (let i = 0; i < 22; i++) {
      const a = this.men[i]!.b;
      for (let j = i + 1; j < 22; j++) {
        const b = this.men[j]!.b;
        const dx = b.x - a.x, dz = b.z - a.z, min = a.radius + b.radius, d2 = dx * dx + dz * dz;
        if (d2 >= min * min || d2 < 1e-6 || a.down || b.down) continue;
        const d = Math.sqrt(d2), push = (min - d) / d * 0.5, wa = b.mass / (a.mass + b.mass), wb = 1 - wa;
        a.x -= dx * push * wa; a.z -= dz * push * wa; b.x += dx * push * wb; b.z += dz * push * wb;
      }
    }
  }

  private tackles(): void {
    const c = this.carrier!.b;
    for (const m of this.kickers) {
      const d = m.b;
      if (d.down || d.busy > 0 || d.tackleCd > 0 || d.eng) continue;
      const q = d.dist(c);
      if (q < c.radius + d.radius + 0.38) this.attempt(d, c, 0);
      else if (q < 2.1) {
        const sep = ((c.vx - d.vx) * (c.x - d.x) + (c.vz - d.vz) * (c.z - d.z)) / q;
        if (sep > 0.8) {
          d.vx += (c.x - d.x) / q * 2.5; d.vz += (c.z - d.z) / q * 2.5;
          d.act('dive', 0.5);
          this.attempt(d, c, -0.36);
          if (!d.down) d.busy = 1.3;
        }
      }
      if (this.result) return;
    }
  }

  private attempt(d: Body, c: Body, bonus: number): void {
    d.tackleCd = 1;
    let p = K.tackle + bonus + (Math.max(d.r.tackle, 52) - 74) * 0.007 - (c.r.break_tackle - 68) * 0.0035;
    if (this.move !== 'none' && this.moveT > 0) {
      const f = 0.25 + 0.75 * Math.min(1, this.fresh + 0.4);
      p -= (this.move === 'juke' ? 0.3 : this.move === 'spin' ? 0.27 : this.move === 'hurdle' ? (bonus < 0 ? 0.55 : -0.08) : 0.2) * f;
    }
    // alone in space he is much harder to bring down
    if (c.speed > 4.5 && this.coverAround(d, c) > 4) p -= 0.2;
    if (!this.rng.chance(clamp(p, 0.04, 0.97))) {
      if (bonus > -0.5) { d.busy = 0.9; d.act('fall', 0.6); c.act('hit', 0.3); c.vx *= 0.8; c.vz *= 0.8; }
      return;
    }
    d.down = true; d.act('tackle', 9);
    c.act('fall', 9); c.down = true;
    this.detail.tackler = d.p;
    const z = c.z - Math.max(0, -c.vz) * 0.1;
    if (!this.blocked && this.rng.chance(K.fumble * clamp(1 + (75 - c.r.carry) / 30, 0.4, 2.2) * (this.s.kind === 'punt' ? 1.4 : 0.8))) {
      this.detail.fumbler = c.p; this.detail.recoverer = d.p;
      this.lost(z);
      return;
    }
    this.returnOver(z);
  }

  private coverAround(d: Body, c: Body): number {
    let min = 99;
    for (const m of this.kickers) if (m.b !== d && !m.b.down && !m.b.eng && m.b.busy <= 0) min = Math.min(min, m.b.dist(c));
    return min;
  }

  private checkBounds(): void {
    const m = this.carrier;
    if (!this.returning || !m) return;
    const c = m.b;
    if (c.z <= 10) { c.act('celebrate', 9); this.returnOver(10, true); }
    else if (c.x <= 0 || c.x >= WIDTH) this.returnOver(c.z);
  }

  /** Nobody has it: the ball stays where it is, and in the end zone that is a touchback. */
  private deadWhereItLies(): void {
    this.dead(this.bz < 110 ? 'downed' : this.s.kind === 'punt' ? 'touchback' : 'rolled_touchback', this.bz);
  }

  /** 25 seconds is the limit: whistle it where it is. */
  private force(): void {
    if (this.returning && this.carrier) this.returnOver(this.carrier.b.z);
    else if (this.place) this.finishPlace(this.blocked ? 'blocked' : 'missed', this.blocked ? { distance: -RULES.FG_HOLD_DEPTH } : undefined);
    else if (this.s.kind === 'onside') this.onsideOver(false, this.bz);
    else if (this.blocked) this.blockedDead(this.bz);
    else this.deadWhereItLies();
  }

  // ---------------------------------------------------------------- whistles
  private yardsFromKick(z: number): number { return clamp(Math.round(z - this.losZ), this.blocked ? -this.ballOn : 1, 100 - this.ballOn); }

  /** The ball is dead without (or after giving up on) a return. */
  private dead(result: KickInfo['result'], z: number): void {
    const punt = this.s.kind === 'punt';
    let distance = this.yardsFromKick(clamp(z, 0, 110));
    if (result === 'touchback' || result === 'rolled_touchback') distance = 100 - this.ballOn;
    else if (punt && distance >= 100 - this.ballOn) distance = 99 - this.ballOn;
    else distance = Math.min(distance, 99 - this.ballOn);
    this.detail.distance = distance;
    const kick: KickInfo = { result, distance };
    this.finish({ type: punt ? 'punt' : 'kickoff', kick });
  }

  private blockedDead(z: number): void {
    const at = clamp(Math.round(z - this.losZ), 1 - this.ballOn, 99 - this.ballOn);
    this.detail.returnYards = 0;
    if (this.place) this.finishPlace('blocked', { distance: at, returnYards: 0 });
    else this.finish({ type: 'punt', kick: { result: 'blocked', distance: at, returnYards: 0 } });
  }
  private blockedOut(): void {
    const distance = -this.ballOn - 1;
    if (this.place) this.finishPlace('blocked', { distance, outOfEndZone: true });
    else this.finish({ type: 'punt', kick: { result: 'blocked', distance, outOfEndZone: true } });
  }

  private returnOver(z: number, scored = false): void {
    if (this.blocked) {
      const distance = clamp(Math.round(this.caughtZ - this.losZ), -this.ballOn, 99 - this.ballOn);
      const from = 100 - (this.ballOn + distance);
      const returnYards = scored ? 100 - from : clamp(Math.round(this.caughtZ - z), 1 - from, 99 - from);
      this.detail.returnYards = returnYards;
      if (this.place) this.finishPlace('blocked', { distance, returnYards });
      else this.finish({ type: 'punt', kick: { result: 'blocked', distance, returnYards } });
      return;
    }
    const punt = this.s.kind === 'punt';
    // fielded in his own end zone and never got out of it
    if (z >= 110) { this.dead('touchback', 110); return; }
    const distance = clamp(Math.round(this.caughtZ - this.losZ), 1, 99 - this.ballOn);
    const landing = this.ballOn + distance;
    const returnYards = scored ? landing : clamp(Math.round(this.caughtZ - z), landing - 99, landing - 1);
    this.detail.distance = distance; this.detail.returnYards = returnYards;
    this.finish({ type: punt ? 'punt' : 'kickoff', kick: { result: 'returned', distance, returnYards } });
  }

  /** The kicking team comes up with it. */
  private lost(z: number, by?: Man): void {
    const distance = clamp(Math.round(this.caughtZ - this.losZ), 1, 99 - this.ballOn);
    const at = clamp(100 - this.ballOn - distance + Math.round(this.caughtZ - z), 1, 99);
    const returnYards = at - (100 - this.ballOn - distance);
    this.detail.distance = distance; this.detail.returnYards = returnYards;
    if (by) this.detail.recoverer = by.b.p;
    this.finish({ type: this.s.kind === 'punt' ? 'punt' : 'kickoff', turnover: { type: 'fumble', at, returnYards: 0 }, kick: { result: 'returned', distance, returnYards } });
  }

  private finish(o: PlayOutcome): void {
    if (this.result) return;
    const dead = o.kick && (o.kick.result === 'touchback' || o.kick.result === 'rolled_touchback') && !this.scrim;
    if (dead) this.view.elapsed = 0;
    o.duration = dead ? 0 : Math.round(this.view.elapsed);
    this.result = { outcome: o, detail: this.detail };
    this.view.phase = 'dead';
    for (const m of this.men) m.b.eng = null;
    this.publish();
  }

  private settle(): void {
    if (this.deadFor > 3) return;
    this.deadFor += TICK;
    if (this.mode === 'kickedAway' || this.mode === 'air') {
      this.bvy -= G * TICK;
      this.bx += this.bvx * TICK; this.bz += this.bvz * TICK; this.by = Math.max(0.15, this.by + this.bvy * TICK);
      if (this.by <= 0.15) { this.bvx *= 0.9; this.bvz *= 0.9; this.bvy = 0; }
    }
    for (const m of this.men) {
      const b = m.b;
      b.vx *= 0.94; b.vz *= 0.94;
      b.x = clamp(b.x + b.vx * TICK, 0, WIDTH); b.z = clamp(b.z + b.vz * TICK, 0, 120);
      if (b.animT > 0) b.animT -= TICK;
    }
    this.separate();
    this.publish();
  }

  // ---------------------------------------------------------------- what the screen sees
  private publish(): void {
    for (const m of this.men) {
      const b = m.b, p = b.view, s = b.speed;
      p.x = b.x; p.z = b.z; p.heading = b.heading; p.speed = s;
      if (this.view.phase === 'presnap' || (m.role === 'holder' && !this.kicked && b.animT <= 0)) p.anim = m.role === 'protect' || m.role === 'rush' || m.role === 'snapper' || m.role === 'holder' ? 'stance' : 'idle';
      else if (b.animT > 0) p.anim = b.anim;
      else if (b.down) p.anim = 'fall';
      else if (b.eng) p.anim = 'block';
      else if (s < 0.4) p.anim = 'idle';
      else if (b.vx * Math.sin(b.heading) + b.vz * Math.cos(b.heading) < -0.5 && s < 5.7) p.anim = 'backpedal';
      else p.anim = s < 2.4 ? 'walk' : s < 5.8 ? 'jog' : 'sprint';
    }
    const v = this.view, ball = v.ball;
    const held = this.mode === 'held' ? this.carrier : null;
    v.carrier = held ? held.b.p.id : null;
    ball.x = held && this.kicked ? held.b.x : this.bx; ball.z = held && this.kicked ? held.b.z : this.bz;
    ball.y = held && this.kicked ? 1 : this.by;
    ball.heldBy = held ? held.b.p.id : undefined;
    ball.rest = this.kicked ? undefined : !this.scrim ? 'tee' : this.place && !held && this.by < 0.2 ? 'hold' : undefined;
    ball.tumble = this.kicked && this.s.kind !== 'punt';
    // the look from behind the returner, taken just before the ball comes down to him and kept until the play is put away
    if (!v.coming && this.kicked) v.coming = this.returning ? this.s.kind !== 'onside' && (!this.blocked || this.runT > 0.25)
      : this.scrim === (this.s.kind === 'punt') && this.s.kind !== 'onside' && this.mode === 'air' && this.hang - this.airT < 0.55 && !this.fairCaught && !this.cmd.fairCatch && !this.letGo
        && this.landZ < 111 && this.returner.b.dist({ x: this.landX, z: this.landZ }) < 5;
    v.controlled = this.s.user === 'none' || !this.controlled ? null : this.controlled.b.p.id;
  }

  // ---------------------------------------------------------------- the person's side, played by the computer
  autopilot(): KickInput {
    const o = this.cpu;
    o.moveX = 0; o.moveZ = 0; o.sprint = false; o.kick = false; o.aimX = 0; o.fairCatch = false;
    o.juke = 0; o.spin = o.stiffArm = o.hurdle = o.truck = o.dive = false;
    if (this.s.user === 'kicking' && this.t < 0) this.cpuMeter(o);
    else if (this.s.user === 'receiving') {
      if (this.returning && this.carrier && this.carrier === this.controlled) this.runner(this.carrier.b, o);
      o.fairCatch = this.fairCaught;
    }
    return o;
  }
}

export const createLiveKick = (setup: KickSetup): LiveKick => new Kick(setup);
export const kickAutopilot = (k: LiveKick): KickInput => (k as Kick).autopilot();
export type { KickKind };
