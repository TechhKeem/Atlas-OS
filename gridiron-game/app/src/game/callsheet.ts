/** The sideline call sheet: a laminated card of whatever there is to choose, picked with the stick, d-pad or a finger. */
import type { PadState } from '../input/types';
import { DEF_FORMATION_LIST, DEF_PLAYS, defSpots, OFF_FORMATION_LIST, OFF_PLAYS, pickDef, pickOff, runPath, type DefPlay, type FormationInfo, type OffPlay } from '../play';
import { COVERAGES, LINE, OFF_FORMATIONS, ROUTES } from '../play/playbook';
import { makeRng, RULES } from '../sim';
import type { Match, Special } from './match';

const pt = (x: number, y: number) => `${x.toFixed(1)},${(-y).toFixed(1)}`;
const svg = (inner: string, box = '-24 -18 48 27') => `<svg viewBox="${box}" aria-hidden="true"><path class="los" d="M-24 0H24"/>${inner}</svg>`;
const dot = (x: number, y: number) => `<circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r=".85"/>`;
const LINEMEN = Object.values(LINE).map(([x, y]) => `<rect x="${x - 0.6}" y="${-y - 0.6}" width="1.2" height="1.2"/>`).join('');

/** Offence's right is screen-right. Routes mirror for receivers on the left, as in the playbook file. */
export function playArt(p: OffPlay): string {
  const f = OFF_FORMATIONS[p.formation]!, first = p.reads?.[0];
  let paths = '';
  if (p.kind === 'pass') for (const [slot, route] of Object.entries(p.routes ?? {})) {
    const at = f[slot], r = ROUTES[route]; if (!at || !r?.length) continue;
    const m = at[0] < 0 ? -1 : 1;
    paths += `<polyline class="${slot === first ? 'one' : ''}" points="${[at, ...r.map(([x, y]) => [at[0] + x * m, Math.min(17, at[1] + y)] as [number, number])].map(([x, y]) => pt(x, y)).join(' ')}"/>`;
  } else {
    paths = `<polyline class="one" points="${runPath(p).map(([x, y]) => pt(x, y)).join(' ')}"/>`;
  }
  return svg(paths + LINEMEN + Object.values(f).map(([x, y]) => dot(x, y)).join(''));
}

/** The defence as the offence sees it, standing where the play really puts them: deep areas shaded, blitzers with an arrow to the quarterback. */
export function defArt(p: DefPlay): string {
  const at = defSpots(p), deep = COVERAGES[p.coverage]!.deep, w = 46 / Math.max(1, deep);
  let extra = Array.from({ length: deep }, (_, i) => `<ellipse class="zone" cx="${(-23 + w * (i + 0.5)).toFixed(1)}" cy="-14.5" rx="${(w / 2 - 0.6).toFixed(1)}" ry="3"/>`).join('');
  for (const s of p.blitz) { const q = at[s]; if (q) extra += `<polyline class="one" points="${pt(q[0], Math.min(16, q[1]))} ${pt(q[0] * 0.35, -4)}"/>`; }
  return svg(extra + LINEMEN + spotDots(p));
}
const spotDots = (p: DefPlay) => Object.values(defSpots(p)).map(([x, y]) => dot(Math.max(-23, Math.min(23, x)), Math.min(16, y))).join('');
/** A formation with nobody moving yet. */
export function formArt(name: string, defence = false): string {
  if (defence) { const p = DEF_PLAYS.find((q) => q.formation === name && !q.blitz.length) ?? DEF_PLAYS.find((q) => q.formation === name)!; return svg(LINEMEN + spotDots(p), '-24 -15 48 18'); }
  return svg(LINEMEN + Object.values(OFF_FORMATIONS[name]!).map(([x, y]) => dot(x, y)).join(''), '-22 -2.5 44 12.5');
}
/** Every play, in the order of the Formations page, so a long list stays grouped. */
const order = (list: FormationInfo[]) => { const at = new Map(list.map((f, i) => [f.name, i])); return (a: { formation: string }, b: { formation: string }) => at.get(a.formation)! - at.get(b.formation)!; };
const OFF = [...OFF_PLAYS].sort(order(OFF_FORMATION_LIST)), DEF = [...DEF_PLAYS].sort(order(DEF_FORMATION_LIST));
const WORDS = ['no', 'one', 'two', 'three', 'four'];
const defNote = (p: DefPlay) => { const c = COVERAGES[p.coverage]!; return `${c.under === 'man' ? 'Man to man' : 'Zone'}, ${WORDS[c.deep]} deep${p.blitz.length ? `, ${p.blitz.length === 1 ? 'one blitzer' : `${WORDS[p.blitz.length] ?? p.blitz.length} blitzers`}` : ''}`; };
/** How far down the field the first read goes. */
const depth = (p: OffPlay) => Math.max(0, ...(ROUTES[p.routes?.[p.reads?.[0] ?? ''] ?? ''] ?? []).map(([, y]) => y));

