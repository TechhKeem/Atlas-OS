/** Look-dev page (not part of the game). ?anim=sprint ?cam=behind|broadcast|high ?close=1 ?solo=1 ?t=0.4 (freeze)
 *  ?ball=held|air ?yaw=1.57 (turn the close-up player) */
import { createRenderer } from './index';
import type { Anim, PlayerView } from './types';

const q = new URLSearchParams(location.search);
const anim = q.get('anim') as Anim | null;
const cam = (q.get('cam') ?? 'behind') as 'behind' | 'broadcast' | 'high';
const close = q.has('close'), solo = q.has('solo');
const freeze = q.has('t') ? Number(q.get('t')) : null;
const LOS = 45, MID = 160 / 6;

const players: PlayerView[] = [];
const add = (team: 0 | 1, number: number, dx: number, dz: number, stance: Anim, build: PlayerView['build']) =>
  players.push({ id: `p${team}-${number}`, team, number: String(number), x: MID + dx, z: LOS + dz,
    heading: team === 0 ? 0 : Math.PI, speed: 0, anim: stance, build });
// offence (home) faces +z, defence faces back
[[-3.2, 74], [-1.6, 66], [0, 61], [1.6, 68], [3.2, 79]].forEach(([x, n]) => add(0, n!, x!, -0.9, 'stance', 'heavy'));
add(0, 87, 4.8, -0.9, 'stance', 'medium'); add(0, 11, 18, -0.9, 'idle', 'light'); add(0, 81, -18, -0.9, 'idle', 'light');
add(0, 18, -11, -2, 'idle', 'light'); add(0, 1, 0, -5, 'idle', 'medium'); add(0, 26, 1.5, -5.4, 'idle', 'medium');
[[-3.6, 90], [-1.2, 97], [1.2, 98], [3.8, 94]].forEach(([x, n]) => add(1, n!, x!, 0.9, 'stance', 'heavy'));
[[-4.5, 52], [0.3, 54], [4.8, 58]].forEach(([x, n]) => add(1, n!, x!, 4.6, 'idle', 'medium'));
add(1, 24, 17.5, 5, 'idle', 'light'); add(1, 21, -17.5, 6, 'idle', 'light'); add(1, 33, -7, 11, 'idle', 'light'); add(1, 29, 7, 12, 'idle', 'light');

const NATURAL: Partial<Record<Anim, number>> = { walk: 1.4, jog: 6, sprint: 9.5, backpedal: 5 };
let list = players;
if (anim) list = players.map((p) => ({ ...p, anim, speed: Number(q.get('speed') ?? NATURAL[anim] ?? 0) }));
const hero = list.find((p) => p.id === 'p0-1')!;
if (close || solo) {
  hero.heading = Number(q.get('yaw') ?? 0);
  if (solo) list = [hero];
  else list = list.filter((p) => p === hero || Math.hypot(p.x - hero.x, p.z - hero.z) > 5);
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const r = await createRenderer(canvas);
r.setTeams(
  { name: q.get('home') ?? 'Philadelphia Football Team', primary: '#0b5350', secondary: '#c3c9cc', numberColor: '#ffffff' },
  { name: 'Dallas Football Team', primary: '#16305e', secondary: '#b9c0c8', numberColor: '#ffffff' });
r.setControlled('p0-1');
const ball = q.get('ball') ?? 'held';
let t = 0;
const step = (dt: number) => {
  t += dt;
  r.setPlayers(list);
  r.setBall(ball === 'air' ? { x: MID + Math.sin(t) * 3, y: 2.6, z: LOS + 2 + t * 4 } : { x: hero.x, y: 1, z: hero.z, heldBy: hero.id });
  r.setCamera(cam, { x: MID, z: close || solo ? hero.z : LOS });
  r.render(dt);
};

if (close || solo) {
  // one player from close up (dist / height in yards)
  const d = Number(q.get('dist') ?? 5), h = Number(q.get('h') ?? 1.5);
  (r as unknown as { debugView(v: unknown): void }).debugView({ eye: [hero.x, h, hero.z + d], look: [hero.x, 0.95, hero.z], fov: 34 });
}
addEventListener('resize', () => r.resize());
const hud = document.querySelector<HTMLDivElement>('#hud')!;
(window as unknown as Record<string, unknown>).stats = () => r.stats();

if (freeze !== null) {
  hud.remove();
  step(0);
  for (let s = 0; s < freeze - 1e-6; s += 1 / 60) step(Math.min(1 / 60, freeze - s));
  step(0);
  (window as unknown as Record<string, unknown>).ready = true;
} else {
  let last = performance.now();
  const loop = (now: number) => {
    step(Math.min(0.1, (now - last) / 1000));
    last = now;
    const s = r.stats();
    hud.textContent = `${s.fps.toFixed(0)} fps  low ${s.low1pct.toFixed(0)}  calls ${s.drawCalls}  tris ${s.triangles}  x${s.pixelRatio}`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  (window as unknown as Record<string, unknown>).ready = true;
}
