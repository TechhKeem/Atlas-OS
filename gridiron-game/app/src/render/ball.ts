/** A prolate leather ball with stripes and laces; spirals along its flight. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BallView } from './types';
import type { Players } from './players';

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
  private view: BallView | null = null;
  private last = new THREE.Vector3();
  private dir = new THREE.Vector3(0, 0, 1);
  private spin = 0;
  private thrower = '';
  private holder = '';
  private from = new THREE.Vector3();
  private blend = 0;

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
  }

  set(view: BallView | null) { this.view = view; }

  update(dt: number, players: Players) {
    const v = this.view;
    this.mesh.visible = !!v;
    this.shadow.visible = false;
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
    const vel = this.mesh.position.clone().sub(this.last);
    this.last.copy(this.mesh.position);
    const d = vel.length();
    if (d > 0.01 && d < 4) this.dir.copy(vel).divideScalar(d);
    if (d > 0.01) this.spin += dt * 38;
    this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.dir)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.spin));
    this.shadow.visible = true;
    this.shadow.position.set(v.x, 0.03, v.z);
  }
}
