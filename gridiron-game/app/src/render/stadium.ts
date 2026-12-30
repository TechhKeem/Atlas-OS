/** An original two-tier night bowl: rounded stands, shader-free crowd texture, four light masts. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WIDTH } from './field';

const CX = WIDTH / 2, CZ = 60;
const HALF_X = CX + 10, HALF_Z = 70, CORNER = 18;

/** Points round a rounded rectangle pushed `out` yards from the inner wall, with the length travelled. */
function ring(out: number) {
  const pts: { x: number; z: number; s: number }[] = [];
  const r = CORNER + out, ix = HALF_X - CORNER, iz = HALF_Z - CORNER;
  let s = 0;
  const push = (x: number, z: number) => {
    const last = pts[pts.length - 1];
    if (last) s += Math.hypot(x - last.x, z - last.z);
    pts.push({ x, z, s });
  };
  const corners: [number, number, number][] = [[ix, iz, 0], [-ix, iz, 1], [-ix, -iz, 2], [ix, -iz, 3]];
  for (const [x, z, q] of corners) for (let i = 0; i <= 8; i++) {
    const a = (q + i / 8) * Math.PI / 2;
    push(CX + x + Math.cos(a) * r, CZ + z + Math.sin(a) * r);
  }
  push(pts[0]!.x, pts[0]!.z);
  return pts;
}

