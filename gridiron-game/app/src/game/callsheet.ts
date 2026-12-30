/** The sideline call sheet: a laminated card of whatever there is to choose, picked with the stick, d-pad or a finger. */
import type { PadState } from '../input/types';
import { DEF_PLAYS, OFF_PLAYS, pickDef, pickOff, type DefPlay, type OffPlay } from '../play';
import { COVERAGES, LINE, OFF_FORMATIONS, ROUTES } from '../play/playbook';
import { makeRng, RULES } from '../sim';
import type { Match, Special } from './match';

const pt = (x: number, y: number) => `${x.toFixed(1)},${(-y).toFixed(1)}`;
const RUN_PATHS: Record<string, [number, number][]> = {
  'Inside Zone': [[0.8, 0], [1, 7]], 'Outside Zone': [[6, 0], [8, 7]], Power: [[2.4, 0], [3, 7]], Counter: [[-2, -4], [2.4, 0], [3, 7]],
  Draw: [[0, 0], [0, 7]], Toss: [[8, -4], [10, 6]], 'Read Option': [[1, 0], [1, 6]], 'QB Sneak': [[0, 3]],
};
const svg = (inner: string) => `<svg viewBox="-24 -18 48 27" aria-hidden="true"><path class="los" d="M-24 0H24"/>${inner}</svg>`;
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
    const from = (p.concept === 'QB Sneak' ? f['QB'] : f['RB'])!;
    paths = `<polyline class="one" points="${[from, ...RUN_PATHS[p.concept ?? '']!].map(([x, y]) => pt(x, y)).join(' ')}"/>`;
  }
  return svg(paths + LINEMEN + Object.values(f).map(([x, y]) => dot(x, y)).join(''));
}

const FRONTS: Record<string, [number, number]> = { '4-3': [4, 3], '3-4': [3, 4], Nickel: [4, 2], Dime: [4, 1], 'Goal Line D': [6, 3] };
/** The defence as the offence sees it: deep areas shaded, blitzers with an arrow to the quarterback. */
export function defArt(p: DefPlay): string {
  const [front, backers] = FRONTS[p.formation]!, at: Record<string, [number, number]> = {};
  const row = (n: number, gap: number, y: number) => Array.from({ length: n }, (_, i): [number, number] => [(i - (n - 1) / 2) * gap, y]);
  const line = row(front, front > 4 ? 2.4 : 3, 1.6), lb = row(backers, backers > 3 ? 5.2 : 5.5, 5);
  // outside men first, then inside, the way the slots are numbered
  const names = backers === 4 ? ['OLB1', 'ILB1', 'ILB2', 'OLB2'] : backers === 3 ? ['OLB1', 'ILB1', 'OLB2'] : ['ILB1', 'ILB2'];
  lb.forEach((q, i) => { at[names[i]!] = q; });
  const backs = 11 - front - backers;
  at['CB1'] = [-19, 6]; at['CB2'] = [19, 6];
  if (backs > 2) { at['FS'] = [6, 13]; at['SS'] = [-6, 12]; }
  if (backs > 4) at['CB3'] = [11, 5.5];
  if (backs > 5) at['CB4'] = [-11, 5.5];
  const deep = COVERAGES[p.coverage]!.deep, w = 46 / Math.max(1, deep);
  let extra = Array.from({ length: deep }, (_, i) => `<ellipse class="zone" cx="${(-23 + w * (i + 0.5)).toFixed(1)}" cy="-14.5" rx="${(w / 2 - 0.6).toFixed(1)}" ry="3"/>`).join('');
  for (const s of p.blitz) { const q = at[s]; if (q) extra += `<polyline class="one" points="${pt(q[0], q[1])} ${pt(q[0] * 0.35, -4)}"/>`; }
  return svg(extra + LINEMEN + [...line, ...Object.values(at)].map(([x, y]) => dot(x, y)).join(''));
}
const WORDS = ['no', 'one', 'two', 'three', 'four'];
const defNote = (p: DefPlay) => { const c = COVERAGES[p.coverage]!; return `${c.under === 'man' ? 'Man to man' : 'Zone'}, ${WORDS[c.deep]} deep${p.blitz.length ? `, ${p.blitz.length === 1 ? 'one blitzer' : `${WORDS[p.blitz.length] ?? p.blitz.length} blitzers`}` : ''}`; };
/** How far down the field the first read goes. */
const depth = (p: OffPlay) => Math.max(0, ...(ROUTES[p.routes?.[p.reads?.[0] ?? ''] ?? ''] ?? []).map(([, y]) => y));

type Item = { id: string; name: string; note: string; art: string; go: () => void; off?: boolean };
interface Page { name: string; items: () => Item[] }

