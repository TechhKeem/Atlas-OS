/** The 22 players: skinned models, animation state, shadows and the control ring. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BUILD_SCALE, makeGeometry, type Build } from './gear';
import { NumberAtlas, hash, playerMaterial, type PlayerMaterial } from './uniform';
import type { Anim, BallView, PlayerView, TeamLook } from './types';

interface ClipInfo { loop: boolean; speed: number; duration: number; release?: number }
const FADE = 0.15;
const GAIT = ['idle', 'walk', 'jog', 'sprint'] as const;
const BACK = ['idle', 'backpedal', 'backrun'] as const;
const LOWER = /^(pelvis\.|(thigh|calf|foot|ball)_)/;

/** One thing a player is doing. While it is replaced it fades out as the next fades in. */
interface Layer { key: string; upper: string; lower: string; t: number; w: number; loop: boolean }

interface Player {
  root: THREE.Group; mesh: THREE.SkinnedMesh; mixer: THREE.AnimationMixer; bones: Record<string, THREE.Bone>;
  mat: PlayerMaterial; actions: Map<string, THREE.AnimationAction>; layers: Layer[];
  build: Build; key: string; seen: number; view: PlayerView;
  stride: number; back: number;   // gait phases, in cycles
  down: '' | 'front' | 'back';    // which way the player went to ground
  reach: number;                  // how far the arms are steering toward a target
  wrap: string;                   // the man being tackled
}

const BENCH = 90; // two full game-day squads, less the 22 on the field

export class Players {
  readonly group = new THREE.Group();
  private players = new Map<string, Player>();
  /** Men off the field, kept ready: rebuilding 22 players and their graphics programs at every snap froze the picture. */
  private bench = new Map<string, Player>();
  private geometry = {} as Record<Build, THREE.BufferGeometry>;
  private clips = new Map<string, THREE.AnimationClip>();
  private info!: Record<Anim, ClipInfo>;
  private rootBone!: THREE.Bone;
  private inverses!: THREE.Matrix4[];
  private boneNames!: string[];
  private atlas = new NumberAtlas();
  private looks: [TeamLook, TeamLook] = [
    { name: 'Home', primary: '#1d3f8f', secondary: '#e8e8ec', numberColor: '#ffffff' },
    { name: 'Away', primary: '#e8e8ec', secondary: '#8f1d2c', numberColor: '#16161a' },
  ];
  private shadows: THREE.InstancedMesh;
  private ring: THREE.Mesh;
  private controlled: string | null = null;
  private frame = 0;
  private time = 0;

