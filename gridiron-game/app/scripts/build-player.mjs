// Builds src/render/model/player.glb: one skinned body with per-vertex regions and the game's animations.
// No textures, no compression, nothing to decode. Run: node scripts/build-player.mjs
import { Document, NodeIO } from '@gltf-transform/core';
import { Matrix4, Vector3, Quaternion } from 'three';
import { statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { load, sampler } from './lib-rig.mjs';
import { BONES, makeRig, fk, V } from './lib-pose.mjs';
import { buildClips } from './clips.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const SRC = path('../../assets/motion/');
const OUT = path('../src/render/model/player.glb');
const FPS = 30;
const HEIGHT = 1.99; // yards to the crown; the helmet adds the rest of a 6'2" player

const body = await load(SRC + '140_07-idle.glb');
const uals = [await load(SRC + 'ual1-football.glb'), await load(SRC + 'ual2-football.glb')];
const rig = makeRig(body.rest);

const takes = {};
for (const n of ['79_91-football', '143_22-catch-and-throw-football', '104_13-stumblewalk', '11_01-soccer-kick-ball']) takes[n] = await load(SRC + n + '.glb');

// ---- retarget: rotation away from rest carries straight across; pelvis travel is scaled by hip height.
function source(name, travel = false) {
  const r = takes[name] ?? uals.find((u) => u.root.listAnimations().some((a) => a.getName() === name));
  const anim = r.root.listAnimations().find((a) => a.getName() === name);
  const s = sampler(r, anim);
  const scale = rig.pos.pelvis.y / r.rest.pelvis.p.y;
  const at = (t) => {
    const local = s.at(t);
    const worldQ = {}, worldP = {};
    const solve = (n) => {
      if (worldQ[n]) return;
      const b = r.rest[n];
      const par = b.parent && r.rest[b.parent] ? b.parent : null;
      const lq = local[n]?.q ?? b.lq, lt = local[n]?.t ?? b.lt;
      if (par) {
        solve(par);
        worldQ[n] = worldQ[par].clone().multiply(lq);
        worldP[n] = lt.clone().applyQuaternion(worldQ[par]).add(worldP[par]);
      } else {
        // the root bone hangs off the armature: keep its rest, and drop its travel unless it was asked for
        worldQ[n] = travel ? lq.clone() : b.q.clone();
        worldP[n] = travel ? lt.clone() : b.p.clone();
      }
    };
    const d = {};
    for (const n of BONES) { solve(n); d[n] = worldQ[n].clone().multiply(r.rest[n].q.clone().invert()); }
    const delta = worldP.pelvis.clone().sub(r.rest.pelvis.p).multiplyScalar(scale);
    return { d, pelvis: rig.pos.pelvis.clone().add(delta) };
  };
  return { at, dur: s.dur };
}

// ---- mesh: skin to the rest pose in metres, curl the fingers into a glove, cut along uniform edges.
const handPose = (() => {
  const r = uals[0];
  const s = sampler(r, r.root.listAnimations().find((a) => a.getName() === 'Idle_Loop')).at(0);
  return (name) => s[name]?.q;
})();

function skinMesh(rigData, meshName, regionFixed) {
  const node = rigData.root.listNodes().find((n) => n.getMesh() && n.getMesh().listPrimitives()[0].getMaterial()?.getName() === meshName);
  const prim = node.getMesh().listPrimitives()[0];
  const skin = node.getSkin();
  const joints = skin.listJoints();
  const ibm = skin.getInverseBindMatrices();
  const mats = joints.map((j, i) => new Matrix4().fromArray(j.getWorldMatrix()).multiply(new Matrix4().fromArray(ibm.getElement(i, []))));

  // Finger joints: posed relative to a hand held at rest, then merged into the hand.
  const fingerM = {};
  const finger = (n) => {
    const b = rigData.rest[n];
    if (fingerM[n]) return fingerM[n];
    if (/^hand_/.test(n)) return (fingerM[n] = { q: new Quaternion(), p: b.p.clone() });
    const par = finger(b.parent);
    const pr = rigData.rest[b.parent];
    const posedLocal = handPose(n) ?? b.lq;
    // local change from rest, expressed in armature space
    const change = b.q.clone().multiply(b.lq.clone().invert()).multiply(posedLocal).multiply(b.q.clone().invert());
    change.slerp(new Quaternion(), -0.25); // close the glove a little more than the idle pose
    const q = par.q.clone().multiply(change);
    const p = b.p.clone().sub(pr.p).applyQuaternion(par.q).add(par.p);
    return (fingerM[n] = { q, p });
  };

  const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0');
  const verts = [];
  for (let i = 0; i < P.getCount(); i++) {
    const p = new Vector3(...P.getElement(i, [])), n = new Vector3(...N.getElement(i, []));
    const j = J.getElement(i, []), w = W.getElement(i, []);
    const op = new Vector3(), on = new Vector3();
    const wmap = new Map();
    for (let k = 0; k < 4; k++) {
      if (!w[k]) continue;
      const m = mats[j[k]];
      let name = joints[j[k]].getName();
      let v = p.clone().applyMatrix4(m);
      const nn = n.clone().transformDirection(m);
      if (/^(index|middle|ring|pinky|thumb)_/.test(name)) {
        const f = finger(name);
        v.sub(rigData.rest[name].p).applyQuaternion(f.q).add(f.p);
        nn.applyQuaternion(f.q);
        name = 'hand_' + name.slice(-1);
      } else if (!BONES.includes(name)) name = 'ball_' + name.slice(-1);
      op.addScaledVector(v, w[k]);
      on.addScaledVector(nn, w[k]);
      wmap.set(name, (wmap.get(name) ?? 0) + w[k]);
    }
    verts.push({ p: op, n: on.normalize(), w: wmap, fixed: regionFixed });
  }
  const idx = prim.getIndices().getArray();
  const tris = [];
  for (let i = 0; i < idx.length; i += 3) tris.push([verts[idx[i]], verts[idx[i + 1]], verts[idx[i + 2]]]);
  return tris;
}

const mix = (a, b, t) => {
  const w = new Map();
  for (const [k, v] of a.w) w.set(k, v * (1 - t));
  for (const [k, v] of b.w) w.set(k, (w.get(k) ?? 0) + v * t);
  return { p: a.p.clone().lerp(b.p, t), n: a.n.clone().lerp(b.n, t).normalize(), w, fixed: a.fixed };
};

function cut(tris, axis, at) {
  const out = [];
  for (const tri of tris) {
    const d = tri.map((v) => v.p[axis] - at);
    if (d.every((x) => x >= -1e-5) || d.every((x) => x <= 1e-5)) { out.push(tri); continue; }
    const pos = [], neg = [];
    for (let i = 0; i < 3; i++) {
      const a = tri[i], b = tri[(i + 1) % 3], da = d[i], db = d[(i + 1) % 3];
      if (da >= 0) pos.push(a);
      if (da <= 0) neg.push(a);
      if (da * db < 0) { const m = mix(a, b, da / (da - db)); pos.push(m); neg.push(m); }
    }
    for (const poly of [pos, neg]) for (let i = 2; i < poly.length; i++) out.push([poly[0], poly[i - 1], poly[i]]);
  }
  return out;
}

// Region ids, shared with src/render/regions.ts
const R = { skin: 0, jersey: 1, trim: 2, pants: 3, sock: 4, shoe: 5, glove: 6, eye: 12 };
const rp = rig.pos;
const cuts = { shoe: 0.115, sock: rp.calf_l.y - 0.075, waist: rp.spine_01.y - 0.005, stripe: rp.spine_01.y + 0.03,
  sleeve: 0.335, cuff: 0.375, wrist: rp.hand_l.x - 0.035 };
function regionOf(tri) {
  if (tri[0].fixed !== undefined) return tri[0].fixed;
  const c = tri[0].p.clone().add(tri[1].p).add(tri[2].p).divideScalar(3);
  const sum = new Map();
  for (const v of tri) for (const [k, w] of v.w) sum.set(k, (sum.get(k) ?? 0) + w);
  const top = [...sum].sort((a, b) => b[1] - a[1])[0][0];
  const ax = Math.abs(c.x);
  if (/^(upperarm|lowerarm|hand|clavicle)/.test(top) && ax > 0.2) {
    if (ax < cuts.sleeve) return R.jersey;
    if (ax < cuts.cuff) return R.trim;
    if (ax < cuts.wrist) return R.skin;
    return R.glove;
  }
  if (/^(neck|Head)/.test(top) && c.y > cuts.neck) return R.skin;
  if (c.y < cuts.shoe) return R.shoe;
  if (c.y < cuts.sock) return R.sock;
  if (c.y < cuts.waist) return R.pants;
  return R.jersey;
}

let tris = skinMesh(body, 'MI_Superhero_Male');
cuts.neck = rp.neck_01.y - 0.01;
for (const y of [cuts.shoe, cuts.sock, cuts.waist, cuts.neck]) tris = cut(tris, 'y', y);
for (const x of [cuts.sleeve, cuts.cuff, cuts.wrist]) { tris = cut(tris, 'x', x); tris = cut(tris, 'x', -x); }
tris.push(...skinMesh(body, 'MI_Eyes', R.eye));

const crown = Math.max(...tris.flat().map((v) => v.p.y));
const S = HEIGHT / crown;

const pos = [], nor = [], jnt = [], wgt = [], reg = [], ind = [];
const seen = new Map();
for (const tri of tris) {
  const region = regionOf(tri);
  for (const v of tri) {
    const key = `${region}|${v.p.x.toFixed(5)},${v.p.y.toFixed(5)},${v.p.z.toFixed(5)}|${v.n.x.toFixed(2)},${v.n.y.toFixed(2)},${v.n.z.toFixed(2)}`;
    let i = seen.get(key);
    if (i === undefined) {
      i = pos.length / 3;
      seen.set(key, i);
      pos.push(v.p.x * S, v.p.y * S, v.p.z * S);
      nor.push(v.n.x, v.n.y, v.n.z);
      const top = [...v.w].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const total = top.reduce((a, b) => a + b[1], 0);
      for (let k = 0; k < 4; k++) { jnt.push(top[k] ? BONES.indexOf(top[k][0]) : 0); wgt.push(top[k] ? top[k][1] / total : 0); }
      reg.push(region);
    }
    ind.push(i);
  }
}

// ---- write
const doc = new Document();
const buf = doc.createBuffer();
const acc = (arr, type, Ctor) => doc.createAccessor().setType(type).setArray(new Ctor(arr)).setBuffer(buf);
const prim = doc.createPrimitive()
  .setAttribute('POSITION', acc(pos, 'VEC3', Float32Array))
  .setAttribute('NORMAL', acc(nor, 'VEC3', Float32Array))
  .setAttribute('JOINTS_0', acc(jnt, 'VEC4', Uint8Array))
  .setAttribute('WEIGHTS_0', acc(wgt, 'VEC4', Float32Array))
  .setAttribute('_REGION', acc(reg, 'SCALAR', Float32Array))
  .setIndices(acc(ind, 'SCALAR', Uint16Array))
  .setMaterial(doc.createMaterial('body'));

const scene = doc.createScene('player');
const nodes = {};
for (const b of BONES) {
  const par = rig.parent[b];
  const off = (b === 'root' ? V() : rp[b].clone().sub(par === 'root' ? V() : rp[par])).multiplyScalar(S);
  nodes[b] = doc.createNode(b).setTranslation(off.toArray());
}
for (const b of BONES) if (rig.parent[b]) nodes[rig.parent[b]].addChild(nodes[b]);
const skin = doc.createSkin().setSkeleton(nodes.root);
const ibm = [];
for (const b of BONES) {
  skin.addJoint(nodes[b]);
  const p = b === 'root' ? V() : rp[b].clone().multiplyScalar(S);
  ibm.push(...new Matrix4().makeTranslation(-p.x, -p.y, -p.z).elements);
}
skin.setInverseBindMatrices(acc(ibm, 'MAT4', Float32Array));
const mesh = doc.createNode('body').setMesh(doc.createMesh('body').addPrimitive(prim)).setSkin(skin);
scene.addChild(nodes.root).addChild(mesh);

const clips = buildClips(rig, source);
const meta = {};
for (const [name, clip] of Object.entries(clips)) {
  const n = Math.max(2, Math.round(clip.dur * FPS) + 1);
  const times = [], rot = BONES.map(() => []), trans = [], prev = [];
  const frames = [];
  for (let f = 0; f < n; f++) {
    const t = (f / (n - 1)) * clip.dur;
    const pose = clip.at(clip.loop && f === n - 1 ? 0 : t);
    // in place: the game moves players, so travel across the ground stays small
    if (['idle', 'walk', 'jog', 'sprint', 'backpedal', 'backrun', 'block'].includes(name)) { pose.pelvis.x = pose.pelvis.x * 0.5; }
    frames.push(pose);
    times.push(t);
  }
  if (['idle', 'walk', 'jog', 'sprint', 'backpedal', 'backrun', 'block'].includes(name)) {
    const meanZ = frames.reduce((a, p) => a + p.pelvis.z, 0) / n;
    if (name !== 'jog' && name !== 'sprint') for (const p of frames) p.pelvis.z += rp.pelvis.z - meanZ + (name.startsWith('back') ? -0.06 : 0);
  }
  if (name === 'walk') {
    const ys = frames.slice(0, -1).map((p) => fk(rig, p).ball_l.y);
    const low = Math.min(...ys) + 0.05, m = ys.length;
    let start = 0;
    for (let f = 0; f < m; f++) if (ys[f] < low && ys[(f - 1 + m) % m] >= low) { start = f; break; }
    const turned = frames.slice(0, -1);
    turned.push(...turned.splice(0, start));
    turned.push(turned[0]);
    frames.splice(0, frames.length, ...turned);
  }
  for (const pose of frames) {
    BONES.forEach((b, i) => {
      const par = rig.parent[b];
      const q = par ? pose.d[par].clone().invert().multiply(pose.d[b]) : pose.d[b].clone();
      if (prev[i] && prev[i].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      prev[i] = q;
      rot[i].push(q.x, q.y, q.z, q.w);
    });
    trans.push(pose.pelvis.x * S, pose.pelvis.y * S, pose.pelvis.z * S);
  }
  // planted-foot speed, so the game can match playback to yards per second
  let speed = 0;
  if (['walk', 'jog', 'sprint', 'backpedal'].includes(name)) {
    const vs = [];
    const feet = frames.map((p) => fk(rig, p));
    for (const s of ['ball_l', 'ball_r']) {
      const low = Math.min(...feet.map((j) => j[s].y));
      for (let f = 1; f < n; f++) {
        if (feet[f][s].y < low + 0.05 && feet[f - 1][s].y < low + 0.05) {
          const v = Math.abs(feet[f][s].z - feet[f - 1][s].z) / (clip.dur / (n - 1));
          vs.push(v);
        }
      }
    }
    vs.sort((a, b) => a - b);
    const mid = vs.slice(Math.floor(vs.length * 0.3));
    speed = (mid.reduce((a, b) => a + b, 0) / mid.length) * S;
  }
  // hand-made cycles know their own ground speed exactly
  if (clip.ground) speed = clip.ground * S;
  meta[name] = { loop: clip.loop, speed: +speed.toFixed(2), duration: +clip.dur.toFixed(3), ...(clip.release ? { release: +clip.release.toFixed(3) } : {}) };
  const anim = doc.createAnimation(name);
  const input = acc(times, 'SCALAR', Float32Array);
  const channel = (node, p, output) => {
    const s = doc.createAnimationSampler().setInput(input).setOutput(output);
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(p).setSampler(s));
  };
  BONES.forEach((b, i) => { if (b !== 'root') channel(nodes[b], 'rotation', acc(rot[i], 'VEC4', Float32Array)); });
  channel(nodes.pelvis, 'translation', acc(trans, 'VEC3', Float32Array));
}
const K = clips.kick.travel, r3 = (x) => +x.toFixed(3);
writeFileSync(path('../src/play/kick-motion.ts'), `/** Made by scripts/build-player.mjs from the kick clip: do not edit. Where the kicker is during the clip, in yards from the ball. */
export const KICK_MOTION = {
  hit: ${r3(K.hit)},        // seconds into the clip when his foot meets the ball
  seconds: ${r3(clips.kick.dur)},
  path: ${JSON.stringify(K.path.map(([t, x, z]) => [r3(t), r3(x * S), r3(z * S)])).replaceAll('],[', '], [')} as const, // [seconds, x, z]
};
`);
mesh.setExtras({ clips: meta });
await new NodeIO().write(OUT, doc);
console.log('triangles', ind.length / 3, 'vertices', pos.length / 3, 'bytes', statSync(OUT).size, 'scale', S.toFixed(3));
console.log(meta);
