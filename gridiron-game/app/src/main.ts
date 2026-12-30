import './ui/style.css';
import teams from '../../data/teams-cities.json';
import { createInput } from './input';
import { BUTTONS } from './input/types';
import { createRenderer } from './render';
import type { CameraMode, TeamLook } from './render/types';
import { createPadView } from './ui/padview';
import { Drill } from './drill';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const look = (id: string): TeamLook => { const t = teams.find(t => t.id === id)!; return { name: t.name, primary: t.primary, secondary: t.secondary, numberColor: t.number_color }; };

/** Tells "no controller paired" apart from "this app does not let pages see controllers". */
let padEvents = 0;
addEventListener('gamepadconnected', () => { padEvents++; });
function padAccess(): string {
  if (typeof navigator.getGamepads !== 'function') return 'not offered by this browser';
  const policy = (document as { featurePolicy?: { allowsFeature(f: string): boolean } }).featurePolicy;
  if (policy && !policy.allowsFeature('gamepad')) return 'blocked by the app showing this page';
  try { return `allowed, ${[...navigator.getGamepads()].filter(Boolean).length} found, ${padEvents} connected so far, page ${document.hasFocus() ? 'has' : 'does not have'} focus`; }
  catch (e) { return `blocked: ${(e as Error).name}`; }
}
/** Apps with a built-in browser (the Claude app is one) often keep controllers from pages; Safari and other real browsers pass them on. */
const inApp = navigator.maxTouchPoints > 1 && !/Safari\/|CriOS|FxiOS/.test(navigator.userAgent);
const pageUrl = import.meta.env.VITE_PAGE_URL as string | undefined; // set when building for a host, so the link can be copied
const SAFARI = 'The Claude app often hides controllers from games. Copy the link, paste it into Safari and sign in to Claude. Then press any button on the controller.';
const device = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iPad' : 'other';

async function start() {
  const input = createInput(window), pad = createPadView($('padview')), drill = new Drill();
  const r = await createRenderer($<HTMLCanvasElement>('field'));
  r.setTeams(look('PHI'), look('DAL'));
  const cams: CameraMode[] = ['behind', 'broadcast', 'high']; let cam = 0, padId = '', paused = '', pictureLost = false, last = performance.now(), hud = 0;
  let test: { left: number; frames: number; time: number; worst: number[] } | null = null, speed = 'not run';
  const runBtn = $<HTMLButtonElement>('run'), out = $<HTMLTextAreaElement>('results');
  const report = () => { const s = pad.seen(), st = r.stats();
    return ['Gridline stage 1 results', `Device: ${device()}`, `Controller: ${padId || 'none seen'}`, `Controller access: ${padAccess()}`, `Working: ${s.count} of ${BUTTONS.length + 2}`, `Missing: ${[...s.missing, ...['left', 'right'].filter(k => !s.sticks.includes(k)).map(k => k + ' stick')].join(', ') || 'nothing'}`,
      `Speed test: ${speed}`, `Screen: ${innerWidth}x${innerHeight} at ${st.pixelRatio}, ${st.drawCalls} draws, ${Math.round(st.triangles / 1000)}k triangles`, `Opened as: ${matchMedia('(display-mode: standalone)').matches ? 'Home Screen app' : inApp ? 'inside an app (not Safari)' : self !== top ? 'inside Claude' : 'browser tab'}`, `Browser: ${navigator.userAgent}`].join('\n'); };
  const show = () => { out.hidden = false; out.value = report(); };
  runBtn.onclick = () => { test = { left: 30, frames: 0, time: 0, worst: [] }; runBtn.disabled = true; drill.reset(); };
  $('cam').onclick = () => { cam = (cam + 1) % cams.length; };
  $('copy').onclick = async () => { show(); try { await navigator.clipboard.writeText(out.value); $('copy').textContent = 'Copied'; } catch { out.select(); $('copy').textContent = 'Select and copy'; } setTimeout(() => { $('copy').textContent = 'Copy results'; }, 2000); };
  addEventListener('resize', () => r.resize());
  // iPadOS can take the graphics away from a page in the background; three.js rebuilds everything once they come back
  const canvas = $<HTMLCanvasElement>('field');
  if (inApp) {
    $('pad').classList.add('inapp'); $('padhint').textContent = SAFARI;
    const b = $<HTMLButtonElement>('safari'); b.hidden = !pageUrl;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(pageUrl!); b.textContent = 'Copied. Paste it into Safari'; }
      catch { out.hidden = false; out.value = pageUrl!; out.select(); b.textContent = 'Copy the link from the box'; }
    };
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pictureLost = true; $('status').textContent = 'The picture was lost. Bringing it back. If nothing happens, reload the page.'; });
  canvas.addEventListener('webglcontextrestored', () => { pictureLost = false; });
  for (const id of ['run', 'cam', 'copy']) $<HTMLButtonElement>(id).disabled = false;

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
    const p = input.poll(now); pad.update(p);
    if (p.lost && !test) paused = 'Controller disconnected';
    else if (paused && (p.connected || Object.values(p.pressed).some(Boolean))) paused = '';
    if (pictureLost) return;
    if (p.pressed.share) cam = (cam + 1) % cams.length;
    if (p.pressed.options && !test) drill.reset();
    if (!paused) drill.step(dt, p, !!test);
    r.setPlayers(drill.men); r.setBall(drill.ball); r.setControlled(drill.me.id); r.setCamera(cams[cam]!, drill.me); r.render(dt);
    if (test && raw < 1) { test.left -= raw; test.frames++; test.time += raw; test.worst.push(raw);
      if (test.left <= 0) { const w = test.worst.sort((a, b) => b - a), n = Math.max(1, Math.floor(w.length / 100)), low = n / w.slice(0, n).reduce((a, b) => a + b, 0);
        speed = `average ${(test.frames / test.time).toFixed(1)}, slowest 1% ${low.toFixed(1)} frames a second`; test = null; runBtn.disabled = false; runBtn.textContent = 'Run 30 second test'; drill.reset(); show(); } }
    if ((hud += raw) > .25) { hud = 0; const f = r.stats().fps, s = pad.seen();
      $('fps').textContent = String(Math.round(f)); $('fps').classList.toggle('slow', f < 55); $('seen').textContent = `${s.count} of ${BUTTONS.length + 2}`;
      if (test) runBtn.textContent = `Testing: ${Math.ceil(test.left)} s left`;
      if (p.source === 'gamepad' && p.id) padId = p.id;
      $('status').textContent = p.connected && p.source === 'gamepad' ? 'Controller connected' : /not offered|blocked/.test(padAccess()) ? 'This app does not let the page see controllers' : inApp ? 'No controller yet. Open this page in Safari' : 'No controller yet. Pair it in Settings, Bluetooth, then press a button';
      if (p.source === 'gamepad') $('safari').hidden = true;
      if (p.source === 'gamepad') $('padhint').textContent = s.missing.length || s.sticks.length < 2 ? 'Press every button and roll both sticks. Left stick runs, R2 sprints, ✕ dives, ○ sidesteps, □ stiff arm, Options restarts.' : 'Everything on the controller works.';
      $('call').textContent = test ? '' : paused || drill.call; }
  };
  requestAnimationFrame(frame);
}
start().catch(e => { $('status').textContent = 'The 3D view could not start: ' + (e as Error).message; console.error(e); });
