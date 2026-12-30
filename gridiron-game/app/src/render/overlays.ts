/** Play information drawn into the scene: the two lines on the turf and the button badges over receivers. */
import * as THREE from 'three';
import { WIDTH } from './field';
import type { Players } from './players';

const LOS = '#bfe0ff', FIRST = '#ff6a2b';
type Target = { id: string; label: string; open: number };

/** A round badge with a button symbol. 0 covered, 1 in play, 2 wide open. */
function badge(label: string, level: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const bright = level === 2;
  g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2);
  g.fillStyle = bright ? '#f6f9ff' : 'rgba(18,24,38,0.9)'; g.fill();
  g.lineWidth = 10; g.strokeStyle = level === 0 ? '#7d8698' : bright ? FIRST : LOS; g.stroke();
  const ink = bright ? '#141a28' : level === 0 ? '#aab2c2' : '#ffffff';
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  // the four symbols are drawn as strokes so every device shows the same shapes
  if (label === '✕') { g.moveTo(42, 42); g.lineTo(86, 86); g.moveTo(86, 42); g.lineTo(42, 86); g.stroke(); }
  else if (label === '○') { g.arc(64, 64, 26, 0, Math.PI * 2); g.stroke(); }
  else if (label === '□') { g.strokeRect(41, 41, 46, 46); }
  else if (label === '△') { g.moveTo(64, 34); g.lineTo(92, 82); g.lineTo(36, 82); g.closePath(); g.stroke(); }
  else {
    g.font = '800 56px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, 64, 68, 90);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Overlays {
  readonly group = new THREE.Group();
  private lines: [THREE.Mesh, THREE.Mesh];
  private sprites: THREE.Sprite[] = [];
  private textures = new Map<string, THREE.CanvasTexture>();
  private targets: Target[] = [];

  constructor() {
    const line = (color: string) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, 0.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
      m.position.set(WIDTH / 2, 0.035, 0);
      m.visible = false;
      this.group.add(m);
      return m;
    };
    this.lines = [line(LOS), line(FIRST)];
  }

  /** Draws every badge before the first snap, so none has to be made while a play is live. */
  ready(gl: THREE.WebGLRenderer) {
    for (const label of ['✕', '○', '□', '△', 'R1']) for (const level of [0, 1, 2]) {
      const key = `${label}${level}`; if (!this.textures.has(key)) this.textures.set(key, badge(label, level));
      gl.initTexture(this.textures.get(key)!);
    }
  }

  setLines(losZ: number | null, firstDownZ: number | null) {
    [losZ, firstDownZ].forEach((z, i) => {
      const m = this.lines[i]!;
      m.visible = z !== null;
      if (z !== null) m.position.z = z;
    });
  }

  setTargets(t: Target[]) { this.targets = t; }

  update(players: Players, camera: THREE.PerspectiveCamera) {
    camera.updateMatrixWorld();
    this.targets.forEach((t, i) => {
      let s = this.sprites[i];
      if (!s) {
        // same size on screen however far the receiver is, and never hidden behind a lineman
        s = new THREE.Sprite(new THREE.SpriteMaterial({ sizeAttenuation: false, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
        s.renderOrder = 5;
        s.center.set(0.5, 0);
        this.sprites[i] = s;
        this.group.add(s);
      }
      const at = players.spot(t.id);
      s.visible = !!at;
      if (!at) return;
      const level = t.open >= 0.66 ? 2 : t.open >= 0.33 ? 1 : 0, key = `${t.label}${level}`;
      let tex = this.textures.get(key);
      if (!tex) this.textures.set(key, (tex = badge(t.label, level)));
      if (s.material.map !== tex) { s.material.map = tex; s.material.needsUpdate = true; }
      s.material.opacity = 0.65 + 0.35 * THREE.MathUtils.clamp(t.open, 0, 1);
      s.position.set(at.x, 2.55, at.z);
      // a receiver outside the picture keeps his badge at the edge, on his side
      const n = s.position.clone().project(camera);
      if (n.z < 1 && (Math.abs(n.x) > 0.92 || n.y > 0.8 || n.y < -0.9)) {
        n.x = THREE.MathUtils.clamp(n.x, -0.92, 0.92);
        n.y = THREE.MathUtils.clamp(n.y, -0.9, 0.8);
        s.position.copy(n.unproject(camera));
      }
      s.scale.setScalar(level === 2 ? 0.047 : 0.04);
    });
    for (let i = this.targets.length; i < this.sprites.length; i++) this.sprites[i]!.visible = false;
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
    this.sprites.forEach((s) => s.material.dispose());
  }
}