  constructor() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)'); grad.addColorStop(0.55, 'rgba(0,0,0,0.35)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    this.shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 24);
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = 1;
    this.ring = new THREE.Mesh(// thin, with a gap on the side the player faces
      new THREE.RingGeometry(0.72, 0.78, 56, 1, -Math.PI / 2 + 0.28, Math.PI * 2 - 0.56).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ff6a2b', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    this.ring.renderOrder = 2;
    this.ring.visible = false;
    this.group.add(this.shadows, this.ring);
  }

  /** `dataUri` holds the model itself (base64): some hosts refuse to serve .glb files, so it travels inside the script. */
  async load(dataUri: string) {
    const bytes = Uint8Array.from(atob(dataUri.slice(dataUri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '');
    let src: THREE.SkinnedMesh | undefined;
    gltf.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) src = o as THREE.SkinnedMesh; });
    if (!src) throw new Error('player model has no skinned mesh');
    gltf.scene.updateMatrixWorld(true);
    const skeleton = src.skeleton;
    this.boneNames = skeleton.bones.map((b) => b.name);
    this.inverses = skeleton.boneInverses;
    this.rootBone = skeleton.bones[0]!;
    this.info = src.userData.clips as Record<Anim, ClipInfo>;
    const joints: Record<string, { index: number; pos: THREE.Vector3 }> = {};
    skeleton.bones.forEach((b, i) => { joints[b.name] = { index: i, pos: b.getWorldPosition(new THREE.Vector3()) }; });
    const body = src.geometry;
    body.setAttribute('region', body.getAttribute('_region'));
    body.deleteAttribute('_region');
    body.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(body.getAttribute('position').count * 2), 2));
    for (const b of ['light', 'medium', 'heavy'] as const) this.geometry[b] = makeGeometry(body, joints, b);
    // every clip is split so legs and upper body can come from different places
    for (const c of gltf.animations) {
      this.clips.set(`${c.name}|L`, new THREE.AnimationClip(`${c.name}|L`, c.duration, c.tracks.filter((t) => LOWER.test(t.name))));
      this.clips.set(`${c.name}|U`, new THREE.AnimationClip(`${c.name}|U`, c.duration, c.tracks.filter((t) => !LOWER.test(t.name))));
    }
  }

  setTeams(home: TeamLook, away: TeamLook) {
    this.looks = [home, away];
    for (const p of [...this.players.values(), ...this.bench.values()]) p.key = '';
  }

  private create(v: PlayerView): Player {
    const rootBone = this.rootBone.clone(true) as THREE.Bone;
    const bones: Record<string, THREE.Bone> = {};
    rootBone.traverse((o) => { bones[o.name] = o as THREE.Bone; });
    const mat = playerMaterial(this.atlas, v.id);
    const build = v.build ?? 'medium';
    const mesh = new THREE.SkinnedMesh(this.geometry[build], mat.material);
    const root = new THREE.Group();
    root.add(rootBone, mesh);
    mesh.bind(new THREE.Skeleton(this.boneNames.map((n) => bones[n]!), this.inverses), new THREE.Matrix4());
    // a fixed, generous sphere: cheaper than recomputing and covers lying down
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2);
    this.group.add(root);
    const phase = (hash(v.id) % 997) / 997;
    return { root, mesh, bones, mat, mixer: new THREE.AnimationMixer(root), actions: new Map(), layers: [], build, key: '', seen: 0, view: v,
      stride: phase, back: phase, down: '', reach: 0, wrap: '' };
  }

  set(views: PlayerView[]) {
    this.frame++;
    for (const v of views) {
      let p = this.players.get(v.id);
      if (!p) {
        p = this.bench.get(v.id);
        if (p) { this.bench.delete(v.id); p.root.visible = true; p.layers.length = 0; p.down = ''; p.reach = 0; p.wrap = ''; for (const a of p.actions.values()) a.setEffectiveWeight(0); }
        else p = this.create(v);
        this.players.set(v.id, p);
      }
      p.seen = this.frame;
      p.view = v;
      const build = v.build ?? 'medium';
      if (build !== p.build) { p.build = build; p.mesh.geometry = this.geometry[build]; }
      const key = `${v.team}|${v.number}`;
      if (key !== p.key) { p.key = key; p.mat.dress(this.looks[v.team], v.number, v.team === 1); }
      p.root.position.set(v.x, 0, v.z);
      p.root.rotation.y = v.heading;
      p.root.scale.set(...BUILD_SCALE[build]);
    }
    for (const [id, p] of this.players) {
      if (p.seen === this.frame) continue;
      p.root.visible = false;
      this.players.delete(id);
      this.bench.set(id, p);
    }
    for (const [id, p] of this.bench) { // the longest on the bench goes first
      if (this.bench.size <= BENCH) break;
      this.drop(p); this.bench.delete(id);
    }
  }

  private drop(p: Player) { this.group.remove(p.root); p.mesh.skeleton.dispose(); p.mat.material.dispose(); }

  /** The nearest opponent matching `test` within `range` yards. */
  private opponent(p: Player, range: number, test: (o: Player) => boolean): [string, Player] | null {
    let best: [string, Player] | null = null, d = range;
    for (const [id, o] of this.players) {
      if (o.view.team === p.view.team || !test(o)) continue;
      const dist = Math.hypot(o.view.x - p.view.x, o.view.z - p.view.z);
      if (dist < d) { d = dist; best = [id, o]; }
    }
    return best;
  }

  /** What this player should be showing now. */
  private want(p: Player): Omit<Layer, 't' | 'w'> {
    const { anim, speed } = p.view;
    const one = (name: string) => ({ key: name, upper: name, lower: name, loop: this.info[name as Anim].loop });
    if (anim === 'walk' || anim === 'jog' || anim === 'sprint' || (anim === 'idle' && speed > 0.4)) {
      return { key: 'gait', upper: 'gait', lower: 'gait', loop: true };
    }
    if (anim === 'backpedal') return { key: 'back', upper: 'back', lower: 'back', loop: true };
    if (anim === 'catch' || anim === 'throw') {
      return speed > 1.5 ? { key: `${anim}+run`, upper: anim, lower: 'gait', loop: false } : one(anim);
    }
    if (anim === 'fall' || anim === 'hit') {
      // a man tackled from behind goes down on his face, with the tackler
      const t = this.opponent(p, 2.2, (o) => o.view.anim === 'tackle' || o.view.anim === 'dive');
      if (t) {
        const o = t[1].view, h = p.view.heading;
        const behind = (o.x - p.view.x) * Math.sin(h) + (o.z - p.view.z) * Math.cos(h) < 0;
        p.down = behind ? 'front' : 'back';
        return one(behind ? 'fallFwd' : 'fall');
      }
      if (anim === 'fall') {
        if (!p.down) p.down = 'back';
        return one(p.down === 'front' ? 'fallFwd' : 'fall');
      }
    }
    if (anim === 'getup') return one(p.down === 'front' ? 'getupFwd' : 'getup');
    if (anim === 'tackle' || anim === 'dive') p.down = 'front';
    else if (anim !== 'hit') p.down = '';
    return one(anim);
  }

  private action(p: Player, clip: string) {
    let a = p.actions.get(clip);
    if (!a) {
      p.actions.set(clip, (a = p.mixer.clipAction(this.clips.get(clip)!)));
      a.play();
      a.setEffectiveWeight(0);
    }
    return a;
  }

  /** Weights of the gait clips at a speed, and the distance one cycle covers: walking blends into jogging into sprinting. */
  private gait(speed: number, backwards: boolean, scale: number): { mix: [string, number][]; length: number } {
    const len = (n: string) => this.info[n as Anim].speed * this.info[n as Anim].duration * scale;
    const names = backwards ? BACK : GAIT;
    // speed bands where one gait hands over to the next
    const bands = backwards ? [[0, 1.2], [2.6, 4.2]] : [[0, 1], [2.2, 3.4], [6.5, 8.5]];
    let i = 0;
    while (i < bands.length - 1 && speed > bands[i + 1]![0]!) i++;
    const [from, to] = bands[i] as [number, number];
    const k = THREE.MathUtils.clamp((speed - from) / (to - from), 0, 1);
    const a = names[i]!, b = names[i + 1]!;
    // standing into walking: shorter steps at the walking cadence
    const length = a === 'idle' ? len(b) * Math.max(0.35, k) : THREE.MathUtils.lerp(len(a), len(b), k);
    return { mix: [[a, 1 - k], [b, k]], length };
  }

  private animate(p: Player, dt: number) {
    const want = this.want(p);
    let top = p.layers[p.layers.length - 1];
    if (!top || top.key !== want.key) {
      const old = p.layers.findIndex((l) => l.key === want.key);
      const layer: Layer = old >= 0 && want.loop ? p.layers.splice(old, 1)[0]! : { ...want, t: 0, w: top ? 0 : 1 };
      if (old >= 0 && !want.loop) p.layers.splice(old, 1);
      // loops start out of step so eleven men don't breathe as one
      if (!top && want.loop) layer.t = ((hash(p.key) % 997) / 997) * 2;
      p.layers.push(layer);
      top = layer;
    }
    top.w = Math.min(1, top.w + dt / FADE);
    for (const l of p.layers) if (l !== top) l.w = Math.max(0, l.w - dt / FADE);
    p.layers = p.layers.filter((l) => l === top || l.w > 0);

    const scale = BUILD_SCALE[p.build][2], speed = p.view.speed;
    const forward = this.gait(speed, false, scale), backward = this.gait(speed, true, scale);
    p.stride = (p.stride + (dt * speed) / forward.length) % 1;
    p.back = (p.back + (dt * speed) / backward.length) % 1;

    const weight = new Map<string, number>(), time = new Map<string, number>();
    const add = (clip: string, w: number, t: number) => { weight.set(clip, (weight.get(clip) ?? 0) + w); time.set(clip, t); };
    const total = p.layers.reduce((s, l) => s + l.w, 0) || 1;
    for (const l of p.layers) {
      l.t += dt;
      const w = l.w / total;
      for (const [part, source] of [['U', l.upper], ['L', l.lower]] as const) {
        if (source === 'gait' || source === 'back') {
          const g = source === 'gait' ? forward : backward, phase = source === 'gait' ? p.stride : p.back;
          for (const [name, k] of g.mix) add(`${name}|${part}`, w * k, name === 'idle' ? l.t % this.info.idle.duration : phase * this.info[name as Anim].duration);
        } else {
          const info = this.info[source as Anim];
          add(`${source}|${part}`, w, info.loop ? l.t % info.duration : Math.min(l.t, info.duration - 1e-4));
        }
      }
    }
    for (const [name, a] of p.actions) if (!weight.has(name)) a.setEffectiveWeight(0);
    for (const [name, w] of weight) {
      const a = this.action(p, name);
      a.setEffectiveWeight(w);
      a.time = time.get(name)!;
    }
    p.mixer.update(0);
  }

  /** Two-bone steer of one arm toward a point in the world, blended over the animation by `w`. */
  private reachArm(p: Player, side: 'l' | 'r', target: THREE.Vector3, w: number) {
    const upper = p.bones[`upperarm_${side}`]!, lower = p.bones[`lowerarm_${side}`]!, hand = p.bones[`hand_${side}`]!;
    const pos = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());
    const turn = (bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, k: number) => {
      const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
      q.slerp(new THREE.Quaternion(), 1 - k);
      const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(q);
      bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
      bone.updateMatrixWorld(true);
    };
    const s = pos(upper), e = pos(lower), h = pos(hand);
    const l1 = s.distanceTo(e), l2 = e.distanceTo(h);
    const to = target.clone().sub(s);
    const len = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.005);
    to.normalize();
    // elbows go out and down
    const out = side === 'l' ? 1 : -1, heading = p.view.heading;
    const pole = new THREE.Vector3(Math.cos(heading) * out, -0.9, -Math.sin(heading) * out);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    const cos = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len);
    const elbow = s.clone().addScaledVector(to, l1 * cos).addScaledVector(pole, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
    turn(upper, e.clone().sub(s), elbow.sub(s), w);
    const e2 = pos(lower), h2 = pos(hand);
    turn(lower, h2.sub(e2), s.clone().addScaledVector(to, len).sub(e2), w);
  }

  /** Hands that go where the football, or the man, actually is. */
  private hands(p: Player, id: string, dt: number, ball: BallView | null) {
    const anim = p.view.anim;
    let aim: THREE.Vector3 | null = null, spread = 0.09, want = 0;
    const heading = p.view.heading, right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
    if (anim === 'catch' && ball) {
      p.root.updateMatrixWorld(true);
      const chest = p.bones.spine_03!.getWorldPosition(new THREE.Vector3());
      const ahead = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
      if (ball.heldBy === id) {
        aim = chest.clone().addScaledVector(ahead, 0.3).add(new THREE.Vector3(0, -0.06, 0));
        want = 0.85;
      } else if (!ball.heldBy) {
        const at = new THREE.Vector3(ball.x, ball.y, ball.z), d = at.distanceTo(chest);
        if (d < 3) { aim = at; want = THREE.MathUtils.clamp((3 - d) / 1.6, 0, 1); }
      }
    } else if (anim === 'tackle' || anim === 'dive') {
      const known = p.wrap ? this.players.get(p.wrap) : undefined;
      const found = anim === 'tackle' ? (known && Math.hypot(known.view.x - p.view.x, known.view.z - p.view.z) < 2 ? known : this.opponent(p, 1.8, () => true)?.[1]) : undefined;
      if (found) {
        p.wrap = [...this.players].find(([, o]) => o === found)![0];
        found.root.updateMatrixWorld(true);
        aim = found.bones.pelvis!.getWorldPosition(new THREE.Vector3());
        aim.y = Math.max(0.16, aim.y - 0.14);
        spread = 0.27;
        want = 1;
      }
    }
    if (anim !== 'tackle') p.wrap = '';
    if (anim === 'stance' && ball?.rest === 'hold' && Math.hypot(ball.x - p.view.x, ball.z - p.view.z) < 1.1) { // the holder's finger on the point of the ball
      p.root.updateMatrixWorld(true);
      this.reachArm(p, 'r', new THREE.Vector3(ball.x, 0.36, ball.z), 1);
      return;
    }
    p.reach = aim ? p.reach + (want - p.reach) * Math.min(1, dt * 18) : 0;
    if (!aim || p.reach < 0.02) return;
    p.root.updateMatrixWorld(true);
    this.reachArm(p, 'l', aim.clone().addScaledVector(right, spread), p.reach);
    this.reachArm(p, 'r', aim.clone().addScaledVector(right, -spread), p.reach);
  }

  /** While a throw is winding up, the ball stays in the hand until the release frame. */
  holding(id: string): boolean {
    const p = this.players.get(id);
    const top = p?.layers[p.layers.length - 1];
    return !!top && top.upper === 'throw' && top.t < (this.info.throw.release ?? 0);
  }

  update(dt: number, ball: BallView | null) {
    this.time += dt;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let i = 0;
    this.ring.visible = false;
    // two passes: everyone is posed before anyone reaches for anyone
    for (const p of this.players.values()) this.animate(p, dt);
    for (const [id, p] of this.players) {
      this.hands(p, id, dt, ball);
      // the shadow sits under the hips and stretches when the player is down
      const hips = p.bones.pelvis!.position, headY = hips.y;
      const down = 1 - THREE.MathUtils.clamp((headY - 0.25) / 0.6, 0, 1);
      const c = Math.cos(p.view.heading), sn = Math.sin(p.view.heading);
      at.set(p.view.x + c * hips.x + sn * hips.z, 0.025, p.view.z - sn * hips.x + c * hips.z);
      q.setFromAxisAngle(up, p.view.heading);
      s.set(1.25, 1, 1.25 + down * 1.2);
      if (i < 24) this.shadows.setMatrixAt(i++, m.compose(at, q, s));
      if (id === this.controlled) {
        this.ring.visible = true;
        this.ring.position.set(p.view.x, 0.05, p.view.z);
        this.ring.rotation.y = p.view.heading;
        this.ring.scale.setScalar(1 + Math.sin(this.time * 5) * 0.05);
      }
    }
    this.shadows.count = i;
    this.shadows.instanceMatrix.needsUpdate = true;
  }

  setControlled(id: string | null) { this.controlled = id; }

  /** Look-dev only: world positions of the balls of both feet. */
  feet(id: string): number[][] {
    const p = this.players.get(id)!;
    p.root.updateMatrixWorld(true);
    return ['ball_l', 'ball_r'].map((n) => p.bones[n]!.getWorldPosition(new THREE.Vector3()).toArray());
  }

  /** Where a player stands, for things drawn over him. */
  spot(id: string): PlayerView | null { return this.players.get(id)?.view ?? null; }

  /** Where a held ball sits: in the throwing hand, between both hands, or tucked in the arm. */
  ballPose(id: string, pos: THREE.Vector3, rot: THREE.Quaternion): boolean {
    const p = this.players.get(id);
    if (!p) return false;
    p.root.updateMatrixWorld(true);
    const w = (n: string) => p.bones[n]!.getWorldPosition(new THREE.Vector3());
    const hand = w('hand_r'), elbow = w('lowerarm_r');
    const along = hand.clone().sub(elbow).normalize();
    const anim = p.view.anim;
    if (this.holding(id) || anim === 'throw') {
      pos.copy(hand).addScaledVector(along, 0.1);
      rot.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(p.view.heading), 0.25, Math.cos(p.view.heading)).normalize());
    } else if (anim === 'catch' || anim === 'punt') {
      pos.copy(hand).add(w('hand_l')).multiplyScalar(0.5);
      rot.setFromEuler(new THREE.Euler(0, p.view.heading + Math.PI / 2, 0));
    } else if (anim === 'stance' || anim === 'idle') {
      pos.copy(hand).addScaledVector(along, 0.1);
      pos.y -= 0.02;
      rot.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(p.view.heading), 0.25, Math.cos(p.view.heading)).normalize());
    } else {
      const chest = w('spine_03');
      pos.copy(elbow).lerp(hand, 0.55);
      pos.addScaledVector(chest.sub(pos).setLength(1), 0.09);
      rot.setFromUnitVectors(new THREE.Vector3(0, 0, 1), along);
    }
    return true;
  }

  dispose() {
    for (const p of [...this.players.values(), ...this.bench.values()]) { p.mat.material.dispose(); p.mesh.skeleton.dispose(); }
    Object.values(this.geometry).forEach((g) => g.dispose());
    this.atlas.texture.dispose();
    this.players.clear();
  }
}