export class CallSheet {
  private page = 0; private at = 0; private items: Item[] = []; private pages: Page[] = []; private shown = ''; private held = 0;
  private ask = ''; private ideas: { key: string; items: Item[] } = { key: '', items: [] };
  constructor(private host: HTMLElement, private match: () => Match, private picked: () => void) {
    host.innerHTML = '<div class="tabs" role="tablist"><span class="pages"></span><span class="how">L1 and R1 turn the page, ✕ chooses</span></div><div class="cards"></div>';
    host.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      if (b.dataset.page) { this.page = +b.dataset.page; this.at = 0; this.draw(); } else if (b.dataset.i) { this.at = +b.dataset.i; this.choose(); }
    });
  }
  show(on: boolean) { if (this.host.hidden === on) { this.host.hidden = !on; if (on) { this.shown = ''; this.fresh(); this.draw(); } } }

  private offItem = (p: OffPlay): Item => ({ id: p.id, name: p.name, note: p.formation, art: playArt(p), go: () => this.match().call(p) });
  private defItem = (p: DefPlay): Item => ({ id: p.id, name: p.name, note: defNote(p), art: defArt(p), go: () => this.match().defend(p) });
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
    if (m.ask === 'defence') {
      const some = (f: (p: DefPlay) => boolean) => () => DEF_PLAYS.filter(f).map(this.defItem), back = (p: DefPlay) => p.formation === 'Nickel' || p.formation === 'Dime';
      return [{ name: 'Coach', items: () => this.coach('def') }, { name: 'Base', items: some((p) => !back(p) && !p.blitz.length) }, { name: 'Pass', items: some((p) => back(p) && !p.blitz.length) },
        { name: 'Blitz', items: some((p) => p.blitz.length > 0) }, { name: 'Timeout', items: () => [timeout()] }];
    }
    const pages: Page[] = [{ name: 'Coach', items: () => this.coach('off') }, { name: 'Runs', items: () => OFF_PLAYS.filter((p) => p.kind === 'run').map(this.offItem) },
      { name: 'Short', items: () => OFF_PLAYS.filter((p) => p.kind === 'pass' && depth(p) <= 10).map(this.offItem) }, { name: 'Long', items: () => OFF_PLAYS.filter((p) => p.kind === 'pass' && depth(p) > 10).map(this.offItem) }];
    if (!m.goingForTwo) pages.push({ name: 'Special', items: () => [timeout(),
      this.sp('spike', 'Spike the ball', 'Stops the clock, costs a down', !m.canSpike), this.sp('field_goal', 'Field goal', m.canKick ? `${100 + RULES.FG_EXTRA_YARDS - s.ballOn} yards` : 'Too far away', !m.canKick),
      ...(m.mode === 'game' ? [this.sp('punt', 'Punt', 'Give it up, far away'), this.sp('kneel', 'Take a knee', 'Runs the clock, costs a down')] : [])] });
    return pages;
  }
  /** A new question starts on its first page; on fourth and long that is the kicking page. */
  private fresh() {
    const m = this.match(), key = `${m.ask}|${m.goingForTwo}`;
    this.pages = this.build(); this.page = 0;
    if (m.ask === 'offence' && m.mode === 'game' && !m.goingForTwo && m.state.down === 4 && m.state.distance > 1) this.page = this.pages.length - 1;
    this.ask = key; this.at = 0;
  }
  private draw() {
    this.pages = this.build(); this.page = Math.min(this.page, this.pages.length - 1);
    this.items = this.pages[this.page]!.items();
    if (this.items[this.at]?.off) this.at = Math.max(0, this.items.findIndex((i) => !i.off));
    const key = this.ask + this.page + '|' + this.items.map((i) => i.id + i.note + i.off).join(), cards = this.host.querySelector<HTMLElement>('.cards')!;
    if (key !== this.shown) {
      this.shown = key; cards.className = 'cards' + (this.items[0]!.art ? '' : ' plain');
      this.host.querySelector('.pages')!.innerHTML = this.pages.map((p, i) => `<button role="tab" data-page="${i}">${p.name}</button>`).join('');
      cards.innerHTML = this.items.map((it, i) => `<button data-i="${i}" ${it.off ? 'disabled' : ''}>${it.art}<b>${it.name}</b><small>${it.note}</small></button>`).join('');
    }
    this.host.querySelectorAll('[data-page]').forEach((b, i) => b.setAttribute('aria-selected', String(i === this.page)));
    cards.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === this.at); if (i === this.at) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  private choose() { const it = this.items[this.at]; if (it && !it.off) { it.go(); this.picked(); } }
  /** Controller: held directions repeat, so a long page is quick to cross. */
  update(p: PadState, now: number) {
    if (this.host.hidden) return;
    if (`${this.match().ask}|${this.match().goingForTwo}` !== this.ask) { this.fresh(); this.draw(); return; } // the press that got here must not also choose
    const turn = (p.pressed.r1 ? 1 : 0) - (p.pressed.l1 ? 1 : 0), many = this.pages.length;
    if (turn && many > 1) { this.page = (this.page + turn + many) % many; this.at = 0; this.draw(); }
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
