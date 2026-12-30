// Poses on a translation-only skeleton. A pose is {d: {bone: rotation away from rest, in armature space}, pelvis: position}.
// +y up, +z forward, +x is the player's left. Units are source metres.
import { Quaternion, Vector3, Matrix4, Euler } from 'three';

export const BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head',
  'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const E = (x = 0, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'));

export function makeRig(rest) {
  const parent = {}, pos = {};
  for (const b of BONES) { parent[b] = b === 'root' ? null : rest[b].parent; pos[b] = rest[b].p.clone(); }
  const off = {};
  for (const b of BONES) off[b] = parent[b] ? pos[b].clone().sub(pos[parent[b]]) : pos[b].clone();
  return { parent, pos, off };
}

export function fk(rig, pose) {
  const p = {};
  for (const b of BONES) {
    const par = rig.parent[b];
    if (b === 'root') p[b] = V();
    else if (b === 'pelvis') p[b] = pose.pelvis.clone();
    else p[b] = rig.off[b].clone().applyQuaternion(pose.d[par]).add(p[par]);
  }
  return p;
}

export function restPose(rig) {
  const d = {};
  for (const b of BONES) d[b] = new Quaternion();
  return { d, pelvis: rig.pos.pelvis.clone() };
}

function basis(dir, pole) {
  const x = dir.clone().normalize();
  const y = pole.clone().addScaledVector(x, -pole.dot(x)).normalize();
  const z = x.clone().cross(y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

// Two-bone IK: put `end` at `target`, with the middle joint bent towards `pole`.
export function ik(rig, pose, upper, lower, end, target, pole, restPole) {
  const p = fk(rig, pose);
  const a = p[upper];
  const l1 = rig.off[lower].length(), l2 = rig.off[end].length();
  const to = target.clone().sub(a);
  const len = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, to.length()));
  const dir = to.normalize();
  const cos = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len);
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const mid = a.clone().addScaledVector(dir, l1 * cos).addScaledVector(perp, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
  const tip = a.clone().addScaledVector(dir, len);
  // The bend plane's normal side: the pole, measured against each segment.
  const bend = mid.clone().sub(a.clone().lerp(tip, 0.5));
  const pl = bend.lengthSq() > 1e-6 ? bend : perp;
  const d1 = basis(mid.clone().sub(a), pl).multiply(basis(rig.off[lower], restPole).invert());
  const d2 = basis(tip.clone().sub(mid), pl).multiply(basis(rig.off[end], restPole).invert());
  pose.d[upper].copy(d1);
  pose.d[lower].copy(d2);
}

export const leg = (rig, pose, s, target, pole = V(0, 0, 1)) => ik(rig, pose, `thigh_${s}`, `calf_${s}`, `foot_${s}`, target, pole, V(0, 0, 1));
export const arm = (rig, pose, s, target, pole) => ik(rig, pose, `upperarm_${s}`, `lowerarm_${s}`, `hand_${s}`, target, pole, V(0, 0, -1));

/** Keyframed authoring. Each key: [time, params]. Missing params carry over from the previous key. */
export const DEF = {
  hips: [0, 0, 0],      // pelvis offset from rest
  tilt: [0, 0, 0],      // pelvis pitch, yaw, roll
  spine: [0.05, 0, 0],  // extra bend above the pelvis: pitch, yaw, roll
  head: [0, 0, 0],      // head pitch, yaw, roll in armature space
  lh: [0.1, -0.47, 0.03], rh: [-0.1, -0.47, 0.03],         // hand from shoulder, in chest frame
  lep: [0.3, 0, -1], rep: [-0.3, 0, -1],                   // elbow direction, in chest frame
  lf: [0.13, 0.086, -0.06], rf: [-0.13, 0.086, -0.06],     // ankle position (armature space)
  lkp: [0.1, 0, 1], rkp: [-0.1, 0, 1],                     // knee direction
  lfr: [0, 0.1, 0], rfr: [0, -0.1, 0],                     // foot pitch, yaw, roll
  air: [0],             // 1 = ankle positions are relative to the hips in the pelvis frame
};

export function authored(rig, keys) {
  const full = [];
  let cur = DEF;
  for (const [t, p] of keys) { cur = { ...cur, ...p }; full.push([t, cur]); }
  const dur = full[full.length - 1][0];
  const loop = false;
  const at = (t) => {
    let i = 0;
    while (i < full.length - 2 && t >= full[i + 1][0]) i++;
    const [t1, a] = full[i], [t2, b] = full[Math.min(i + 1, full.length - 1)];
    let u = Math.min(1, Math.max(0, (t - t1) / (t2 - t1 || 1)));
    u = u * u * (3 - 2 * u);
    const v = {};
    for (const k of Object.keys(DEF)) v[k] = a[k].map((x, j) => x + (b[k][j] - x) * u);
    return solve(rig, v);
  };
  return { at, dur, loop };
}

export function solve(rig, v) {
  const pose = restPose(rig);
  pose.pelvis.add(V(...v.hips));
  const tilt = E(...v.tilt);
  pose.d.pelvis.copy(tilt);
  const [sp, sy, sr] = v.spine;
  ['spine_01', 'spine_02', 'spine_03'].forEach((b, i) => pose.d[b].copy(tilt).multiply(E(sp * (i + 1) / 3, sy * (i + 1) / 3, sr * (i + 1) / 3)));
  const chest = pose.d.spine_03;
  const headQ = E(...v.head);
  pose.d.neck_01.copy(chest).slerp(headQ, 0.5);
  pose.d.Head.copy(headQ);
  pose.d.clavicle_l.copy(chest);
  pose.d.clavicle_r.copy(chest);
  for (const s of ['l', 'r']) {
    const p = fk(rig, pose);
    const hand = V(...v[`${s}h`]).applyQuaternion(chest).add(p[`upperarm_${s}`]);
    if (hand.y < 0.06) hand.y = 0.06;
    arm(rig, pose, s, hand, V(...v[`${s}ep`]).applyQuaternion(chest));
    pose.d[`hand_${s}`].copy(pose.d[`lowerarm_${s}`]);
    const hip = fk(rig, pose)[`thigh_${s}`];
    const air = v.air[0];
    const abs = V(...v[`${s}f`]);
    const rel = V(...v[`${s}f`]).applyQuaternion(tilt).add(hip);
    const foot = abs.lerp(rel, air);
    if (foot.y < 0.07) foot.y = 0.07;
    leg(rig, pose, s, foot, V(...v[`${s}kp`]).applyQuaternion(tilt));
    const fq = E(...v[`${s}fr`]);
    pose.d[`foot_${s}`].copy(fq).premultiply(new Quaternion().slerp(pose.d[`calf_${s}`], air));
    pose.d[`ball_${s}`].copy(pose.d[`foot_${s}`]);
  }
  return pose;
}