/** A band of the bowl from (out0, y0) to (out1, y1). The texture repeats every `tile` yards. */
function band(out0: number, y0: number, out1: number, y1: number, tile: number, rows: number) {
  const a = ring(out0), b = ring(out1);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  a.forEach((p, i) => {
    const q = b[i]!;
    pos.push(p.x, y0, p.z, q.x, y1, q.z);
    uv.push(p.s / tile, 0, p.s / tile, rows);
    if (i) { const n = i * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** A repeatable tile of seated spectators: 4 rows of 12, many in the home colours. */
function crowdTile(primary: string, secondary: string) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const others = ['#6d7687', '#b9bcc4', '#2b2f3a', '#8c6a4a', '#4a5a78', '#d8cfc0', '#3d3f46'];
  const skin = ['#d9a983', '#b07c56', '#7d5034', '#eac3a0'];
  return tex(384, 128, (g) => {
    g.fillStyle = '#161a24'; g.fillRect(0, 0, 384, 128);
    for (let row = 0; row < 4; row++) {
      g.fillStyle = '#2a3040'; g.fillRect(0, row * 32 + 27, 384, 3);
      for (let i = 0; i < 12; i++) {
        if (rnd() < 0.07) continue;
        const x = i * 32 + 16 + (rnd() - 0.5) * 8, y = row * 32 + 12 + (rnd() - 0.5) * 5, pick = rnd();
        g.fillStyle = pick < 0.42 ? primary : pick < 0.55 ? secondary : others[Math.floor(rnd() * others.length)]!;
        g.beginPath(); g.roundRect(x - 10, y + 3, 20, 18, 7); g.fill();
        if (rnd() < 0.12) g.fillRect(x - 14, y - 9, 5, 18), g.fillRect(x + 9, y - 9, 5, 18);
        g.fillStyle = skin[Math.floor(rnd() * skin.length)]!;
        g.beginPath(); g.arc(x, y - 2, 6, 0, Math.PI * 2); g.fill();
      }
    }
  });
}

export class Stadium {
  readonly group = new THREE.Group();
  private crowd = new THREE.MeshBasicMaterial({ color: '#737d96', side: THREE.DoubleSide });
  private wall = new THREE.MeshBasicMaterial({ color: '#27304a', side: THREE.DoubleSide });
  private accent = new THREE.MeshBasicMaterial({ color: '#3a62b8', side: THREE.DoubleSide });

  constructor() {
    const concrete = new THREE.MeshLambertMaterial({ color: '#3a3f4c', side: THREE.DoubleSide });
    const lit = new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide });
    const merge = (parts: THREE.BufferGeometry[], m: THREE.Material) => {
      const g = mergeGeometries(parts)!;
      g.computeVertexNormals();
      this.group.add(new THREE.Mesh(g, m));
    };
    // lower tier, upper tier; a crowd tile is 16 yards of 4 rows
    merge([band(0.6, 2.2, 17, 11, 14, 4), band(19, 16.5, 34, 29, 14, 4)], this.crowd);
    merge([band(0, 0, 0, 1.75, 8, 1)], this.wall);
    merge([band(0, 1.75, 0.6, 2.2, 8, 1), band(17, 12.6, 17, 13.2, 8, 1), band(34, 29, 34, 30.2, 8, 1)], this.accent);
    merge([band(17, 11, 17, 12.6, 8, 1), band(19, 15.2, 19, 16.5, 8, 1), band(34, 30.2, 36, 33, 8, 1), band(19, 13.2, 19, 15.2, 8, 1)], concrete);
    merge([band(17, 13.2, 19, 13.2, 8, 1), band(19.02, 14.1, 19.02, 14.5, 8, 1), band(34.02, 31, 34.02, 31.4, 8, 1)], lit);
    // ground outside the turf, so there is never a hole
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 500).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0c0f16' }));
    floor.position.set(CX, -0.05, CZ);
    this.group.add(floor);

    // Masts in the four corners with banks of lamps facing the middle.
    const masts: THREE.BufferGeometry[] = [], lamps: THREE.BufferGeometry[] = [], glow: number[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = CX + sx * (HALF_X + 25), z = CZ + sz * (HALF_Z + 25);
      masts.push(new THREE.CylinderGeometry(0.6, 1.1, 46, 6).translate(x, 23, z));
      const yaw = Math.atan2(CX - x, CZ - z);
      masts.push(new THREE.BoxGeometry(13, 7, 0.6).rotateY(yaw).translate(x, 48, z));
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const g = new THREE.CircleGeometry(0.85, 8).translate((i - 2) * 2.4, (j - 1) * 2.1, 0.4);
        lamps.push(g.rotateY(yaw).translate(x, 48, z));
      }
      glow.push(x, 48, z);
    }
    merge(masts, new THREE.MeshBasicMaterial({ color: '#1b1f2a' }));
    merge(lamps, new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false }));
    const halo = tex(128, 128, (g) => {
      const grad = g.createRadialGradient(64, 64, 4, 64, 64, 63);
      grad.addColorStop(0, 'rgba(255,244,214,0.9)'); grad.addColorStop(0.3, 'rgba(200,215,255,0.25)'); grad.addColorStop(1, 'rgba(160,190,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    }, false);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3));
    this.group.add(new THREE.Points(gg, new THREE.PointsMaterial({ map: halo, size: 34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));

    // Video boards at both ends, showing our own name.
    const board = tex(1024, 384, (g) => {
      g.fillStyle = '#0b1020'; g.fillRect(0, 0, 1024, 384);
      g.strokeStyle = '#ffd9a0'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 356);
      g.fillStyle = '#eef2ff'; g.font = '800 190px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GRIDLINE', 512, 204);
    }, false);
    const screens = [
      new THREE.PlaneGeometry(30, 11).translate(0, 0, 0).rotateY(Math.PI).translate(CX, 23, CZ + HALF_Z + 17),
      new THREE.PlaneGeometry(30, 11).translate(CX, 23, CZ - HALF_Z - 17),
    ];
    this.group.add(new THREE.Mesh(mergeGeometries(screens)!, new THREE.MeshBasicMaterial({ map: board })));
  }

  setHome(primary: string, secondary: string) {
    this.crowd.map?.dispose();
    this.crowd.map = crowdTile(primary, secondary);
    this.crowd.needsUpdate = true;
    this.accent.color.set(primary);
    this.wall.color.set(primary).multiplyScalar(0.35);
  }
}
