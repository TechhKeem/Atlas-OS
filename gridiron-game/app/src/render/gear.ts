/** Our own helmet, pads and belt, built around the body's rest pose and bound rigidly to bones,
 *  then merged with the body into one skinned geometry per build (one draw call per player). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REGION } from './regions';

export type Build = 'light' | 'medium' | 'heavy';
export const BUILD_SCALE: Record<Build, [number, number, number]> = {
  light: [0.95, 0.985, 0.95], medium: [1, 1, 1], heavy: [1.07, 1.01, 1.08],
};
const SWELL: Record<Build, { all: number; belly: number; pad: number }> = {
  light: { all: -0.006, belly: 0, pad: 0.95 }, medium: { all: 0.004, belly: 0, pad: 1 }, heavy: { all: 0.022, belly: 0.05, pad: 1.06 },
};

type Joints = Record<string, { index: number; pos: THREE.Vector3 }>;

function skinned(geo: THREE.BufferGeometry, region: number, bone: number, bone2 = bone, weight2?: (p: THREE.Vector3) => number) {
  const g = geo.index ? geo : geo.setIndex([...Array(geo.getAttribute('position').count).keys()]);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const n = pos.count, ji = new Uint8Array(n * 4), jw = new Float32Array(n * 4), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const w = weight2 ? weight2(p.fromBufferAttribute(pos, i)) : 0;
    ji[i * 4] = bone; ji[i * 4 + 1] = bone2; jw[i * 4] = 1 - w; jw[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4));
  g.setAttribute('region', new THREE.BufferAttribute(new Float32Array(n).fill(region), 1));
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

/** A grid surface from a point function; `keep` can leave holes. */
function grid(nu: number, nv: number, at: (u: number, v: number) => THREE.Vector3, keep?: (u: number, v: number) => boolean) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    pos.push(...at(u, v).toArray()); uv.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (keep && !keep((i + 0.5) / nu, (j + 0.5) / nv)) continue;
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const tube = (pts: THREE.Vector3[], r: number, seg = 12) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 4, false);

function helmet(center: THREE.Vector3, bone: number): THREE.BufferGeometry[] {
  const R = new THREE.Vector3(0.146, 0.158, 0.172); // half width, height, depth (yards)
  const out: THREE.BufferGeometry[] = [];
  // Latitude runs left to right.
  const shellDir = (u: number, v: number) => {
    const lat = u * Math.PI, around = v * Math.PI * 2;
    return new THREE.Vector3(Math.cos(lat), Math.sin(lat) * Math.cos(around), Math.sin(lat) * Math.sin(around));
  };
  out.push(skinned(grid(16, 28, (u, v) => shellDir(u, v).multiply(R).add(center), (u, v) => {
    const d = shellDir(u, v);
    const face = d.z > 0.5 && d.y < 0.3 && Math.abs(d.x) < 0.75;
    const under = d.y < -0.84 || (d.y < -0.45 && d.z > 0.1);
    return !face && !under;
  }), REGION.helmet, bone));
  // Our motif, "yard ticks": short hash marks over the crown, every third one longer, as on a field.
  for (let i = 0; i < 12; i++) {
    const at = THREE.MathUtils.lerp(-0.95, 2.05, i / 11), half = i % 3 === 1 ? 0.052 : 0.032; // angle back from the top
    const tick = grid(4, 1, (u, v) => {
      const a = at + (v - 0.5) * 0.12, x = (u - 0.5) * 2 * half, k = Math.sqrt(1 - (x / R.x) ** 2) * 1.025;
      return new THREE.Vector3(x, Math.cos(a) * R.y * k, -Math.sin(a) * R.z * k).add(center);
    });
    out.push(skinned(tick, REGION.stripe, bone));
  }
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x * R.x, y * R.y, z * R.z).add(center);
  const bars = [
    [P(-0.86, 0.06, 0.55), P(-0.52, 0.06, 1.02), P(0, 0.06, 1.16), P(0.52, 0.06, 1.02), P(0.86, 0.06, 0.55)],
    [P(-0.9, -0.34, 0.45), P(-0.55, -0.4, 1.05), P(0, -0.42, 1.2), P(0.55, -0.4, 1.05), P(0.9, -0.34, 0.45)],
    [P(-0.82, -0.56, 0.3), P(-0.45, -0.76, 0.9), P(0, -0.8, 1.04), P(0.45, -0.76, 0.9), P(0.82, -0.56, 0.3)],
    [P(-0.36, 0.07, 1.1), P(-0.38, -0.42, 1.16), P(-0.3, -0.77, 0.96)],
    [P(0.36, 0.07, 1.1), P(0.38, -0.42, 1.16), P(0.3, -0.77, 0.96)],
  ];
  for (const b of bars) out.push(skinned(tube(b, 0.0085, b.length > 3 ? 14 : 6), REGION.mask, bone));
  return out;
}

