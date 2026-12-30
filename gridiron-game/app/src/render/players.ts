/** The 22 players: skinned models, animation state, shadows and the control ring. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BUILD_SCALE, makeGeometry, type Build } from './gear';
import { NumberAtlas, hash, playerMaterial, type PlayerMaterial } from './uniform';
import type { Anim, PlayerView, TeamLook } from './types';

interface ClipInfo { loop: boolean; speed: number; duration: number }
const FADE = 0.15;
const PACED: Anim[] = ['walk', 'jog', 'sprint', 'backpedal'];

interface Player {
  root: THREE.Group; mesh: THREE.SkinnedMesh; mixer: THREE.AnimationMixer; bones: Record<string, THREE.Bone>;
  mat: PlayerMaterial; actions: Map<string, THREE.AnimationAction>; current?: THREE.AnimationAction;
  anim: Anim | ''; build: Build; key: string; seen: number; view: PlayerView;
}

export class Players {
  readonly group = new THREE.Group();
  private players = new Map<string, Player>();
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
    for (const c of gltf.animations) this.clips.set(c.name, c);
    for (const name of ['catch', 'throw'] as const) this.clips.set(`${name}Run`, this.overLegs(name, 'jog'));
  }

  /** Upper body of one clip over the running legs of another. */
  private overLegs(upper: string, lower: string) {
    const up = this.clips.get(upper)!, low = this.clips.get(lower)!;
    const isLeg = (n: string) => /^(thigh|calf|foot|ball)_|^pelvis\.position/.test(n);
    const tracks = up.tracks.filter((t) => !isLeg(t.name));
    for (const t of low.tracks.filter((t) => isLeg(t.name))) {
      const size = t.getValueSize(), interp = (t as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant();
      const n = Math.round(up.duration * 30) + 1, times = new Float32Array(n), values = new Float32Array(n * size);
      for (let i = 0; i < n; i++) {
        times[i] = (i / (n - 1)) * up.duration;
        values.set(interp.evaluate(times[i]! % low.duration) as unknown as number[], i * size);
      }
      const Track = t.constructor as new (name: string, times: Float32Array, values: Float32Array) => THREE.KeyframeTrack;
      tracks.push(new Track(t.name, times, values));
    }
    return new THREE.AnimationClip(`${upper}Run`, up.duration, tracks);
  }

  setTeams(home: TeamLook, away: TeamLook) {
    this.looks = [home, away];
    for (const p of this.players.values()) p.key = '';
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
    return { root, mesh, bones, mat, mixer: new THREE.AnimationMixer(root), actions: new Map(), anim: '', build, key: '', seen: 0, view: v };
  }

  set(views: PlayerView[]) {
    this.frame++;
    for (const v of views) {
      let p = this.players.get(v.id);
      if (!p) this.players.set(v.id, (p = this.create(v)));
      p.seen = this.frame;
      p.view = v;
      const build = v.build ?? 'medium';
      if (build !== p.build) { p.build = build; p.mesh.geometry = this.geometry[build]; }
      const key = `${v.team}|${v.number}`;
      if (key !== p.key) { p.key = key; p.mat.dress(this.looks[v.team], v.number, v.team === 1); }
      p.root.position.set(v.x, 0, v.z);
      p.root.rotation.y = v.heading;
      p.root.scale.set(...BUILD_SCALE[build]);
      if (v.anim !== p.anim) this.play(p, v);
      if (p.current && PACED.includes(v.anim)) {
        const natural = this.info[v.anim].speed * BUILD_SCALE[build][2];
        p.current.timeScale = THREE.MathUtils.clamp(v.speed / natural, 0.4, v.anim === 'walk' ? 2.4 : v.anim === 'backpedal' ? 2 : 1.6);
      }
    }
    for (const [id, p] of this.players) {
      if (p.seen === this.frame) continue;
      this.group.remove(p.root);
      p.mesh.skeleton.dispose();
      p.mat.material.dispose();
      this.players.delete(id);
    }
  }

  private play(p: Player, v: PlayerView) {
    const first = p.anim === '';
    p.anim = v.anim;
    const moving = (v.anim === 'catch' || v.anim === 'throw') && v.speed > 2.5;
    const name = moving ? `${v.anim}Run` : v.anim;
    let action = p.actions.get(name);
    if (!action) p.actions.set(name, (action = p.mixer.clipAction(this.clips.get(name)!)));
    const info = this.info[v.anim];
    action.reset();
    action.setLoop(info.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = true;
    action.timeScale = 1;
    // loops start out of step so eleven men don't breathe as one
    if (info.loop) action.time = ((hash(v.id) % 997) / 997) * info.duration;
    action.play();
    if (p.current && p.current !== action && !first) action.crossFadeFrom(p.current, FADE, false);
    p.current = action;
  }

  update(dt: number) {
    this.time += dt;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let i = 0;
    this.ring.visible = false;
    for (const [id, p] of this.players) {
      p.mixer.update(dt);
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

  /** Where a held ball sits: in the throwing hand, between both hands, or tucked in the arm. */
  ballPose(id: string, pos: THREE.Vector3, rot: THREE.Quaternion): boolean {
    const p = this.players.get(id);
    if (!p) return false;
    p.root.updateMatrixWorld(true);
    const w = (n: string) => p.bones[n]!.getWorldPosition(new THREE.Vector3());
    const hand = w('hand_r'), elbow = w('lowerarm_r');
    const along = hand.clone().sub(elbow).normalize();
    if (p.anim === 'catch') {
      pos.copy(hand).add(w('hand_l')).multiplyScalar(0.5);
      rot.setFromEuler(new THREE.Euler(0, p.view.heading + Math.PI / 2, 0));
    } else if (p.anim === 'throw' || p.anim === 'stance' || p.anim === 'idle' || p.anim === 'kick') {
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
    for (const p of this.players.values()) { p.mat.material.dispose(); p.mesh.skeleton.dispose(); }
    Object.values(this.geometry).forEach((g) => g.dispose());
    this.atlas.texture.dispose();
    this.players.clear();
  }
}
