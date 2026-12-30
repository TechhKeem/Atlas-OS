/** createRenderer: draws what the game tells it (see types.ts). */
import * as THREE from 'three';
import { Ball } from './ball';
import { CameraRig } from './camera';
import { Field } from './field';
import { Overlays } from './overlays';
import { Players } from './players';
import { Quality } from './quality';
import { Stadium } from './stadium';
import type { Anim, BallView, PlayerView, Renderer, TeamLook } from './types';

export type { Renderer } from './types';

const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;

function sky() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#04060f'); grad.addColorStop(0.55, '#101a36'); grad.addColorStop(0.8, '#33405f'); grad.addColorStop(1, '#57546a');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function createRenderer(canvas: HTMLCanvasElement): Promise<Renderer> {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default', stencil: false });
  const scene = new THREE.Scene();
  scene.background = sky();
  scene.fog = new THREE.Fog('#2a3350', 170, 420);
  // Night: warm key from one side of the masts, cool fill from the other, blue sky bounce.
  scene.add(new THREE.HemisphereLight('#b4c8ff', '#4a402c', 1.6));
  const key = new THREE.DirectionalLight('#ffe2b8', 2.4);
  key.position.set(-0.6, 0.9, -0.45);
  const fill = new THREE.DirectionalLight('#8fb2ff', 1.1);
  fill.position.set(0.8, 0.55, 0.5);
  // a cool light from downfield edges every player, so pale and dark jerseys both lift off the turf
  const rim = new THREE.DirectionalLight('#9cc4ff', 1.3);
  rim.position.set(0.35, 0.45, 1);
  scene.add(key, fill, rim);

  const players = new Players();
  const [grass] = await Promise.all([
    new THREE.TextureLoader().loadAsync(asset('grass.jpg')),
    import('./model/player.glb?inline').then((m) => players.load(m.default)),
    // the end zone and yard numbers are drawn once, so let a web font arrive first if the page has one
    document.fonts.ready,
  ]);
  const field = new Field(grass, gl.capabilities.getMaxAnisotropy());
  const stadium = new Stadium();
  const ball = new Ball();
  const rig = new CameraRig();
  const overlays = new Overlays();
  let ballView: BallView | null = null;
  let pace = 0;
  scene.add(field.group, stadium.group, players.group, ball.mesh, ball.shadow, ball.tee, ball.trail, overlays.group);

  const setHome = (home: TeamLook) => {
    field.setHome(home.primary, home.secondary, home.name);
    stadium.setHome(home.primary, home.secondary);
  };
  setHome({ name: 'Home', primary: '#1d3f8f', secondary: '#e8e8ec', numberColor: '#fff' });

  const quality = new Quality(window.devicePixelRatio || 1);
  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    gl.setPixelRatio(quality.ratio);
    gl.setSize(w, h, false);
    rig.camera.aspect = w / h;
    rig.camera.updateProjectionMatrix();
  };
  resize();

  const draw = (dt: number) => {
    players.update(dt, ballView);
    ball.update(dt, players);
    rig.update(dt, ballView, pace);
    field.clearView(rig.camera);
    ball.face(rig.camera);
    overlays.update(players, rig.camera);
    gl.render(scene, rig.camera);
  };

  const api: Renderer & { debugView(v: CameraRig['fixed']): void; debugFeet(id: string): number[][] } = {
    debugView(v) { rig.fixed = v; },
    debugFeet: (id) => players.feet(id),
    setTeams(home, away) { players.setTeams(home, away); setHome(home); },
    setPlayers(list) { players.set(list); pace = list.reduce((m, p) => Math.max(m, p.speed), 0); },
    setBall(b) { ballView = b; ball.set(b); },
    setLines: (los, first) => overlays.setLines(los, first),
    setTargets: (t) => overlays.setTargets(t),
    setControlled: (id) => players.setControlled(id),
    setCamera: (mode, focus, reverse = false, live = false, kick = false) => rig.set(mode, focus, reverse, live, kick),
    warm() {
      overlays.ready(gl);
      const anims: Anim[] = ['stance', 'idle', 'jog', 'sprint', 'throw', 'catch', 'block', 'tackle', 'fall', 'backpedal', 'hit', 'kick', 'punt', 'dive'];
      const men = Array.from({ length: 22 }, (_, i): PlayerView => ({ id: `warm${i}`, team: i < 11 ? 0 : 1, number: String(10 + i), x: 16 + (i % 11) * 2, z: 58 + (i < 11 ? 0 : 3), heading: 0,
        speed: 3, anim: anims[i % anims.length]!, build: (['light', 'medium', 'heavy'] as const)[i % 3]! }));
      api.setPlayers(men); api.setControlled('warm0'); api.setLines(58, 68); api.setTargets(men.slice(0, 5).map((m, i) => ({ id: m.id, label: ['✕', '○', '□', '△', 'R1'][i]!, open: 1 })));
      for (let i = 0; i < 6; i++) { api.setBall(i ? { x: 26, y: 3 + i * 0.4, z: 60 + i } : { x: 26, y: 0.2, z: 60, rest: 'tee' }); api.setCamera('behind', { x: 26, z: 60 }); draw(1 / 60); }
      api.setPlayers([]); api.setControlled(null); api.setLines(null, null); api.setTargets([]); api.setBall(null);
    },
    render(dt) {
      if (quality.tick(dt)) resize();
      draw(dt);
    },
    resize,
    stats: () => ({ fps: quality.fps(), low1pct: quality.low1pct(), drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles, pixelRatio: quality.ratio }),
    dispose() {
      players.dispose();
      overlays.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const mat of [m.material].flat()) if (mat) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
      });
      (scene.background as THREE.Texture).dispose();
      gl.dispose();
    },
  };
  return api;
}
