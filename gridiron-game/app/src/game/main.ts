import '../ui/game.css';
import cities from '../../../data/teams-cities.json';
import rosterCsv from '../../../data/roster.csv?raw';
import { createInput } from '../input';
import type { PadState } from '../input/types';
import { createTouchPad } from '../input/touch';
import { createRenderer } from '../render';
import type { TeamLook } from '../render/types';
import { parseRoster } from '../sim';
import { inApp, pageUrl, PlayLog } from '../ui/device';
import { CallSheet } from './callsheet';
import { Controls, modeOf, THROW_LABELS } from './controls';
import { Drive, type DriveMode } from './drive';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HOME = 'PHI', AWAY = 'DAL', AFTER_S = 2.6;
const city = (id: string) => cities.find((t) => t.id === id)!;
const look = (id: string): TeamLook => { const t = city(id); return { name: t.name, primary: t.primary, secondary: t.secondary, numberColor: t.number_color }; };
const ORD = ['', '1st', '2nd', '3rd', '4th'];

async function start() {
  // made-up players: the real rosters live in a private file that the Rosters screen will load
  const teams = parseRoster(rosterCsv), named = (i: number, id: string) => ({ ...teams[i]!, name: city(id).city });
  const drive = new Drive('winning', named(0, HOME), named(1, AWAY), Date.now() & 0xffffff);
  const input = createInput(window), touch = createTouchPad($('touch')), controls = new Controls();
  const r = await createRenderer($<HTMLCanvasElement>('field'));
  r.setTeams(look(HOME), look(AWAY)); r.warm();
  const sheet = new CallSheet($('sheet'), () => drive, () => { afterFor = 0; });
  let menu = true, menuAt = 0, last = performance.now(), afterFor = 0, paused = '', lost = false, bigShown = '', hud = 0, menuHeld = false;

  const buttons = [...document.querySelectorAll<HTMLButtonElement>('#menu nav button')];
  const begin = (m: DriveMode) => { drive.restart(m); menu = false; paused = ''; document.body.classList.remove('menu'); $('bug').hidden = false; };
  const toMenu = () => { menu = true; paused = ''; document.body.classList.add('menu'); out.hidden = true; copy.textContent = 'Copy my results'; $('bug').hidden = true; sheet.show(false); $('lead').textContent = 'Your drive. Your call.'; };
  buttons.forEach((b, i) => { b.disabled = false; b.onclick = () => { menuAt = i; begin(b.dataset.mode as DriveMode); }; });
  $('lead').textContent = 'Your drive. Your call.';
  $('hc').style.background = city(HOME).primary; $('ac').style.background = city(AWAY).primary;
  document.querySelectorAll('#bug em').forEach((e, i) => { e.textContent = [HOME, AWAY][i]!; });
  $('hn').textContent = drive.home.name; $('an').textContent = drive.away.name;
  const sb = $<HTMLButtonElement>('safari'); sb.hidden = !(inApp && pageUrl);
  sb.onclick = async () => { try { await navigator.clipboard.writeText(pageUrl!); sb.textContent = 'Copied. Paste it into Safari'; } catch { sb.textContent = pageUrl!; } };
  addEventListener('resize', () => r.resize());
  const log = new PlayLog(), out = $<HTMLTextAreaElement>('results'), copy = $<HTMLButtonElement>('copy');
  copy.onclick = async () => { const st = r.stats();
    out.value = log.report(`${innerWidth}x${innerHeight} at ${st.pixelRatio}`); 
    try { await navigator.clipboard.writeText(out.value); copy.textContent = 'Copied. Paste it to Claude'; } catch { out.hidden = false; out.select(); copy.textContent = 'Select and copy the box'; } };
  const quit = $<HTMLButtonElement>('quit'); quit.onclick = () => { quit.hidden = true; toMenu(); };
  const canvas = $('field');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !menu && drive.phase === 'play') paused = 'Paused'; });
  // tapping the result moves on, for players without a controller
  // a new touch, not a lift: letting go of the stick as the play ends must not skip the result
  // a tap that began on the field must not press a button that appears under the finger before it lifts
  let began = false;
  addEventListener('pointerdown', (e) => { began = !(e.target as HTMLElement).closest?.('button,#sheet'); }, true);
  addEventListener('click', (e) => { if (began && e.detail > 0) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', (e) => { if (menu || (e.target as HTMLElement).closest?.('button,#sheet')) return;
    if ((e.target as HTMLElement).closest?.('#bug')) { if (drive.phase !== 'over') paused = paused ? '' : 'Paused'; return; } if (paused) paused = ''; else if (drive.phase === 'after' && afterFor > 0.5) drive.next(); else if (drive.phase === 'over' && afterFor > 1) toMenu(); });

  const text = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const scoreboard = () => {
    const s = drive.state, practice = drive.mode === 'practice', c = drive.clock;
    text('hs', practice ? '' : String(s.score.home)); text('as', practice ? '' : String(s.score.away));
    text('clock', practice ? 'Practice' : `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`);
    const pc = drive.playClock, show = !practice && drive.phase !== 'over' && drive.phase !== 'after' && drive.play?.view.phase !== 'live' && pc <= 15;
    text('pc', show ? String(pc) : ''); $('pc').classList.toggle('hot', pc <= 5);
    $('down').hidden = drive.phase === 'over';
    text('dn', ORD[s.down]!); text('dist', `& ${s.ballOn + s.distance >= 100 ? 'goal' : s.distance}  ${s.ballOn === 50 ? 'at midfield' : s.ballOn < 50 ? `own ${s.ballOn}` : `their ${100 - s.ballOn}`}`);
  };
  const hint = (p: PadState): string => {
    if (paused) return p.source === 'gamepad' ? '✕ to carry on, ○ for the menu' : 'Tap anywhere to carry on';
    if (drive.phase === 'over') return p.source === 'gamepad' ? '✕ to play again, ○ for the menu' : 'Tap for the menu';
    if (drive.phase === 'after') return p.source === 'gamepad' ? '✕ for the next play' : '';
    if (drive.phase !== 'play' || p.source !== 'gamepad') return p.source === 'keyboard' && drive.phase === 'play' && navigator.maxTouchPoints === 0 ? 'WASD to move, Shift to sprint, Space is ✕, E ○, Q □, F △, 2 is R1' : '';
    const m = modeOf(drive.play!.view);
    return m === 'presnap' ? '✕ to snap' : m === 'pass' ? 'Tap a receiver’s button to lob, hold for a bullet. Click R3 to throw it away' : m === 'run' ? 'R2 sprint   ✕ dive   ○ spin   □ stiff arm   △ hurdle   right stick juke' : '';
  };

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
    const p = touch.apply(input.poll(now), now);
    log.input(p);
    if (lost) return;
    document.body.classList.toggle('pad', p.source === 'gamepad');
    if (menu) {
      const y = p.held.down || p.left.y > 0.6 ? 1 : p.held.up || p.left.y < -0.6 ? -1 : 0;
      if (y && !menuHeld) menuAt = (menuAt + y + buttons.length) % buttons.length; menuHeld = y !== 0;
      buttons.forEach((b, i) => b.classList.toggle('sel', i === menuAt));
      text('padline', p.source === 'gamepad' ? 'Controller connected. Press ✕ to start' : inApp ? 'No controller yet. The Claude app often hides them from games: use Safari, or play by touch' : 'No controller yet. Pair it in Settings, Bluetooth, or play by touch');
      if (p.source === 'gamepad') sb.hidden = true;
      if (p.pressed.cross) begin(buttons[menuAt]!.dataset.mode as DriveMode); // the same press must not also call a play
      { touch.setMode('hidden'); r.setBall(null); r.setPlayers([]); r.setTargets([]); r.setLines(null, null); r.setControlled(null); r.setCamera('broadcast', { x: 26.7, z: 60 }); r.render(dt); return; }
    }
    if (p.lost) paused = 'Controller disconnected';
    if (paused) { if (p.pressed.circle) { toMenu(); return; } if (p.pressed.cross || p.pressed.options) paused = ''; }
    else {
      if (p.pressed.options) paused = 'Paused';
      const v = drive.play?.view;
      if (drive.phase === 'call') { sheet.show(true); sheet.update(p, now); }
      else if (drive.phase === 'play' && v) drive.play!.step(dt, controls.read(p, v, v.carrier !== null && v.carrier === qbId()));
      else if (drive.phase === 'after') { drive.play?.step(dt, controls.read(p, drive.play.view, false)); afterFor += dt; if (afterFor > AFTER_S || (afterFor > 0.4 && p.pressed.cross)) { afterFor = 0; drive.next(); } }
      else if (drive.phase === 'over') { afterFor += dt; if (afterFor > 0.8) { if (p.pressed.cross) { afterFor = 0; drive.restart(); } else if (p.pressed.circle) { afterFor = 0; toMenu(); return; } } }
      if (v?.phase === 'live') log.frame(raw);
      const was = drive.phase; drive.tick(dt); if (drive.phase !== was) { afterFor = 0; if (was === 'play') log.plays++; }
    }
    if (drive.phase !== 'call' || paused) sheet.show(false);
    quit.hidden = !paused;

    const v = drive.play?.view, los = 10 + drive.state.ballOn;
    if (v) {
      r.setPlayers(v.players); r.setBall(v.ball); r.setControlled(v.phase === 'dead' ? null : v.controlled); r.setLines(v.losZ, v.firstDownZ < 110 ? v.firstDownZ : null);
      r.setTargets(v.phase !== 'dead' ? v.receivers.map((t, i) => ({ id: t.id, label: THROW_LABELS[i]!, open: v.phase === 'presnap' ? 0.6 : t.open })) : []);
      // a pass in the air is the thing to watch; otherwise the man with the ball
      const air = v.phase === 'live' && v.ball && !v.ball.heldBy, who = air ? v.ball! : v.players.find((q) => q.id === (v.carrier ?? v.controlled));
      if (who) focus.x = who.x, focus.z = who.z;
    } else { r.setTargets([]); r.setLines(los, los + drive.state.distance < 110 ? los + drive.state.distance : null); r.setPlayers([]); r.setBall(null); r.setControlled(null); focus.x = 26.7; focus.z = los - 5; }
    r.setCamera('behind', focus);
    const m = v && !paused && drive.phase === 'play' ? modeOf(v) : 'watch';
    touch.setMode(m === 'watch' ? 'hidden' : m, v?.receivers.length);
    r.render(dt);

    const rep = drive.phase === 'play' ? null : drive.report, big = paused || (rep ? rep.big : '');
    if (big !== bigShown) { bigShown = big; $('note').hidden = !big; const e = $('big'); e.textContent = big; e.classList.remove('in'); void e.offsetWidth; if (big) e.classList.add('in'); }
    text('small', paused || !rep ? '' : drive.phase === 'over' ? overLine() : rep.small);
    if ((hud += raw) > 0.1) { hud = 0; scoreboard(); text('hint', hint(p)); }
  };
  const focus = { x: 26.7, z: 30 };
  const qbId = () => drive.qbId;
  const overLine = () => { const s = drive.stats; return `${drive.won ? 'You won it.' : drive.report!.small} ${s.plays} ${s.plays === 1 ? 'play' : 'plays'}, ${s.yards} ${s.yards === 1 ? 'yard' : 'yards'}, ${s.completions} of ${s.attempts} passing.`; };
  if (import.meta.env.MODE !== 'production' || location.hash === '#check') (window as unknown as { gridline: unknown }).gridline = { drive, r };
  requestAnimationFrame(frame);
}
start().catch((e) => { $('lead').textContent = 'The 3D view could not start: ' + (e as Error).message; console.error(e); });
