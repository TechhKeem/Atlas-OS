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
// ---- short scripted moments for checking motion (?scene=run|throw|catch|block|tackle|chase&speed=)
const scene = q.get('scene');
const speed = Number(q.get('speed') ?? 6);
const dbg = r as unknown as { debugView(v: unknown): void; debugFeet(id: string): number[][] };
const man = (id: string, team: 0 | 1, x: number, z: number, heading = 0): PlayerView => ({ id, team, number: team ? '54' : '1', x, z, heading, speed: 0, anim: 'idle', build: 'medium' });
const a = man('a', 0, MID, 30), b = man('b', 1, MID, 31.1, Math.PI);
let ballAt = { x: MID, y: 1.2, z: 30, heldBy: 'a' as string | undefined };
const SNAP = 0.8, GO = 2.0, CAUGHT = 3.2;
function play(t: number) {
  const u = Math.max(0, t - SNAP);
  const cast = players.map((p) => ({ ...p }));
  const by = (id: string) => cast.find((p) => p.id === id)!;
  if (t > SNAP) for (const p of cast) {
    if (p.anim === 'stance') p.anim = 'block';
    else if (p.id !== 'p0-1') { const end = Math.min(t, CAUGHT + 1.5) - SNAP; p.speed = t < CAUGHT + 1.5 ? 6 : 0; p.anim = p.speed ? 'jog' : 'idle'; p.z += 6 * end * (p.team ? 0.5 : 1); }
  }
  const qb = by('p0-1'), wr = by('p0-11');
  if (t > SNAP && t < GO) { qb.anim = 'backpedal'; qb.speed = 3; qb.z -= Math.min(u, 1) * 3; } else if (t >= GO) { qb.z -= 3; qb.anim = t < GO + 0.7 ? 'throw' : 'idle'; }
  let ball = { x: qb.x, y: 1.3, z: qb.z, heldBy: 'p0-1' as string | undefined };
  if (t >= GO && t < CAUGHT) {
    const k = (t - GO) / (CAUGHT - GO), to = { x: wr.x, z: LOS - 0.9 + 6 * (CAUGHT - SNAP) };
    ball = { x: qb.x + (to.x - qb.x) * k, y: 1.8 + Math.sin(k * Math.PI) * 4, z: qb.z + (to.z - qb.z) * k, heldBy: undefined };
    if (k > 0.75) wr.anim = 'catch';
  } else if (t >= CAUGHT) ball = { x: wr.x, y: 1.3, z: wr.z, heldBy: 'p0-11' };
  const focus = ball.heldBy ? by(ball.heldBy) : ball;
  return { cast, ball, focus: { x: focus.x, z: focus.z } };
}
function act(t: number) {
  const run = (p: PlayerView, v: number, z: number) => { p.speed = v; p.z = z; p.anim = v > 6 ? 'sprint' : 'jog'; };
  let cast = [a], look = [a.x, 1, a.z];
  if (scene === 'run') { run(a, speed, 20 + speed * t); if (q.has('anim')) a.anim = anim!; look = [a.x, 1, a.z]; ballAt.heldBy = 'a'; }
  if (scene === 'throw') {
    a.anim = t < 0.3 ? 'idle' : 'throw';
    const u = t - 0.3;
    ballAt = t < 0.3 ? { x: a.x, y: 1.2, z: a.z, heldBy: 'a' } : { x: a.x, y: 2.1 + u * 3 - u * u * 5, z: a.z + 0.4 + u * 20, heldBy: undefined };
    look = [a.x, 1.2, a.z + 0.5];
  }
  if (scene === 'catch') {
    run(a, speed, 25 + speed * t);
    if (t > 0.35) a.anim = 'catch';
    const left = 0.65 - t, meet = 25 + speed * 0.65 + 0.45;
    ballAt = left > 0 ? { x: a.x, y: 1.55 + left * 2 - left * left * 3, z: meet + left * 12, heldBy: undefined } : { x: a.x, y: 1.4, z: a.z, heldBy: 'a' };
    look = [a.x, 1.1, a.z];
  }
  if (scene === 'block') { a.anim = b.anim = 'block'; a.z = 30; b.z = 31.3; cast = [a, b]; look = [a.x, 1, 30.5]; ballAt.heldBy = undefined; ballAt.y = -5; }
  if (scene === 'tackle' || scene === 'chase') {
    // b runs with the ball; a brings him down from the front (tackle) or from behind (chase)
    const hit = 0.5, stop = Math.min(t, hit), slide = Math.max(0, Math.min(t - hit, 0.4));
    const behind = scene === 'chase';
    b.heading = 0; a.heading = behind ? 0 : Math.PI;
    run(b, 6, 30 + 6 * stop + 1.5 * slide);
    run(a, behind ? 7.5 : 4, behind ? 28.65 + 7.5 * stop + 1.5 * slide : 35.7 - 4 * stop + 1.5 * slide);
    if (t > hit - 0.15) a.anim = 'tackle';
    if (t > hit) { b.anim = 'fall'; a.speed = b.speed = 0; }
    if (t > 2.4) a.anim = b.anim = 'getup';
    cast = [a, b]; look = [a.x, 0.6, (a.z + b.z) / 2];
    ballAt = { x: b.x, y: 1, z: b.z, heldBy: 'b' };
  }
  list = cast;
  const d = Number(q.get('dist') ?? 6), yaw = Number(q.get('view') ?? 1.57);
  dbg.debugView({ eye: [look[0]! + Math.sin(yaw) * d, Number(q.get('h') ?? 1.5), look[2]! + Math.cos(yaw) * d], look, fov: 34 });
}
/** Mean speed of a planted foot over the turf, as a fraction of the running speed (0 = no sliding). */
function slip(v: number) {
  const p = man('s', 0, MID, 20);
  p.anim = v > 6 ? 'sprint' : v < 0 ? 'backpedal' : 'jog';
  const sp = Math.abs(v), rows: number[][][] = [];
  p.speed = sp;
  for (let i = 0; i < 240; i++) {
    p.z = 20 + (v * i) / 60;
    r.setPlayers([p]); r.render(1 / 60);
    if (i > 40) rows.push(dbg.debugFeet('s'));
  }
  let sum = 0, n = 0;
  for (const f of [0, 1]) {
    const low = Math.min(...rows.map((x) => x[f]![1]!));
    for (let i = 1; i < rows.length; i++) {
      const c = rows[i]![f]!, o = rows[i - 1]![f]!;
      if (c[1]! < low + 0.025 && o[1]! < low + 0.025) { sum += Math.hypot(c[0]! - o[0]!, c[2]! - o[2]!) * 60; n++; }
    }
  }
  return n ? sum / n / sp : -1;
}
(window as unknown as Record<string, unknown>).slip = slip;

