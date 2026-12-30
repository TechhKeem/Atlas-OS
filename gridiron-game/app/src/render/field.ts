/** The playing field, in yards: x 0..53.333, z 0..120. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const WIDTH = 160 / 3;
const MID = WIDTH / 2;
/** Pro hash marks are 18 ft 6 in apart. */
const HASH = 18.5 / 3 / 2;
const POST_HALF = 18.5 / 3 / 2;

const rect = (x0: number, z0: number, x1: number, z1: number, y: number) =>
  new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export class Field {
  private goals: { mesh: THREE.Mesh; end: number; out: number }[] = [];
  /** A goalpost between the camera and the play would hide the quarterback near his own goal line. */
  clearView(camera: THREE.Camera) { for (const g of this.goals) g.mesh.visible = (camera.position.z - g.end) * g.out < -1; }
  readonly group = new THREE.Group();
  private endzone = new THREE.MeshLambertMaterial();
  private names: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>[] = [];

  constructor(grass: THREE.Texture, anisotropy: number) {
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.colorSpace = THREE.SRGBColorSpace;
    grass.anisotropy = anisotropy;
    // Turf: one mesh, mowed in 5-yard bands, with a darker apron round it.
    const bands: THREE.BufferGeometry[] = [];
    const band = (x0: number, z0: number, x1: number, z1: number, tint: string) => {
      const g = rect(x0, z0, x1, z1, 0);
      const pos = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
      const c = new THREE.Color(tint), col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { uv.setXY(i, pos.getX(i) / 4, pos.getZ(i) / 4); c.toArray(col, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      bands.push(g);
    };
    for (let z = 10, i = 0; z < 110; z += 5, i++) band(0, z, WIDTH, z + 5, i % 2 ? '#a9e8cb' : '#98dbbd');
    band(0, 0, WIDTH, 10, '#98dbbd'); band(0, 110, WIDTH, 120, '#98dbbd');
    band(-9, -8, 0, 128, '#649a84'); band(WIDTH, -8, WIDTH + 9, 128, '#649a84');
    band(0, -8, WIDTH, 0, '#649a84'); band(0, 120, WIDTH, 128, '#649a84');
    this.group.add(new THREE.Mesh(mergeGeometries(bands)!, new THREE.MeshLambertMaterial({ map: grass, vertexColors: true })));

    // End zones: team colour over the grain of the turf.
    const img = grass.image as HTMLImageElement;
    const gray = canvas(256, 256, (g) => {
      g.filter = 'grayscale(1) brightness(2.1) contrast(0.7)';
      g.drawImage(img, 0, 0, 256, 256);
    });
    gray.wrapS = gray.wrapT = THREE.RepeatWrapping;
    gray.repeat.set(WIDTH / 4, 10 / 4);
    this.endzone.map = gray;
    this.group.add(new THREE.Mesh(mergeGeometries([rect(0, 0, WIDTH, 10, 0.006), rect(0, 110, WIDTH, 120, 0.006)])!, this.endzone));
    for (const [z, turn] of [[5, 0], [115, Math.PI]] as const) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 7.2),
        new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }));
      m.rotation.set(-Math.PI / 2, 0, turn);
      m.position.set(MID, 0.014, z);
      this.names.push(m);
      this.group.add(m);
    }

    // Lines.
    const lines: THREE.BufferGeometry[] = [];
    const line = (x0: number, z0: number, x1: number, z1: number) => lines.push(rect(x0, z0, x1, z1, 0.02));
    const T = 0.11;
    for (let z = 15; z < 110; z += 5) line(0, z - T / 2, WIDTH, z + T / 2);
    for (const z of [10, 110]) line(0, z - T, WIDTH, z + T);
    for (let z = 11; z < 110; z++) {
      if (z % 5 === 0) continue;
      for (const x of [MID - HASH, MID + HASH]) line(x - 0.33, z - T / 2, x + 0.33, z + T / 2);
      line(0.25, z - T / 2, 0.9, z + T / 2); line(WIDTH - 0.9, z - T / 2, WIDTH - 0.25, z + T / 2);
    }
    line(-0.35, -0.35, 0, 120.35); line(WIDTH, -0.35, WIDTH + 0.35, 120.35);
    line(0, -0.35, WIDTH, 0); line(0, 120, WIDTH, 120.35);
    line(MID - 0.33, 13 - T / 2, MID + 0.33, 13 + T / 2); line(MID - 0.33, 107 - T / 2, MID + 0.33, 107 + T / 2);
    const paint = new THREE.MeshLambertMaterial({ color: '#e9eee6' });
    this.group.add(new THREE.Mesh(mergeGeometries(lines)!, paint));

    // Yard numbers, read from the near sideline, with arrows toward the closer goal.
    const atlas = canvas(1280, 256, (g) => {
      g.fillStyle = '#e9eee6';
      g.font = '800 225px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      [10, 20, 30, 40, 50].forEach((n, i) => {
        const s = String(n);
        g.fillText(s[0]!, i * 256 + 68, 138); g.fillText(s[1]!, i * 256 + 188, 138);
      });
    });
    const nums: THREE.BufferGeometry[] = [], arrows: number[] = [];
    for (let yard = 10; yard <= 90; yard += 10) {
      const z = 10 + yard, n = yard > 50 ? 100 - yard : yard, cell = n / 10 - 1;
      for (const [x, turn] of [[9, -Math.PI / 2], [WIDTH - 9, Math.PI / 2]] as const) {
        const g = new THREE.PlaneGeometry(3.6, 2.7);
        const uv = g.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setX(i, (cell + uv.getX(i)) / 5);
        nums.push(g.rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.022, z));
        if (yard !== 50) {
          const d = yard < 50 ? -1 : 1, tip = z + d * 2.05, base = z + d * 1.65;
          arrows.push(x, 0.022, tip, x - 0.22 * d, 0.022, base, x + 0.22 * d, 0.022, base);
        }
      }
    }
    this.group.add(new THREE.Mesh(mergeGeometries(nums)!, new THREE.MeshBasicMaterial({ map: atlas, color: '#cfd6cc', transparent: true, depthWrite: false })));
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.Float32BufferAttribute(arrows, 3));
    ag.computeVertexNormals();
    this.group.add(new THREE.Mesh(ag, paint));

    // Goalposts on the end lines, and pylons.
    let posts: THREE.BufferGeometry[] = [];
    const gold = new THREE.MeshPhongMaterial({ color: '#ffcf1f', emissive: '#4a3800', shininess: 60 });
    const pole = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 10);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      posts.push(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    };
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const BAR = 10 / 3;
    for (const [end, out] of [[0, -1], [120, 1]] as const) {
      pole(V(MID, 0, end + out * 1.6), V(MID, BAR - 0.5, end + out * 1.6), 0.13);
      pole(V(MID, BAR - 0.5, end + out * 1.6), V(MID, BAR, end), 0.11);
      pole(V(MID - POST_HALF, BAR, end), V(MID + POST_HALF, BAR, end), 0.09);
      for (const s of [-1, 1]) pole(V(MID + s * POST_HALF, BAR, end), V(MID + s * POST_HALF, BAR + 11.7, end), 0.065);
      const mesh = new THREE.Mesh(mergeGeometries(posts)!, gold); posts = [];
      this.goals.push({ mesh, end, out }); this.group.add(mesh);
    }
    const pylons: THREE.BufferGeometry[] = [];
    for (const z of [0, 10, 110, 120]) for (const x of [-0.18, WIDTH + 0.18]) pylons.push(new THREE.BoxGeometry(0.13, 0.5, 0.13).translate(x, 0.25, z));
    this.group.add(new THREE.Mesh(mergeGeometries(pylons)!, new THREE.MeshLambertMaterial({ color: '#ff6a13', emissive: '#5a2000' })));
  }

  setHome(primary: string, secondary: string, name: string) {
    this.endzone.color.set(primary);
    const city = name.replace(/\s*Football Team\s*$/i, '').toUpperCase();
    for (const m of this.names) {
      m.material.map?.dispose();
      m.material.map = canvas(2048, 320, (g) => {
        g.font = '800 250px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const sx = Math.min(1.4, 1900 / g.measureText(city).width);
        g.translate(1024, 172); g.scale(sx, 1);
        g.strokeStyle = secondary; g.lineWidth = 22; g.strokeText(city, 0, 0);
        g.fillStyle = '#f4f4f4'; g.fillText(city, 0, 0);
      });
      m.material.needsUpdate = true;
    }
  }
}