/** Inside a formation the card says what sort of play it is instead of repeating the formation. */
const kindNote = (p: OffPlay) => p.kind === 'run' ? 'Run' : Object.values(p.routes ?? {}).includes('screen') ? 'Screen pass' : depth(p) > 10 ? 'Long pass' : 'Short pass';

type Item = { id: string; name: string; note: string; art: string; go: () => void; off?: boolean; stay?: boolean }; // stay: opens another page and calls nothing
interface Page { name: string; items: () => Item[]; back?: boolean; small?: boolean }

export class CallSheet {
  private page = 0; private at = 0; private items: Item[] = []; private pages: Page[] = []; private shown = ''; private held = 0;
  private form: string | null = null; private last: Record<string, string> = {}; private flip = false;
  private ask = ''; private ideas: { key: string; items: Item[] } = { key: '', items: [] };
  constructor(private host: HTMLElement, private match: () => Match, private picked: () => void) {
    host.innerHTML = '<div class="tabs" role="tablist"><span class="pages"></span><span class="how"></span><button class="flip" aria-pressed="false">Flip</button></div><div class="cards"></div>';
    host.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      if (b.classList.contains('flip')) this.turn(); else if (b.dataset.page) this.open(+b.dataset.page); else if (b.dataset.i) { this.at = +b.dataset.i; this.choose(); }
    });
  }
  show(on: boolean) { if (this.host.hidden === on) { this.host.hidden = !on; if (on) { this.shown = ''; this.fresh(); this.draw(); } } }

  private offItem = (p: OffPlay): Item => ({ id: p.id, name: p.name, note: this.form ? kindNote(p) : p.formation, art: playArt(p), go: () => this.match().call(p, this.flip) });
  private defItem = (p: DefPlay): Item => ({ id: p.id, name: p.name, note: defNote(p), art: defArt(p), go: () => this.match().defend(p, this.flip) });
  private formItem = (f: FormationInfo, defence: boolean): Item => ({ id: 'f:' + f.name, name: f.name.replace(/ D$/, ''), note: f.people, art: formArt(f.name, defence), stay: true,
    go: () => { this.form = f.name; this.last[this.ask] = f.name; this.page = 1; this.at = 0; this.draw(); } });
  private sp = (id: Special, name: string, note: string, off = false): Item => ({ id, name, note, art: '', go: () => this.match().special(id), off });
  /** Six different calls the coach likes here; they stay put while you look at them. */
  private coach(side: 'off' | 'def'): Item[] {
    const m = this.match(), s = m.state, key = [side, s.quarter, s.clock, s.down, s.distance, s.ballOn, m.goingForTwo].join();
    if (key !== this.ideas.key) {
      const rng = makeRng(s.clock * 31 + s.ballOn * 7 + s.down), seen = new Map<string, Item>(), at = m.goingForTwo ? { ...s, phase: 'scrimmage' as const, ballOn: RULES.TWO_POINT_SPOT, down: 4, distance: 2 } : s;
      for (let i = 0; i < 80 && seen.size < 6; i++) { const it = side === 'off' ? this.offItem(pickOff(at, rng)) : this.defItem(pickDef(at, rng)); if (!seen.has(it.id)) seen.set(it.id, it); }
      this.ideas = { key, items: [...seen.values()] };
    }
    return this.ideas.items;
  }
  private build(): Page[] {
    const m = this.match(), s = m.state, left = s.timeouts[m.me], timeout = () => this.sp('timeout', 'Timeout', m.mode === 'practice' ? 'Not needed in practice' : `${left} left`, !m.canTimeout);
    if (m.ask === 'flag') { const c = m.choices!; return [{ name: 'Flag', items: () => [
      { id: 'yes', name: 'Take the penalty', note: c[0], art: '', go: () => m.decide(true) }, { id: 'no', name: 'Keep the play', note: c[1], art: '', go: () => m.decide(false) }] }]; }
    if (m.ask === 'kickoff') return [{ name: 'Kickoff', items: () => [this.sp('kickoff', 'Kick it deep', 'Aim, then time the meter'), this.sp('onside', 'Onside kick', m.canOnside ? 'Short, and try to get it back' : 'Only when you are behind', !m.canOnside)] }];
    if (m.ask === 'try') return [{ name: 'After the touchdown', items: () => [this.sp('extra_point', 'Kick', 'One point'), this.sp('two_point', 'Go for two', 'One play from the two')] }];
    const back: Page = { name: '‹ Formations', back: true, items: () => [] };
    if (this.form && m.ask === 'defence') {
      const mine = DEF.filter((p) => p.formation === this.form), some = (f: (p: DefPlay) => boolean) => () => mine.filter(f).map(this.defItem);
      return [back, { name: 'All', items: some(() => true) }, { name: 'Cover', items: some((p) => !p.blitz.length) }, { name: 'Blitz', items: some((p) => p.blitz.length > 0) }].filter((p) => p.back || p.items().length);
    }
    if (this.form && m.ask === 'offence') {
      const some = (kind?: string) => () => OFF.filter((p) => p.formation === this.form && (!kind || p.kind === kind)).map(this.offItem);
      return [back, { name: 'All', items: some() }, { name: 'Runs', items: some('run') }, { name: 'Passes', items: some('pass') }].filter((p) => p.back || p.items().length);
    }
    const forms = (defence: boolean): Page => ({ name: 'Formations', small: true, items: () => (defence ? DEF_FORMATION_LIST : OFF_FORMATION_LIST).map((f) => this.formItem(f, defence)) });
    if (m.ask === 'defence') {
      const some = (f: (p: DefPlay) => boolean) => () => DEF.filter(f).map(this.defItem), extra = new Set(DEF_FORMATION_LIST.filter((f) => f.family === 'Extra backs').map((f) => f.name)), back = (p: DefPlay) => extra.has(p.formation);
      return [{ name: 'Coach', items: () => this.coach('def') }, forms(true), { name: 'Base', items: some((p) => !back(p) && !p.blitz.length) }, { name: 'Pass', items: some((p) => back(p) && !p.blitz.length) },
        { name: 'Blitz', items: some((p) => p.blitz.length > 0) }, { name: 'Timeout', items: () => [timeout()] }];
    }
    const pages: Page[] = [{ name: 'Coach', items: () => this.coach('off') }, forms(false), { name: 'Runs', items: () => OFF.filter((p) => p.kind === 'run').map(this.offItem) },
      { name: 'Short', items: () => OFF.filter((p) => p.kind === 'pass' && depth(p) <= 10).map(this.offItem) }, { name: 'Long', items: () => OFF.filter((p) => p.kind === 'pass' && depth(p) > 10).map(this.offItem) }];
    if (!m.goingForTwo) pages.push({ name: 'Special', items: () => [timeout(),
      this.sp('spike', 'Spike the ball', 'Stops the clock, costs a down', !m.canSpike), this.sp('field_goal', 'Field goal', m.canKick ? `${100 + RULES.FG_EXTRA_YARDS - s.ballOn} yards` : 'Too far away', !m.canKick),
      ...(m.mode === 'game' ? [this.sp('punt', 'Punt', 'Give it up, far away'), this.sp('kneel', 'Take a knee', 'Runs the clock, costs a down')] : [])] });
    return pages;
  }
  /** A new question starts on its first page; on fourth and long that is the kicking page. */
  private fresh() {
    const m = this.match(), key = `${m.ask}|${m.goingForTwo}`;
    this.form = null; this.flip = false; this.pages = this.build(); this.page = 0;
    if (m.ask === 'offence' && m.mode === 'game' && !m.goingForTwo && m.state.down === 4 && m.state.distance > 1) this.page = this.pages.length - 1;
    this.ask = key; this.at = 0;
  }
  private get flips(): boolean { const a = this.match().ask; return (a === 'offence' || a === 'defence') && !!this.items[0]?.art; }
  /** Mirrors every card, and the play that gets called. */
  private turn() { if (this.flips) { this.flip = !this.flip; this.draw(); } }
  private open(page: number) {
    if (this.pages[page]?.back) { this.leave(); return; }
    this.page = page; this.at = this.pages[page]!.name === 'Formations' ? Math.max(0, this.pages[page]!.items().findIndex((i) => i.id === 'f:' + this.last[this.ask])) : 0; this.draw();
  }
  /** Out of a formation, back to the list of them. */
  private leave() { this.form = null; this.pages = this.build(); this.open(this.pages.findIndex((p) => p.name === 'Formations')); }
  private draw() {
    this.pages = this.build(); this.page = Math.min(this.page, this.pages.length - 1);
    this.items = this.pages[this.page]!.items();
    if (this.items[this.at]?.off) this.at = Math.max(0, this.items.findIndex((i) => !i.off));
    const key = this.ask + this.page + '|' + this.items.map((i) => i.id + i.note + i.off).join(), cards = this.host.querySelector<HTMLElement>('.cards')!;
    if (key !== this.shown) {
      this.shown = key; cards.className = 'cards' + (this.items[0]!.art ? '' : ' plain') + (this.pages[this.page]!.small ? ' small' : ''); cards.scrollLeft = 0;
      this.host.querySelector('.pages')!.innerHTML = this.pages.map((p, i) => `<button role="tab" data-page="${i}">${p.name}</button>`).join('');
      cards.innerHTML = this.items.map((it, i) => `<button data-i="${i}" ${it.off ? 'disabled' : ''}>${it.art}<b>${it.name}</b><small>${it.note}</small></button>`).join('');
    }
    cards.classList.toggle('flipped', this.flip);
    const fb = this.host.querySelector<HTMLElement>('.flip')!; fb.hidden = !this.flips; fb.setAttribute('aria-pressed', String(this.flip)); fb.textContent = this.flip ? 'Flipped' : 'Flip';
    this.host.querySelector('.how')!.textContent = `L1 and R1 turn the page${this.form ? ', ○ goes back' : ''}, ✕ chooses${this.flips ? ', □ flips' : ''}`;
    this.host.querySelectorAll('[data-page]').forEach((b, i) => { b.setAttribute('aria-selected', String(i === this.page)); if (i === this.page) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    cards.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === this.at); if (i === this.at) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  private choose() { const it = this.items[this.at]; if (it && !it.off) { it.go(); if (!it.stay) this.picked(); } }
  /** Controller: held directions repeat, so a long page is quick to cross. */
  update(p: PadState, now: number) {
    if (this.host.hidden) return;
    if (`${this.match().ask}|${this.match().goingForTwo}` !== this.ask) { this.fresh(); this.draw(); return; } // the press that got here must not also choose
    const turn = (p.pressed.r1 ? 1 : 0) - (p.pressed.l1 ? 1 : 0), many = this.pages.length;
    if (turn && many > 1) { let to = (this.page + turn + many) % many; if (this.pages[to]!.back) to = (to + turn + many) % many; this.open(to); }
    if (p.pressed.square) this.turn();
    if (p.pressed.circle && this.form) { this.leave(); return; }
    const x = p.held.right || p.left.x > 0.6 ? 1 : p.held.left || p.left.x < -0.6 ? -1 : 0, y = p.held.down || p.left.y > 0.6 ? 1 : p.held.up || p.left.y < -0.6 ? -1 : 0;
    if (!x && !y) this.held = 0;
    else if (!this.held || now > this.held) {
      this.held = now + (this.held ? 130 : 320);
      const rows = this.rows(), n = this.items.length, to = this.at + x * rows + y;
      if (to >= 0 && to < n && !(y && Math.floor(to / rows) !== Math.floor(this.at / rows))) { this.at = to; this.draw(); }
    }
    if (p.pressed.cross) this.choose();
  }
  private rows(): number { const b = this.host.querySelectorAll<HTMLElement>('.cards button'); return b.length > 1 && b[1]!.offsetTop > b[0]!.offsetTop ? 2 : 1; }
}