const step = (dt: number) => {
  t += dt;
  if (scene === 'play') {
    const f = play(t);
    r.setPlayers(f.cast); r.setBall(f.ball); r.setControlled(f.ball.heldBy ?? null);
    r.setLines(LOS, LOS + 10);
    r.setTargets(t < GO ? ['p0-11', 'p0-81', 'p0-87', 'p0-18', 'p0-26'].map((id, i) => ({ id, label: ['✕', '○', '□', '△', 'R1'][i]!, open: [0.9, 0.5, 0.1, 0.75, 0.45][i]! })) : []);
    r.setCamera('behind', f.focus);
    r.render(dt);
    return;
  }
  if (scene) {
    act(t);
    r.setPlayers(list);
    r.setBall(ballAt);
    r.setControlled(null);
    r.render(dt);
    return;
  }
  if (q.has('lines')) r.setLines(LOS, LOS + 10);
  if (q.has('targets')) r.setTargets([['p0-11', '✕', 0.9], ['p0-81', '○', 0.5], ['p0-87', '□', 0.1], ['p0-18', '△', 0.7], ['p0-26', 'R1', 0.4]]
    .map(([id, label, open]) => ({ id: id as string, label: label as string, open: open as number })));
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
  const h = scene === 'play' ? 1 / 20 : 1 / 60;
  for (let s = 0; s < freeze - 1e-6; s += h) step(Math.min(h, freeze - s));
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