/** Half width and depth of the pad shell at a height, by interpolation. */
function profile(rows: number[][], y: number) {
  let i = 0;
  while (i < rows.length - 2 && y > rows[i + 1]![0]!) i++;
  const a = rows[i]!, b = rows[i + 1]!;
  const t = THREE.MathUtils.clamp((y - a[0]!) / (b[0]! - a[0]!), 0, 1);
  return { w: THREE.MathUtils.lerp(a[1]!, b[1]!, t), d: THREE.MathUtils.lerp(a[2]!, b[2]!, t), z: THREE.MathUtils.lerp(a[3]!, b[3]!, t) };
}

/** "Yard ticks" down the outside of each leg. Each mark takes the weights of the cloth beneath it. */
function pantsTicks(body: THREE.BufferGeometry, hipY: number, kneeY: number): THREE.BufferGeometry[] {
  const pos = body.getAttribute('position'), reg = body.getAttribute('region');
  const ji = body.getAttribute('skinIndex'), jw = body.getAttribute('skinWeight');
  const cloth: number[] = [];
  for (let i = 0; i < pos.count; i++) if (reg.getX(i) === REGION.pants) cloth.push(i);
  const out: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) for (let n = 0; n < 9; n++) {
    const y = THREE.MathUtils.lerp(hipY - 0.03, kneeY + 0.01, n / 8), half = n % 4 === 0 ? 0.052 : 0.03;
    // the surface: furthest point outwards near this height and depth
    let zSum = 0, count = 0;
    for (const i of cloth) if (Math.abs(pos.getY(i) - y) < 0.05 && pos.getX(i) * side > 0.02) { zSum += pos.getZ(i); count++; }
    if (!count) continue;
    const zMid = zSum / count;
    const g = grid(3, 1, (u, v) => {
      const z = zMid + side * (u - 0.5) * 2 * half, yy = y + (v - 0.5) * 0.02;
      let x = 0;
      for (const i of cloth) {
        const xi = pos.getX(i) * side;
        const near = 1 - Math.hypot((pos.getY(i) - yy) / 0.07, (pos.getZ(i) - z) / 0.07);
        if (xi > 0.02 && near > 0) x = Math.max(x, xi - (1 - near) * 0.012);
      }
      return new THREE.Vector3(side * ((x || 0.12) + 0.005), yy, z);
    });
    const p = g.getAttribute('position'), idx = new Uint8Array(p.count * 4), wgt = new Float32Array(p.count * 4);
    for (let k = 0; k < p.count; k++) {
      let best = 0, bd = Infinity;
      for (const i of cloth) {
        const d = (pos.getX(i) - p.getX(k)) ** 2 + (pos.getY(i) - p.getY(k)) ** 2 + (pos.getZ(i) - p.getZ(k)) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      for (let c = 0; c < 4; c++) { idx[k * 4 + c] = ji.getComponent(best, c); wgt[k * 4 + c] = jw.getComponent(best, c); }
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
    g.setAttribute('region', new THREE.BufferAttribute(new Float32Array(p.count).fill(REGION.pantsTick), 1));
    out.push(g);
  }
  return out;
}

export function makeGeometry(body: THREE.BufferGeometry, joints: Joints, build: Build): THREE.BufferGeometry {
  const swell = SWELL[build];
  const b = body.clone();
  const pos = b.getAttribute('position') as THREE.BufferAttribute;
  const nor = b.getAttribute('normal') as THREE.BufferAttribute;
  const reg = b.getAttribute('region') as THREE.BufferAttribute;
  const waist = joints.spine_01!.pos.y;
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const torsoZ = joints.spine_02!.pos.z;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const r = reg.getX(i);
    if (r !== REGION.jersey && r !== REGION.trim && r !== REGION.pants && r !== REGION.sock && r !== REGION.skin) continue;
    if (p.y > joints.neck_01!.pos.y) continue;
    let s = swell.all;
    if (swell.belly && n.z > 0 && Math.abs(p.x) < 0.2) s += swell.belly * n.z * Math.max(0, 1 - Math.abs(p.y - waist - 0.08) / 0.28);
    p.addScaledVector(n, s);
    pos.setXYZ(i, p.x, p.y, p.z);
  }

  const j = (name: string) => joints[name]!;
  const helmetAt = new THREE.Vector3(0, j('Head').pos.y + 0.062, j('Head').pos.z + 0.026);
  // Nothing of the head may poke out of the back or sides of the helmet.
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (p.y < j('Head').pos.y - 0.02) continue;
    const r = reg.getX(i);
    if (r !== REGION.skin && r !== REGION.eye) continue;
    const d = p.clone().sub(helmetAt);
    const out = Math.hypot(d.x / 0.146, d.y / 0.158, d.z / 0.172);
    const front = d.z > 0.07 && Math.abs(d.x) < 0.1;
    if (!front && out > 0.86) { p.copy(helmetAt).addScaledVector(d, 0.86 / out); pos.setXYZ(i, p.x, p.y, p.z); }
  }
  // Cleats of our own replace the model's bare feet.
  const index = b.index!.array, kept: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const t = [index[i]!, index[i + 1]!, index[i + 2]!];
    if (!(reg.getX(t[0]!) === REGION.shoe && t.every((v) => pos.getY(v) < 0.1))) kept.push(...t);
  }
  b.setIndex(kept);
  const shoes: THREE.BufferGeometry[] = [];
  for (const s of ['l', 'r']) {
    const ankle = j(`foot_${s}`).pos, ball = j(`ball_${s}`).pos;
    const heel = ankle.z - 0.075, toe = ball.z + 0.095;
    // along the shoe: [fraction, half width, height]
    const rows = [[0, 0.025, 0.07], [0.08, 0.052, 0.13], [0.3, 0.062, 0.15], [0.55, 0.064, 0.105], [0.8, 0.064, 0.072], [0.95, 0.048, 0.055], [1, 0.012, 0.035]];
    const g = grid(14, rows.length - 1, (u, v) => {
      const [f, w, h] = rows[Math.round(v * (rows.length - 1))] as [number, number, number];
      const a = u * Math.PI * 2, c = Math.cos(a), n = Math.sin(a);
      return new THREE.Vector3(ankle.x + Math.sign(c) * Math.abs(c) ** 0.7 * w, n > 0 ? 0.012 + n ** 0.7 * (h - 0.012) : 0.012 * (1 + n),
        THREE.MathUtils.lerp(heel, toe, f));
    });
    const sole = grid(14, 1, (u, v) => {
      const a = u * Math.PI * 2, c = Math.cos(a), n = Math.sin(a);
      // an oval slab: u runs round the foot, v from the turf up to the upper
      const z = (heel + toe) / 2 + n * ((toe - heel) / 2 + 0.006);
      return new THREE.Vector3(ankle.x + c * (0.069 - 0.012 * Math.max(0, -n)), v * 0.028, z);
    });
    shoes.push(skinned(sole, REGION.sole, j(`foot_${s}`).index, j(`ball_${s}`).index,
      (q) => THREE.MathUtils.clamp((q.z - ball.z + 0.03) / 0.06, 0, 1)));
    shoes.push(skinned(g, REGION.shoe, j(`foot_${s}`).index, j(`ball_${s}`).index,
      (q) => THREE.MathUtils.clamp((q.z - ball.z + 0.03) / 0.06, 0, 1)));
  }
  const parts: THREE.BufferGeometry[] = [b, ...shoes, ...helmet(helmetAt, j('Head').index)];

  // Cloth that the pads cover is drawn in, so it cannot poke through them.
  for (let i = 0; i < pos.count; i++) {
    const r = reg.getX(i);
    p.fromBufferAttribute(pos, i);
    if ((r !== REGION.jersey && r !== REGION.trim) || p.y < j('spine_03').pos.y || Math.abs(p.x) > j('upperarm_l').pos.x + 0.12) continue;
    n.fromBufferAttribute(nor, i);
    p.addScaledVector(n, -0.022 - swell.all);
    pos.setXYZ(i, p.x, p.y, p.z);
  }

  // Pad shell under the jersey: rows of [height, half width, half depth, centre z].
  const top = j('neck_01').pos.y, chest = j('spine_03').pos.y, k = swell.pad;
  const low = j('spine_02').pos.y - 0.02;
  const belly = swell.belly * 0.8;
  const rows = [
    [low, 0.176 * k, 0.140 + belly, torsoZ + 0.012 + belly * 0.3],
    [chest, 0.235 * k, 0.175 * k + belly * 0.3, torsoZ + 0.018],
    [chest + (top - chest) * 0.5, 0.318 * k, 0.188 * k, torsoZ + 0.0],
    [top - 0.035, 0.348 * k, 0.162 * k, torsoZ - 0.022],
    [top + 0.04, 0.268 * k, 0.122, torsoZ - 0.034],
    [top + 0.07, 0.09, 0.09, torsoZ - 0.025],
  ];
  // the shell must clear the body underneath, or back and chest poke through the numbers
  for (const row of rows) {
    let front = -1, back = 1;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      if (reg.getX(i) !== REGION.jersey || Math.abs(p.y - row[0]!) > 0.055 || Math.abs(p.x) > row[1]! * 0.8) continue;
      front = Math.max(front, p.z); back = Math.min(back, p.z);
    }
    if (front > back && row[0]! < top - 0.02) {
      const f = Math.max(row[3]! + row[2]!, front + 0.018), k0 = Math.min(row[3]! - row[2]!, back - 0.018);
      row[2] = (f - k0) / 2; row[3] = (f + k0) / 2;
    }
  }

  const POW = 2.6;
  const super_ = (c: number) => Math.sign(c) * Math.abs(c) ** (2 / POW);
  const bend = (q: THREE.Vector3) => THREE.MathUtils.clamp((chest + 0.03 - q.y) / (chest + 0.03 - low), 0, 0.8);
  const yokeY = top - 0.045; // the solid yoke starts here
  for (const [y0, y1, nv, region] of [[rows[0]![0]!, yokeY, 14, REGION.jersey], [yokeY, rows[rows.length - 1]![0]!, 8, REGION.yoke]] as const) {
    const shell = grid(32, nv, (u, v) => {
      const y = THREE.MathUtils.lerp(y0, y1, v), r = profile(rows, y), a = -u * Math.PI * 2;
      return new THREE.Vector3(super_(Math.cos(a)) * r.w, y, r.z + super_(Math.sin(a)) * r.d);
    });
    parts.push(skinned(shell, region, j('spine_03').index, j('spine_02').index, bend));
  }

  // Numbers follow the shell surface, a hair outside it.
  const ny1 = yokeY - 0.008, ny0 = ny1 - 0.235;
  for (const front of [1, -1]) {
    const half = front > 0 ? 0.135 : 0.155;
    const g = grid(10, 12, (u, v) => {
      const y = THREE.MathUtils.lerp(ny1, ny0, v), x = front * (u - 0.5) * 2 * half, r = profile(rows, y);
      const z = r.z + front * (r.d * (1 - Math.min(0.95, Math.abs(x / r.w)) ** POW) ** (1 / POW) + 0.016);
      return new THREE.Vector3(x, y, z);
    });
    parts.push(skinned(g, REGION.number, j('spine_03').index, j('spine_02').index, bend));
  }

  // Shoulder caps swing with the arm, but their inner edge stays with the chest, so raising a hand never tears them.
  // Only their top carries the yoke colour: where they meet the shell it is jersey on jersey.
  for (const [s, side] of [['l', 1], ['r', -1]] as const) {
    const a = j(`upperarm_${s}`);
    for (const [t0, t1, from, to, region, nt] of [
      [-0.07, 0.115, -0.3, 0.3, REGION.yoke, 4], [-0.07, 0.115, 0.3, 1.7, REGION.jersey, 4], [0.115, 0.148, 0, 2, REGION.trim, 1]] as const) {
      const g = grid(14, nt, (u, v) => {
        const t = THREE.MathUtils.lerp(t0, t1, v), ang = THREE.MathUtils.lerp(from, to, u) * Math.PI;
        const rad = (t < 0 ? 0.122 * Math.sqrt(Math.max(0.05, 1 - (t / 0.09) ** 2)) : 0.122 - t * 0.29) * k;
        return new THREE.Vector3(a.pos.x + side * t, a.pos.y + 0.004 + Math.cos(ang) * rad, a.pos.z + side * Math.sin(ang) * rad);
      });
      parts.push(skinned(g, region, a.index, j('spine_03').index,
        (q) => THREE.MathUtils.clamp(0.7 - ((q.x - a.pos.x) * side + 0.07) * 4.2, 0, 0.7)));
    }
  }

  parts.push(...pantsTicks(b, j('pelvis').pos.y, j('calf_l').pos.y));

  // Belt, measured from the body at the waist line.
  const by = waist + 0.008;
  let w = 0.12, zmin = 0, zmax = 0;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (Math.abs(p.y - by) < 0.05 && Math.abs(p.x) < 0.26) { w = Math.max(w, Math.abs(p.x)); zmin = Math.min(zmin, p.z); zmax = Math.max(zmax, p.z); }
  }
  const belt = grid(24, 1, (u, v) => {
    const a = -u * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * (w + 0.006), by + (v - 0.5) * 0.05, (zmin + zmax) / 2 + Math.sin(a) * ((zmax - zmin) / 2 + 0.008));
  });
  parts.push(skinned(belt, REGION.belt, j('pelvis').index, j('spine_01').index, () => 0.5));

  for (const g of parts) for (const name of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'region'].includes(name)) g.deleteAttribute(name);
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('player gear did not merge');
  return merged;
}
