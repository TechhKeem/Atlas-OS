import '../ui/game.css';
import cities from '../../../data/teams-cities.json';
import rosterCsv from '../../../data/roster.csv?raw';
import { createInput } from '../input';
import type { PadState } from '../input/types';
import { createTouchPad } from '../input/touch';
import type { KickView } from '../play/kick-types';
import { createRenderer } from '../render';
import type { TeamLook } from '../render/types';
import { parseRoster } from '../sim';
import { inApp, pageUrl, PlayLog } from '../ui/device';
import { CallSheet, defArt, playArt } from './callsheet';
import { Controls, isKick, modeOf, THROW_LABELS, type Mode } from './controls';
import { boxHtml } from './boxscore';
import { Match, type MatchMode } from './match';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HOME = 'PHI', AWAY = 'DAL', AFTER_S = 2.6, MINUTES = [2, 4, 6, 10, 15];
const city = (id: string) => cities.find((t) => t.id === id)!;
const look = (id: string): TeamLook => { const t = city(id); return { name: t.name, primary: t.primary, secondary: t.secondary, numberColor: t.number_color }; };
const ORD = ['', '1st', '2nd', '3rd', '4th'];

async function start() {
  // made-up players: the real rosters live in a private file that the Rosters screen will load
  const teams = parseRoster(rosterCsv), named = (i: number, id: string) => ({ ...teams[i]!, name: city(id).city });
  const match = new Match('winning', named(0, HOME), named(1, AWAY), Date.now() & 0xffffff);
  const input = createInput(window), touch = createTouchPad($('touch')), controls = new Controls();
  const r = await createRenderer($<HTMLCanvasElement>('field'));
  r.setTeams(look(HOME), look(AWAY)); r.warm();
  const sheet = new CallSheet($('sheet'), () => match, () => { afterFor = 0; });
  let menu = true, menuAt = 0, last = performance.now(), afterFor = 0, paused = '', lost = false, bigShown = '', hud = 0, menuHeld = false;

  const buttons = [...document.querySelectorAll<HTMLButtonElement>('#menu nav button')];
  const begin = (m: MatchMode) => { match.restart(m); log.mode(m); menu = false; paused = ''; afterFor = 0; document.body.classList.remove('menu'); $('bug').hidden = false; };
  const toMenu = () => { menu = true; paused = ''; document.body.classList.add('menu'); out.hidden = true; copy.textContent = 'Copy my results'; for (const id of ['bug', 'box', 'meter', 'tout']) $(id).hidden = true; sheet.show(false); $('lead').textContent = 'Your team. Your call.'; };
  buttons.forEach((b, i) => { b.disabled = false; b.onclick = () => { menuAt = i; begin(b.dataset.mode as MatchMode); }; });
  $('lead').textContent = 'Your team. Your call.';
  const mins = $<HTMLButtonElement>('mins'); mins.onclick = () => { match.minutes = MINUTES[(MINUTES.indexOf(match.minutes) + 1) % MINUTES.length]!; mins.textContent = `${match.minutes}-minute quarters`; };
  $('hc').style.background = city(HOME).primary; $('ac').style.background = city(AWAY).primary;
  document.querySelectorAll('#bug em').forEach((e, i) => { e.textContent = [HOME, AWAY][i]!; });
  $('hn').textContent = match.home.name; $('an').textContent = match.away.name;
  const sb = $<HTMLButtonElement>('safari'); sb.hidden = !(inApp && pageUrl);
  sb.onclick = async () => { try { await navigator.clipboard.writeText(pageUrl!); sb.textContent = 'Copied. Paste it into Safari'; } catch { sb.textContent = pageUrl!; } };
  addEventListener('resize', () => r.resize());
  const log = new PlayLog(), out = $<HTMLTextAreaElement>('results'), copy = $<HTMLButtonElement>('copy');
  copy.onclick = async () => { const st = r.stats();
    out.value = log.report(`${innerWidth}x${innerHeight} at ${st.pixelRatio}`);
    try { await navigator.clipboard.writeText(out.value); copy.textContent = 'Copied. Paste it to Claude'; } catch { out.hidden = false; out.select(); copy.textContent = 'Select and copy the box'; } };
  const quit = $<HTMLButtonElement>('quit'); quit.onclick = () => { quit.hidden = true; toMenu(); };
  const tout = $<HTMLButtonElement>('tout'); tout.onclick = () => { match.special('timeout'); afterFor = 0; };
  const canvas = $('field');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !menu && match.phase !== 'over') paused = 'Paused'; });
  // tapping the result moves on, for players without a controller
  // a new touch, not a lift: letting go of the stick as the play ends must not skip the result
  // a tap that began on the field must not press a button that appears under the finger before it lifts
  let began = false;
  addEventListener('pointerdown', (e) => { began = !(e.target as HTMLElement).closest?.('button,#sheet'); }, true);
  addEventListener('click', (e) => { if (began && e.detail > 0) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', (e) => { if (menu || (e.target as HTMLElement).closest?.('button,#sheet')) return;
    if ((e.target as HTMLElement).closest?.('#bug')) { if (match.phase !== 'over') paused = paused ? '' : 'Paused'; return; } if (paused) paused = ''; else if (match.phase === 'after' && afterFor > 0.5) { afterFor = 0; match.next(); } else if (match.phase === 'over' && afterFor > 1) toMenu(); });

  const text = (id: string, t: string) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const scoreboard = () => {
    const s = match.state, practice = match.mode === 'practice', c = match.clock, snap = s.phase === 'scrimmage';
    text('hs', practice ? '' : String(s.score.home)); text('as', practice ? '' : String(s.score.away));
    text('qtr', practice ? '' : s.quarter > 4 ? 'OT' : `Q${s.quarter}`);
    text('clock', practice ? 'Practice' : `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`);
    const pc = match.playClock, show = match.rushed && match.phase !== 'over' && pc <= 15;
    text('pc', show ? String(pc) : ''); $('pc').classList.toggle('hot', pc <= 5);
    document.querySelectorAll('#bug .side').forEach((e, i) => e.classList.toggle('has', !practice && snap && match.phase !== 'over' && (s.possession === 'home') === (i === 0)));
    $('down').hidden = match.phase === 'over' || !snap;
    const mine = s.possession === 'home' ? [HOME, AWAY] : [AWAY, HOME];
    if (snap) { text('dn', ORD[s.down]!); text('dist', `& ${s.ballOn + s.distance >= 100 ? 'goal' : s.distance}  ${s.ballOn === 50 ? 'midfield' : s.ballOn < 50 ? `${mine[0]} ${s.ballOn}` : `${mine[1]} ${100 - s.ballOn}`}`); }
  };
  const HINTS: Record<Mode, string> = { presnap: '✕ to snap   □ to flip the play', align: '○ switch player   □ to flip the call   left stick moves your player', pass: 'Tap a receiver’s button to lob, hold for a bullet. Click R3 to throw it away', run: 'R2 sprint   ✕ dive   ○ spin   □ stiff arm   △ hurdle   right stick juke',
    defence: '○ switch player   □ dive   ✕ tackle   △ swat   R2 sprint', receive: '△ to call a fair catch', kick: '', watch: '' };
  const hint = (p: PadState, m: Mode): string => {
    const pad = p.source === 'gamepad';
    if (paused) return pad ? '✕ to carry on, ○ for the menu' : 'Tap anywhere to carry on';
    if (match.phase === 'over') return pad ? '✕ to play again, ○ for the menu' : 'Tap for the menu';
    if (match.phase === 'after') return pad ? `✕ to go on${match.canTimeout ? '   SHARE for a timeout' : ''}` : '';
    if (match.phase !== 'play' || !pad) return p.source === 'keyboard' && match.phase === 'play' && navigator.maxTouchPoints === 0 ? 'WASD to move, Shift to sprint, Space is ✕, E ○, Q □, F △, 2 is R1' : '';
    if (m === 'presnap' && match.play?.view.shifting) return 'Getting set';
    return m === 'receive' && (match.view as KickView).kind !== 'punt' ? '' : HINTS[m];
  };
  let sweet = '';
  const drawMeter = (v: KickView | null, touching: boolean) => {
    $('meter').hidden = !v; if (!v) return;
    const m = v.meter, pc = (x: number) => `${(x * 100).toFixed(1)}%`, press = touching ? 'Kick' : '✕';
    $('aim').setAttribute('transform', `rotate(${(-m.aimX * 42).toFixed(1)})`);
    const band = m.sweet.join(); if (band !== sweet) { sweet = band; $('sweet').style.left = pc(m.sweet[0]); $('sweet').style.width = pc(m.sweet[1] - m.sweet[0]); }
    $('sweet').style.opacity = m.stage === 'accuracy' ? '1' : '.35';
    $('power').style.width = pc(m.stage === 'accuracy' ? m.power : m.stage === 'power' ? m.value : 0);
    $('mark').style.left = pc(m.stage === 'aim' ? 0 : m.value);
    const far = v.kind === 'field_goal' || v.kind === 'extra_point' ? `${m.distance} yards, ${Math.round(m.chance * 100)}% at full power` : `about ${m.distance} yards`;
    text('mt', m.stage === 'aim' ? `Aim, then ${press}: ${far}` : m.stage === 'power' ? `${press} at the far end for full power` : `${press} again in the white band`);
  };

  /** Before the snap: the play you called, drawn the way it will go. */
  let drawn: unknown = null;
  const playCard = () => {
    const c = match.called, v = match.play?.view, on = !!c && v?.phase === 'presnap' && match.phase === 'play' && !paused, e = $('play');
    e.hidden = !on; if (!on) return;
    if (drawn !== c) { drawn = c; e.innerHTML = `${'coverage' in c ? defArt(c) : playArt(c)}<b>${c.name}</b><small></small>`; }
    e.classList.toggle('flipped', !!v.flipped);
    const s = e.querySelector('small')!, t = `${c.formation.replace(/ D$/, '')}${v.flipped ? ', flipped' : ''}`; if (s.textContent !== t) s.textContent = t;
  };

  /** The ball goes away from the camera: up the field behind the kicker, then from the other end once a kick is on its way back,
   *  whoever has it. After a takeaway the person runs with, the camera comes round behind him too. */
  let turned: unknown = null;
  const facesBack = (): boolean => {
    if (match.kick) return match.kick.view.coming;
    if (match.mine) return false;
    const v = match.play?.view; if (!v) return false;
    if (v.phase === 'live' && v.carrier !== null && v.carrier === v.controlled && v.players.find((q) => q.id === v.carrier)?.team === 0) turned = match.play;
    return turned === match.play; // stays put once it has turned, so the end of the run is seen from the same side
  };
  const step = (p: PadState, dt: number, reverse: boolean) => { const v = match.view!; match.step(dt, controls.read(p, v, v.carrier !== null && v.carrier === match.qbId, 0, reverse)); };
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
      text('padline', p.source === 'gamepad' ? 'Controller connected. ✕ starts, □ changes the quarter length' : inApp ? 'No controller yet. The Claude app often hides them from games: use Safari, or play by touch' : 'No controller yet. Pair it in Settings, Bluetooth, or play by touch');
      if (p.source === 'gamepad') sb.hidden = true;
      if (p.pressed.square) mins.click();
      if (p.pressed.cross) begin(buttons[menuAt]!.dataset.mode as MatchMode); // the same press must not also call a play
      { touch.setMode('hidden'); r.setBall(null); r.setPlayers([]); r.setTargets([]); r.setLines(null, null); r.setControlled(null); r.setCamera('broadcast', { x: 26.7, z: 60 }); r.render(dt); return; }
    }
    const reverse = facesBack();
    if (p.lost) paused = 'Controller disconnected';
    if (paused) { if (p.pressed.circle) { toMenu(); return; } if (p.pressed.cross || p.pressed.options) paused = ''; }
    else {
      if (p.pressed.options) paused = 'Paused';
      const v = match.view;
      if (p.pressed.share && match.canTimeout) { match.special('timeout'); afterFor = 0; }
      else if (match.phase === 'call' && match.ask) { sheet.show(true); sheet.update(p, now); }
      else if (match.phase === 'play' && v) step(p, dt, reverse);
      else if (match.phase === 'after') { if (v) step(p, dt, reverse); afterFor += dt; if (afterFor > AFTER_S || (afterFor > 0.4 && p.pressed.cross)) { afterFor = 0; match.next(); } }
      else if (match.phase === 'over') { afterFor += dt; if (afterFor > 0.8) { if (p.pressed.cross) { afterFor = 0; match.restart(); } else if (p.pressed.circle) { afterFor = 0; toMenu(); return; } } }
      if (v?.phase === 'live') log.frame(raw);
      const was = match.phase; match.tick(dt); if (match.phase !== was) { afterFor = 0; if (was === 'play') log.plays++; }
    }
    if (match.phase !== 'call' || !match.ask || paused) sheet.show(false);
    quit.hidden = !paused;
    tout.hidden = !!paused || p.source === 'gamepad' || !match.canTimeout || match.phase !== 'after' && match.ask !== null;

    const v = match.view, s = match.state, spot = s.phase === 'scrimmage', los = 10 + s.ballOn;
    if (v) {
      const kick = isKick(v);
      r.setPlayers(v.players); r.setBall(v.ball); r.setControlled(v.phase === 'dead' ? null : v.controlled);
      r.setLines(kick && (v.kind === 'kickoff' || v.kind === 'onside') ? null : v.losZ, !kick && v.firstDownZ < 110 ? v.firstDownZ : null);
      r.setTargets(v.phase !== 'dead' && match.mine ? v.receivers.map((t, i) => ({ id: t.id, label: THROW_LABELS[i]!, open: v.phase === 'presnap' ? 0.6 : t.open })) : []);
      // a ball in the air is the thing to watch; otherwise the man with it
      const air = v.phase === 'live' && v.ball && !v.ball.heldBy, who = air ? v.ball! : v.phase === 'presnap' ? { x: 26.7, z: v.losZ - (kick && v.kind === 'punt' ? 15 : 5) } : v.players.find((q) => q.id === (v.carrier ?? v.controlled));
      if (who) focus.x = who.x, focus.z = who.z;
      aloft = !!air && kick && (v.kind === 'kickoff' || v.kind === 'punt') && !v.ball.rest;
    } else { r.setTargets([]); r.setLines(spot ? los : null, spot && los + s.distance < 110 ? los + s.distance : null); r.setPlayers([]); r.setBall(null); r.setControlled(null); focus.x = 26.7; focus.z = los - 5; }
    r.setCamera('behind', focus, reverse, !!v && v.phase !== 'presnap', aloft);
    const m = v && !paused && match.phase === 'play' ? modeOf(v) : 'watch';
    touch.setMode(m === 'watch' || (m === 'receive' && (v as KickView).kind !== 'punt') ? 'hidden' : m, v?.receivers.length);
    playCard();
    drawMeter(m === 'kick' ? v as KickView : null, p.source !== 'gamepad' && navigator.maxTouchPoints > 0);
    r.render(dt);

    const rep = match.phase === 'play' ? null : match.report, big = paused || (rep ? rep.big : '');
    if (big !== bigShown) { bigShown = big; $('note').hidden = !big; const e = $('big'); e.textContent = big; e.classList.remove('in'); void e.offsetWidth; if (big) e.classList.add('in'); }
    text('small', paused || !rep ? '' : match.phase === 'over' && match.mode !== 'game' ? overLine() : rep.small);
    const done = match.phase === 'over' && match.mode === 'game' && !paused;
    if ($('box').hidden === done) { if (done) $('box').innerHTML = boxHtml(match); $('box').hidden = !done; }
    if ((hud += raw) > 0.1) { hud = 0; scoreboard(); text('hint', hint(p, m)); }
  };
  const focus = { x: 26.7, z: 30 }; let aloft = false;
  const overLine = () => { const s = match.stats; return `${match.won ? 'You won it.' : match.report!.small} ${s.plays} ${s.plays === 1 ? 'play' : 'plays'}, ${s.yards} ${s.yards === 1 ? 'yard' : 'yards'}, ${s.completions} of ${s.attempts} passing.`; };
  if (import.meta.env.MODE !== 'production' || location.hash === '#check') (window as unknown as { gridline: unknown }).gridline = { drive: match, match, r };
  requestAnimationFrame(frame);
}
start().catch((e) => { $('lead').textContent = 'The 3D view could not start: ' + (e as Error).message; console.error(e); });
