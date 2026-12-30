/** A prolate leather ball with stripes and laces; spirals along its flight. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BallView } from './types';
import type { Players } from './players';

const TRAIL = 22; // points in the streak
const LEN = 0.155, RAD = 0.092; // half length and radius, yards (a touch over life size so it reads)

function paint(g: THREE.BufferGeometry, color: (z: number) => THREE.Color) {
  const flat = g.index ? g.toNonIndexed() : g;
  const pos = flat.getAttribute('position'), col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) color(pos.getZ(i)).toArray(col, i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
  flat.deleteAttribute('uv');
  return flat;
}

export class Ball {
  readonly mesh: THREE.Mesh;
  readonly shadow: THREE.Mesh;
  readonly tee: THREE.Mesh;
  private view: BallView | null = null;
  private last = new THREE.Vector3();
  private dir = new THREE.Vector3(0, 0, 1);
  private spin = 0;
  private thrower = '';
  private holder = '';
  private from = new THREE.Vector3();
  private blend = 0;
  /** A chalk streak behind a pass, always turned to the camera, so a small brown ball can be followed over grass and crowd. */
  readonly trail: THREE.Mesh;
  private path: THREE.Vector3[] = [];

  constructor() {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20 * 2 - 1;
      pts.push(new THREE.Vector2(RAD * Math.max(0, 1 - t * t) ** 0.78, t * LEN));
    }
    const leather = new THREE.Color('#7a3b1c'), white = new THREE.Color('#f2eee2');
    const hull = paint(new THREE.LatheGeometry(pts, 20).rotateX(Math.PI / 2), () => leather);
    // two white rings, coloured per triangle so their edges stay sharp
    const p = hull.getAttribute('position'), col = hull.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i += 3) {
      const z = Math.abs(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / LEN;
      if (z > 0.6 && z < 0.7) for (let k = 0; k < 3; k++) col.setXYZ(i + k, white.r, white.g, white.b);
    }
    const parts = [hull, paint(new THREE.BoxGeometry(0.01, 0.006, 0.13).translate(0, RAD + 0.001, 0), () => white)];
    for (let i = -3; i <= 3; i++) parts.push(paint(new THREE.BoxGeometry(0.042, 0.008, 0.008).translate(0, RAD - Math.abs(i) * 0.0012, i * 0.019), () => white));
    this.mesh = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x332218 }));
    this.mesh.visible = false;
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.visible = false;
    this.tee = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 0.05, 12), new THREE.MeshPhongMaterial({ color: '#ff6a2b' }));
    this.tee.visible = false;
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const fade = new Float32Array(TRAIL * 8);
    for (let i = 0; i < TRAIL; i++) { const a = 0.75 * (1 - i / (TRAIL - 1)); fade.set([0.95, 0.94, 0.9, a, 0.95, 0.94, 0.9, a], i * 8); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
    g.setAttribute('color', new THREE.BufferAttribute(fade, 4)); g.setIndex(idx);
    this.trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.trail.frustumCulled = false; this.trail.visible = false;
  }

  set(view: BallView | null) { this.view = view; }

  /** Call once the camera is placed: a ball in flight never gets smaller on screen than it is about 12 yards away. */
  face(camera: THREE.Camera) {
    const v = this.view, flying = !!v && !v.heldBy && this.shadow.visible && v.y > 0.6, at = this.mesh.position;
    const far = flying ? THREE.MathUtils.clamp(camera.position.distanceTo(at) / 12, 1, 3) : 1;
    this.mesh.scale.setScalar(far); this.shadow.scale.setScalar(far);
    if (!flying || (this.path[0] && this.path[0].distanceTo(at) > 4)) this.path.length = 0;
    if (flying && (!this.path[0] || this.path[0].distanceTo(at) > 0.25)) { this.path.unshift(at.clone()); if (this.path.length > TRAIL) this.path.pop(); }
    this.trail.visible = flying && this.path.length > 2;
    if (!this.trail.visible) return;
    const pos = this.trail.geometry.getAttribute('position') as THREE.BufferAttribute, along = new THREE.Vector3(), side = new THREE.Vector3();
    for (let i = 0; i < TRAIL; i++) {
      const p = this.path[Math.min(i, this.path.length - 1)]!, q = this.path[Math.min(i + 1, this.path.length - 1)]!;
      if (p !== q) along.copy(p).sub(q);
      side.copy(camera.position).sub(p).cross(along).normalize().multiplyScalar(0.075 * far * (1 - i / TRAIL));
      pos.setXYZ(i * 2, p.x + side.x, p.y + side.y, p.z + side.z); pos.setXYZ(i * 2 + 1, p.x - side.x, p.y - side.y, p.z - side.z);
    }
    pos.needsUpdate = true;
  }

  update(dt: number, players: Players) {
    const v = this.view;
    this.mesh.visible = !!v;
    this.shadow.visible = false;
    // the tee stays where the ball was kicked from until the next play
    if (v?.rest === 'tee') { this.tee.visible = true; this.tee.position.set(v.x, 0.025, v.z); }
    else if (!v || !v.tumble) this.tee.visible = false;
    if (!v) return;
    if (v.heldBy && players.ballPose(v.heldBy, this.mesh.position, this.mesh.quaternion)) {
      this.holder = v.heldBy;
      this.thrower = '';
      this.last.copy(this.mesh.position);
      return;
    }
    // Let go by a thrower: it stays in his hand up to the release frame, then joins the flight the game has given it.
    if (this.holder && players.holding(this.holder)) this.thrower = this.holder;
    this.holder = '';
    if (this.thrower) {
      if (players.holding(this.thrower) && players.ballPose(this.thrower, this.mesh.position, this.mesh.quaternion)) {
        this.from.copy(this.mesh.position);
        this.last.copy(this.mesh.position);
        this.blend = 1;
        return;
      }
      this.thrower = '';
    }
    this.mesh.position.set(v.x, Math.max(RAD, v.y), v.z);
    if (this.blend > 0) {
      this.blend = Math.max(0, this.blend - dt / 0.16);
      this.mesh.position.lerp(this.from, this.blend);
    }
    if (v.rest) { // on its point, leaning back a little toward the kicker
      this.mesh.position.set(v.x, LEN + (v.rest === 'tee' ? 0.04 : 0.005), v.z);
      this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, -0.18).normalize());
      this.last.copy(this.mesh.position);
      this.shadow.visible = true; this.shadow.position.set(v.x, 0.03, v.z);
      return;
    }
    const vel = this.mesh.position.clone().sub(this.last);
    this.last.copy(this.mesh.position);
    const d = vel.length();
    if (d > 0.01 && d < 4) this.dir.copy(vel).divideScalar(d);
    if (d > 0.01) this.spin += dt * (v.tumble ? 15 : 38);
    if (v.tumble) { // end over end about the line across its path
      const across = new THREE.Vector3(this.dir.z, 0, -this.dir.x).normalize();
      this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(across, -this.spin));
      this.shadow.visible = true; this.shadow.position.set(v.x, 0.03, v.z);
      return;
    }
    this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.dir)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.spin));
    this.shadow.visible = true;
    this.shadow.position.set(v.x, 0.03, v.z);
  }
}
