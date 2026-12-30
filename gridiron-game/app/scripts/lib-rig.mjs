// Read a meshopt-compressed source GLB into plain rig data (armature space, +y up, faces +z).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3, Quaternion } from 'three';

await MeshoptDecoder.ready;
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

export async function load(file) {
  const doc = await io.read(file);
  const root = doc.getRoot();
  const nodes = new Map();
  for (const n of root.listNodes()) if (!nodes.has(n.getName())) nodes.set(n.getName(), n);
  const parentName = (n) => root.listNodes().find((p) => p.listChildren().includes(n))?.getName();
  const world = (n) => new Matrix4().fromArray(n.getWorldMatrix());
  const rest = {};
  for (const s of root.listSkins()) for (const j of s.listJoints()) {
    const q = new Quaternion(), p = new Vector3(), sc = new Vector3();
    world(j).decompose(p, q, sc);
    rest[j.getName()] = { q, p, parent: parentName(j), lt: new Vector3(...j.getTranslation()), lq: new Quaternion(...j.getRotation()) };
  }
  return { doc, root, rest, world };
}

// Sample an animation: returns (t) => {name: {q: localQuat, t: localTranslation}}
export function sampler(rig, anim) {
  const ch = [];
  let dur = 0;
  for (const c of anim.listChannels()) {
    const s = c.getSampler(), path = c.getTargetPath();
    const times = s.getInput().getArray();
    const out = s.getOutput();
    const vals = [];
    for (let i = 0; i < out.getCount(); i++) vals.push(out.getElement(i, []));
    if (s.getInterpolation() === 'CUBICSPLINE') { for (let i = 0; i < times.length; i++) vals[i] = vals[i * 3 + 1]; vals.length = times.length; }
    dur = Math.max(dur, times[times.length - 1]);
    ch.push({ name: c.getTargetNode().getName(), path, times, vals });
  }
  const at = (t) => {
    const out = {};
    for (const c of ch) {
      const T = c.times;
      let lo = 0, hi = T.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
      const a = T.length > 1 ? Math.min(1, Math.max(0, (t - T[lo]) / (T[hi] - T[lo] || 1))) : 0;
      const u = c.vals[lo], v = c.vals[hi];
      const o = (out[c.name] ??= {});
      if (c.path === 'rotation') o.q = new Quaternion(...u).normalize().slerp(new Quaternion(...v).normalize(), a);
      else if (c.path === 'translation') o.t = new Vector3(...u).lerp(new Vector3(...v), a);
    }
    return out;
  };
  return { at, dur };
}
