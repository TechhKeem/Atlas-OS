// The 17 game animations. Source motion is CC0 (see ../../LICENSES.md); the football poses are our own keyframes.
import { Quaternion, Vector3 } from 'three';
import { authored, arm, leg, fk, solve, BONES, DEF, E, V } from './lib-pose.mjs';

export function buildClips(rig, src) {
  const ual = (name, o = {}) => {
    const s = src(name);
    const t0 = o.from ?? 0, t1 = o.to ?? s.dur;
    return { dur: (t1 - t0) / (o.rate ?? 1), at: (t) => s.at(t0 + t * (o.rate ?? 1)) };
  };
  const out = {};
  const add = (name, clip, loop) => (out[name] = { ...clip, loop });

  add('idle', ual('Idle_Loop'), true);
  add('walk', ual('Walk_Loop'), true);
  // Jog and sprint: the library's torso and arm swing over legs of our own, whose planted foot
  // travels at exactly the clip's ground speed (the game plays them by distance covered, so nothing slides).
  const run = (upper, { stride, duty, kick, drop, lean }) => {
    const c = src(upper), dur = c.dur;
    // the library cycle's left contact: the first frame its left foot is down and ahead
    const balls = Array.from({ length: 40 }, (_, i) => fk(rig, c.at((i / 40) * dur)).ball_l);
    const low = Math.min(...balls.map((b) => b.y)) + 0.06;
    const first = balls.findIndex((b, i) => b.y < low && balls[(i + 39) % 40].y >= low);
    const t0 = (Math.max(0, first) / 40) * dur;
    return {
      dur,
      ground: stride / duty / dur,
      at: (t) => {
        const p = c.at((t + t0) % dur);
        p.pelvis.set(rig.pos.pelvis.x, rig.pos.pelvis.y - drop - 0.025 * Math.cos((t / dur - duty / 2) * Math.PI * 4), rig.pos.pelvis.z);
        for (const [s, side, phase] of [['l', 1, 0], ['r', -1, 0.5]]) {
          const u = (((t / dur + phase) % 1) + 1) % 1;
          const front = stride * 0.5, back = -stride * 0.5;
          let z, y, pitch;
          if (u < duty) {
            const k = u / duty;
            z = front - stride * k; y = 0.086 + 0.07 * k * k; pitch = 0.55 * k * k;
          } else {
            // swing: a Hermite curve that leaves and lands at ground speed, so there is no snap at either end
            const w = (u - duty) / (1 - duty), v = -stride / duty * (1 - duty) * 0.45;
            const w2 = w * w, w3 = w2 * w;
            z = (2 * w3 - 3 * w2 + 1) * back + (w3 - 2 * w2 + w) * v + (-2 * w3 + 3 * w2) * front + (w3 - w2) * v;
            y = 0.086 + 0.07 * (1 - w) * (1 - w) + kick * Math.sin(Math.PI * Math.pow(w, 0.75));
            pitch = 0.55 * (1 - w) * (1 - w) + 0.9 * Math.sin(Math.PI * Math.min(1, w * 1.4)) - 0.15 * w;
          }
          leg(rig, p, s, V(side * 0.12, y, rig.pos.foot_l.z + 0.05 + z), V(side * 0.08, 0, 1));
          const q = E(pitch, side * 0.06, 0);
          p.d[`foot_${s}`].copy(q); p.d[`ball_${s}`].copy(q);
        }
        if (lean) {
          const q = E(lean, 0, 0);
          for (const b of BONES) if (/^(spine|neck|clavicle|upperarm|lowerarm|hand)/.test(b)) p.d[b].premultiply(q);
        }
        return p;
      },
    };
  };
  add('jog', run('Jog_Fwd_Loop', { stride: 0.78, duty: 0.3, kick: 0.26, drop: 0.085, lean: -0.08 }), true);
  add('sprint', run('Sprint_Loop', { stride: 0.92, duty: 0.22, kick: 0.42, drop: 0.095, lean: -0.05 }), true);

  // Backpedal in two gears, so short quick steps at a shuffle become long pushes at speed.
  // Planted feet slide forward under a retreating body at exactly the clip's ground speed.
  const back = (T, stride, duty, lift, lean) => ({
    dur: T,
    ground: stride / duty / T,
    at: (t) => {
      const foot = (phase) => {
        const u = ((t / T + phase) % 1 + 1) % 1;
        if (u < duty) return { z: -stride / 2 + 0.01 + stride * (u / duty), y: 0.086, pitch: 0.12 };
        const w = (u - duty) / (1 - duty);
        return { z: -stride / 2 + 0.01 + stride * (1 - w * w * (3 - 2 * w)), y: 0.086 + Math.sin(w * Math.PI) * lift, pitch: 0.12 + Math.sin(w * Math.PI) * 0.45 };
      };
      const l = foot(0), r = foot(0.5), sw = Math.sin((t / T) * Math.PI * 2);
      return solve(rig, { ...DEF, hips: [0, -0.21 + 0.025 * Math.cos((t / T) * Math.PI * 4), -0.06], tilt: [lean, sw * 0.07, 0], spine: [0.3, -sw * 0.1, 0],
        head: [0, 0, 0], lf: [0.17, l.y, l.z], rf: [-0.17, r.y, r.z], lfr: [l.pitch, 0.08, 0], rfr: [r.pitch, -0.08, 0],
        lh: [0.04, -0.3, 0.12 - sw * 0.2], rh: [-0.04, -0.3, 0.12 + sw * 0.2], lep: [0.5, -0.2, -1], rep: [-0.5, -0.2, -1] });
    },
  });
  add('backpedal', back(0.5, 0.62, 0.5, 0.16, 0.22), true);
  add('backrun', back(0.5, 0.92, 0.3, 0.3, 0.14), true);

  // Three-point stance: right hand down, left forearm over the left thigh, head up.
  const st = {
    hips: [0, -0.40, -0.20], tilt: [0.55, 0, 0], spine: [0.72, 0, 0], head: [0.02, 0, 0],
    lf: [0.24, 0.086, 0.02], rf: [-0.24, 0.12, -0.42], lfr: [0, 0.15, 0], rfr: [0.45, -0.15, 0],
    lkp: [0.35, 0, 1], rkp: [-0.35, 0, 1],
    rh: [0.05, -0.2, 0.5], rep: [-1, 0, -0.3], lh: [-0.1, -0.22, 0.2], lep: [1, -0.2, -0.3],
  };
  const stance = authored(rig, [[0, st], [1, { hips: [0, -0.39, -0.2] }], [2, { hips: [0, -0.40, -0.2] }]]);
  // Put the down hand exactly on the turf.
  add('stance', {
    dur: 2,
    at: (t) => {
      const p = stance.at(t);
      const j = fk(rig, p);
      const target = V(j.upperarm_r.x + 0.04, 0.09, j.upperarm_r.z + 0.04);
      arm(rig, p, 'r', target, V(-1, 0.2, -0.6));
      return p;
    },
  }, true);

  // A stretch of football capture, turned so the play goes toward +z and stood on the turf.
  const take = (name, from, to, rate, aim) => {
    const c = src(name);
    const [dx, dz] = aim(c);
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.atan2(dx, dz));
    const start = c.at(from).pelvis.clone();
    const raw = (t) => {
      const p = c.at(from + t * rate);
      for (const b of BONES) p.d[b].premultiply(turn);
      const move = p.pelvis.clone().sub(start).setY(0).applyQuaternion(turn).multiplyScalar(0.5);
      p.pelvis.set(rig.pos.pelvis.x + move.x, p.pelvis.y, rig.pos.pelvis.z + move.z);
      return p;
    };
    let low = Infinity;
    for (let i = 0; i <= 20; i++) { const j = fk(rig, raw((i / 20) * (to - from) / rate)); low = Math.min(low, j.ball_l.y, j.ball_r.y); }
    const lift = rig.pos.ball_l.y - low;
    return { dur: (to - from) / rate, at: (t) => { const p = raw(t); p.pelvis.y += lift; return p; } };
  };

  // Throw: the hand's direction at the release frame is the line of the pass.
  const RELEASE = 4.12, FROM = 3.66, RATE = 1.6;
  const overhand = take('79_91-football', FROM, 4.74, RATE, (c) => {
    const a = fk(rig, c.at(RELEASE - 0.07)).hand_r, b = fk(rig, c.at(RELEASE + 0.07)).hand_r;
    return [b.x - a.x, b.z - a.z];
  });
  add('throw', { ...overhand, release: (RELEASE - FROM) / RATE }, false);

  // Catch: both hands come together out in front of the chest.
  add('catch', take('143_22-catch-and-throw-football', 4.28, 5.08, 1.25, (c) => {
    const j = fk(rig, c.at(4.6));
    return [(j.hand_l.x + j.hand_r.x) / 2 - j.spine_03.x, (j.hand_l.z + j.hand_r.z) / 2 - j.spine_03.z];
  }), false);

  // Stumble out of a hit (broken tackle).
  add('hit', take('104_13-stumblewalk', 0.5, 1.7, 1.7, (c) => {
    const j = fk(rig, c.at(0.5));
    return [-(j.thigh_l.z - j.thigh_r.z), j.thigh_l.x - j.thigh_r.x];
  }), false);

  // Block: hands up into the man ahead, legs driving for as long as the engagement lasts.
  // The library drive leans a long way in; sit it up and drop the hands to the other man's chest.
  const push = ual('Push_Loop', { rate: 1.7 });
  add('block', {
    dur: push.dur,
    at: (t) => {
      const p = push.at(t);
      const up = E(-0.24, 0, 0);
      for (const b of BONES) if (/^(spine|clavicle)/.test(b)) p.d[b].premultiply(up);
      for (const b of BONES) if (/^(upperarm|lowerarm|hand)/.test(b)) p.d[b].premultiply(E(0.2, 0, 0));
      return p;
    },
  }, true);

  // Tackle: sink under the pads, drive through, close both arms round the thighs, ride him down.
  add('tackle', authored(rig, [
    [0, { hips: [0, -0.28, 0], tilt: [0.35, 0, 0], spine: [0.35, 0, 0], head: [-0.15, 0, 0], lf: [0.19, 0.086, 0.18], rf: [-0.19, 0.11, -0.34], rfr: [0.4, 0, 0],
      lh: [0.34, -0.25, 0.25], rh: [-0.34, -0.25, 0.25], lep: [1, -0.3, -0.5], rep: [-1, -0.3, -0.5] }],
    [0.16, { hips: [0, -0.36, 0.28], tilt: [0.75, 0, 0], spine: [0.3, 0, 0], head: [0.05, 0, 0], lf: [0.19, 0.12, 0.02], lh: [0.32, -0.02, 0.4], rh: [-0.32, -0.02, 0.4] }],
    [0.34, { hips: [0, -0.5, 0.45], tilt: [1.15, 0, 0], spine: [0.25, 0, 0], head: [0.35, 0, 0], air: [1], lf: [0.12, -0.76, -0.2], rf: [-0.12, -0.62, -0.42],
      lfr: [0.6, 0, 0], rfr: [0.6, 0, 0], lh: [-0.2, 0.08, 0.36], rh: [0.2, 0.02, 0.36], lep: [1, 0, -0.1], rep: [-1, 0, -0.1] }],
    [0.62, { hips: [0, -0.73, 0.55], tilt: [1.45, 0, 0], spine: [0.05, 0, 0], head: [0.7, 0, 0], lf: [0.15, -0.86, -0.05], rf: [-0.15, -0.84, -0.12] }],
    [0.95, { hips: [0, -0.77, 0.57], tilt: [1.5, 0, 0], spine: [-0.05, 0, 0], head: [0.9, 0, 0], lh: [-0.18, 0.2, 0.26], rh: [0.18, 0.16, 0.26] }],
  ]), false);

  // Taken down from behind: knees first, then flat on the chest.
  add('fallFwd', authored(rig, [
    [0, { hips: [0, -0.08, 0], spine: [0.15, 0, 0], lh: [0.1, -0.4, 0.15], rh: [-0.1, -0.4, 0.15] }],
    [0.18, { hips: [0, -0.3, 0.08], tilt: [0.35, 0, 0], spine: [0.15, 0.15, 0], head: [-0.2, 0, 0], lf: [0.15, 0.1, -0.2], rf: [-0.15, 0.16, -0.32], rfr: [0.8, 0, 0], lh: [0.25, -0.15, 0.4], rh: [-0.25, -0.15, 0.4] }],
    [0.42, { hips: [0, -0.62, 0.3], tilt: [1.1, 0, 0], spine: [0.0, 0, 0], head: [0.1, 0, 0], air: [1], lf: [0.12, -0.78, -0.3], rf: [-0.12, -0.7, -0.4], lfr: [1, 0, 0], rfr: [1, 0, 0], lh: [0.2, 0.2, 0.36], rh: [-0.2, 0.2, 0.36], lep: [1, 0, -0.2], rep: [-1, 0, -0.2] }],
    [0.68, { hips: [0, -0.79, 0.42], tilt: [1.54, 0, 0], head: [0.8, 0, 0], lf: [0.14, -0.86, -0.04], rf: [-0.14, -0.88, -0.02], lh: [0.24, 0.3, 0.1], rh: [-0.24, 0.3, 0.1] }],
    [1.0, { hips: [0, -0.8, 0.42], head: [1.1, 0, 0] }],
  ]), false);

  // Up from the chest: push, draw the knees in, stand.
  add('getupFwd', authored(rig, [
    [0, { hips: [0, -0.8, 0.42], tilt: [1.54, 0, 0], spine: [0, 0, 0], head: [1.0, 0, 0], air: [1], lf: [0.14, -0.86, -0.04], rf: [-0.14, -0.88, -0.02], lh: [0.24, 0.2, 0.16], rh: [-0.24, 0.2, 0.16], lep: [1, 0, -0.2], rep: [-1, 0, -0.2] }],
    [0.4, { hips: [0, -0.56, 0.2], tilt: [1.1, 0, 0], head: [0.4, 0, 0], air: [0], lf: [0.17, 0.12, -0.5], rf: [-0.17, 0.12, -0.55], lfr: [1.1, 0, 0], rfr: [1.1, 0, 0], lh: [0.04, -0.5, 0.2], rh: [-0.04, -0.5, 0.2] }],
    [0.8, { hips: [0, -0.45, 0.02], tilt: [0.55, 0, 0], spine: [0.4, 0, 0], head: [0.1, 0, 0], lf: [0.17, 0.086, 0.14], lfr: [0, 0.1, 0], rf: [-0.17, 0.12, -0.34], rfr: [0.6, 0, 0], lh: [0, -0.4, 0.25], rh: [-0.05, -0.45, 0.2], lep: [0.3, 0, -1], rep: [-0.3, 0, -1] }],
    [1.2, { hips: [0, -0.02, 0], tilt: [0, 0, 0], spine: [0.05, 0, 0], head: [0, 0, 0], lf: [0.14, 0.086, -0.04], rf: [-0.14, 0.086, -0.06], rfr: [0, -0.1, 0], lh: [0.1, -0.47, 0.03], rh: [-0.1, -0.47, 0.03] }],
  ]), false);

  // Fall: knocked over backwards and left lying face up.
  add('fall', authored(rig, [
    [0, { hips: [0, -0.06, 0], lh: [0.05, -0.4, 0.2], rh: [-0.05, -0.4, 0.2] }],
    [0.2, { hips: [0, -0.22, -0.14], tilt: [-0.35, 0, 0], spine: [0.05, 0.2, 0], head: [-0.2, 0, 0], lh: [0.35, -0.05, 0.3], rh: [-0.35, -0.05, 0.3], lf: [0.15, 0.1, 0.12] }],
    [0.45, { hips: [0, -0.6, -0.34], tilt: [-1.0, 0, 0], spine: [0.25, 0, 0], head: [-0.5, 0, 0], air: [1], lf: [0.05, -0.6, 0.55], rf: [-0.05, -0.74, 0.36], lh: [0.45, -0.1, 0.1], rh: [-0.45, -0.1, 0.1] }],
    [0.68, { hips: [0, -0.8, -0.4], tilt: [-1.55, 0, 0], spine: [0.1, 0, 0], head: [-1.3, 0, 0], lf: [0.1, -0.83, 0.1], rf: [-0.1, -0.88, -0.02], lh: [0.42, -0.25, -0.06], rh: [-0.42, -0.25, -0.06] }],
    [0.85, { hips: [0, -0.77, -0.4], head: [-1.2, 0, 0] }],
    [1.1, { hips: [0, -0.8, -0.4], head: [-1.45, 0, 0], lf: [0.14, -0.86, 0.04], rf: [-0.12, -0.88, -0.03] }],
  ]), false);

  // Get up: from the back, roll to a sit, plant, stand.
  add('getup', authored(rig, [
    [0, { hips: [0, -0.8, -0.4], tilt: [-1.55, 0, 0], spine: [0.1, 0, 0], head: [-1.4, 0, 0], air: [1], lf: [0.14, -0.86, 0.04], rf: [-0.12, -0.88, -0.03], lh: [0.42, -0.25, -0.06], rh: [-0.42, -0.25, -0.06] }],
    [0.4, { hips: [0, -0.78, -0.35], tilt: [-0.55, 0, 0], spine: [0.55, 0, 0], head: [0.1, 0, 0], air: [0], lf: [0.2, 0.086, 0.12], rf: [-0.2, 0.086, 0.2], lh: [0.22, -0.42, -0.2], rh: [-0.22, -0.42, -0.2], lep: [0.3, 0, -1], rep: [-0.3, 0, -1] }],
    [0.8, { hips: [0, -0.5, -0.12], tilt: [0.35, 0, 0], spine: [0.55, 0, 0], head: [0.15, 0, 0], lf: [0.17, 0.086, 0.14], rf: [-0.17, 0.086, -0.18], lh: [0, -0.35, 0.3], rh: [-0.05, -0.45, 0.2] }],
    [1.15, { hips: [0, -0.18, -0.04], tilt: [0.12, 0, 0], spine: [0.25, 0, 0], head: [0.05, 0, 0] }],
    [1.45, { hips: [0, -0.02, 0], tilt: [0, 0, 0], spine: [0.05, 0, 0], head: [0, 0, 0], lf: [0.14, 0.086, -0.04], rf: [-0.14, 0.086, -0.06], lh: [0.1, -0.47, 0.03], rh: [-0.1, -0.47, 0.03] }],
  ]), false);

  // Place kick: a real soccer-style run-up, plant and swing with the right foot. Its travel is taken out here and handed to
  // the game (src/play/kick-motion.ts), which moves the kicker along it, so his feet do not slide and his boot meets the ball.
  const boot = (name, from, hit, to, rate) => {
    const c = src(name, true), flat = (t) => { const p = c.at(Math.min(to + 0.2, Math.max(from - 0.2, t))).pelvis; return [p.x, p.z]; };
    const root = (t) => { // the hips' path, smoothed so the sway stays in the clip
      let x = 0, z = 0, w = 0;
      for (let i = -6; i <= 6; i++) { const k = 7 - Math.abs(i), [a, b] = flat(from + t * rate + i * 0.02); x += a * k; z += b * k; w += k; }
      return [x / w, z / w];
    };
    const raw = (t) => { const p = c.at(from + t * rate), [x, z] = root(t); p.pelvis.set(rig.pos.pelvis.x + p.pelvis.x - x, p.pelvis.y, rig.pos.pelvis.z + p.pelvis.z - z); return p; };
    const dur = (to - from) / rate, at = (hit - from) / rate;
    let low = Infinity;
    for (let i = 0; i <= 30; i++) { const j = fk(rig, raw((i / 30) * dur)); low = Math.min(low, j.ball_l.y, j.ball_r.y); }
    const lift = rig.pos.ball_l.y - low, pose = (t) => { const p = raw(t); p.pelvis.y += lift; return p; };
    const toe = fk(rig, pose(at)).ball_r, [hx, hz] = root(at), ball = [hx + toe.x, hz + toe.z + 0.13]; // the ball sits just off the toe
    const n = 24, path = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * dur, [x, z] = root(t); return [t, x - ball[0], z - ball[1]]; });
    return { dur, at: pose, travel: { hit: at, toe: toe.y, path } };
  };
  add('kick', boot('11_01-soccer-kick-ball', 2.86, 3.385, 4.2, 1.2), false);

  // Punt with the right foot: the ball dropped from the hands, then a long swing up through it.
  add('punt', authored(rig, [
    [0, { hips: [0, -0.08, -0.1], spine: [0.3, 0, 0], head: [0.4, 0, 0], lf: [0.12, 0.086, -0.12], rf: [-0.14, 0.086, 0.12], lh: [0.02, -0.32, 0.36], rh: [-0.06, -0.32, 0.36], lep: [1, -0.4, -0.4], rep: [-1, -0.4, -0.4] }],
    [0.16, { hips: [0.01, -0.1, 0], lf: [0.12, 0.13, 0.12], rf: [-0.15, 0.12, -0.2], rfr: [0.5, 0, 0], lh: [0.2, -0.26, 0.34] }],
    [0.3, { hips: [0.02, -0.08, 0.04], spine: [0.25, -0.2, 0], lf: [0.12, 0.086, 0.2], rf: [-0.17, 0.46, -0.46], rfr: [1.1, 0, 0], rkp: [-0.2, 0, 1], lh: [0.46, 0.0, 0.12], lep: [0.3, -0.2, -1], rh: [-0.3, -0.26, 0.1], rep: [-0.4, 0, -1] }],
    [0.4, { hips: [0.02, -0.05, 0.1], spine: [0.2, 0, 0], rf: [-0.1, 0.3, 0.22], rfr: [0.6, 0, 0] }],
    [0.48, { hips: [0.02, -0.01, 0.14], tilt: [-0.1, 0.15, 0], spine: [0.15, 0.15, 0], head: [0.3, 0, 0], rf: [-0.05, 0.66, 0.64], rfr: [0.1, 0, 0], lh: [0.42, -0.02, 0.1], rh: [-0.3, -0.1, -0.2] }],
    [0.64, { hips: [0.02, 0.03, 0.18], tilt: [-0.22, 0.25, 0], spine: [0.1, 0.3, 0], head: [0.0, 0, 0], rf: [0.02, 1.32, 0.6], rfr: [-0.9, 0, 0], lfr: [0.3, 0.1, 0], lh: [0.36, -0.05, 0.3] }],
    [0.8, { hips: [0.02, 0.02, 0.2], tilt: [-0.12, 0.3, 0], rf: [0.05, 1.12, 0.62], head: [-0.15, 0, 0] }],
    [1.15, { hips: [0, -0.05, 0.14], tilt: [0, 0, 0], spine: [0.08, 0, 0], head: [-0.05, 0, 0], lfr: [0, 0.1, 0], rf: [-0.14, 0.086, 0.3], rfr: [0, -0.1, 0], lh: [0.12, -0.45, 0.05], rh: [-0.12, -0.45, 0.05], lep: [0.3, 0, -1], rep: [-0.3, 0, -1] }],
  ]), false);

  // Celebration: both arms up, pumping, little hops.
  const up = { hips: [0, -0.1, 0], lf: [0.2, 0.086, 0], rf: [-0.2, 0.086, -0.04], head: [-0.2, 0, 0], spine: [-0.05, 0, 0],
    lh: [0.2, 0.22, 0.18], rh: [-0.2, 0.22, 0.18], lep: [1, -0.3, 0], rep: [-1, -0.3, 0] };
  add('celebrate', authored(rig, [
    [0, up],
    [0.25, { hips: [0, 0.07, 0], lf: [0.2, 0.19, -0.05], rf: [-0.2, 0.17, -0.1], lh: [0.17, 0.46, 0.04], rh: [-0.17, 0.46, 0.04], spine: [-0.15, 0, 0], head: [-0.35, 0, 0] }],
    [0.5, { ...up }],
    [0.75, { hips: [0, -0.03, 0], lh: [0.14, 0.4, 0.14], rh: [-0.3, 0.05, 0.25], spine: [-0.08, 0.15, 0] }],
    [1.0, { ...up }],
  ]), true);

  // Quarterback slide: feet first, on the hip.
  add('slide', authored(rig, [
    [0, { hips: [0, -0.1, 0], spine: [0.15, 0, 0], lf: [0.14, 0.086, 0.3], rf: [-0.14, 0.14, -0.25], lh: [0.2, -0.35, 0.1], rh: [-0.2, -0.35, 0.1] }],
    [0.22, { hips: [0, -0.52, 0], tilt: [-0.6, 0, 0], spine: [0.15, 0, 0], head: [-0.1, 0, 0], lf: [0.12, 0.2, 0.82], rf: [-0.3, 0.1, 0.2], rkp: [-1, 0.6, 0.3], lfr: [-0.6, 0, 0], lh: [0.35, -0.2, -0.05], rh: [-0.25, -0.3, 0.15] }],
    [0.45, { hips: [0, -0.74, 0], tilt: [-0.95, 0, 0.15], spine: [0.45, 0, 0], head: [0.0, 0, 0], lf: [0.14, 0.1, 0.84], rf: [-0.3, 0.09, 0.3], lh: [0.25, -0.4, -0.22], lep: [0.6, 0, -1], rh: [0.05, -0.28, 0.18] }],
    [0.9, { hips: [0, -0.76, 0] }],
  ]), false);

  add('dive', authored(rig, [
    [0, { hips: [0, -0.25, 0], tilt: [0.25, 0, 0], spine: [0.35, 0, 0], head: [-0.05, 0, 0], lf: [0.15, 0.086, 0.18], rf: [-0.15, 0.1, -0.26], rfr: [0.3, 0, 0], lh: [0.15, -0.4, -0.15], rh: [-0.15, -0.4, -0.15] }],
    [0.2, { hips: [0, -0.1, 0.2], tilt: [0.8, 0, 0], spine: [0.1, 0, 0], head: [0.1, 0, 0], air: [1], lf: [0.1, -0.8, -0.12], rf: [-0.1, -0.7, -0.35], lfr: [0.8, 0, 0], rfr: [0.8, 0, 0],
      lh: [-0.08, 0.4, 0.3], rh: [0.08, 0.4, 0.3], lep: [1, 0, -0.3], rep: [-1, 0, -0.3] }],
    [0.42, { hips: [0, -0.2, 0.3], tilt: [1.45, 0, 0], spine: [-0.1, 0, 0], head: [0.25, 0, 0], lf: [0.13, -0.86, -0.06], rf: [-0.13, -0.8, -0.3], lh: [-0.1, 0.49, 0.05], rh: [0.1, 0.49, 0.05] }],
    [0.68, { hips: [0, -0.76, 0.35], tilt: [1.55, 0, 0], head: [0.5, 0, 0], lf: [0.14, -0.88, 0], rf: [-0.14, -0.88, -0.03], lh: [-0.06, 0.47, -0.04], rh: [0.06, 0.47, -0.04] }],
    [1.0, { hips: [0, -0.79, 0.36], head: [0.7, 0, 0], spine: [-0.15, 0, 0] }],
  ]), false);

  return out;
}

