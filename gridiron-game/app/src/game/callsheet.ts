/** The sideline call sheet: a laminated card of plays, drawn from the playbook, picked with the stick, d-pad or a finger. */
import type { PadState } from '../input/types';
import { OFF_PLAYS, type OffPlay } from '../play';
import { LINE, OFF_FORMATIONS, ROUTES } from '../play/playbook';
import type { Drive, Special } from './drive';

const pt = (x: number, y: number) => `${x.toFixed(1)},${(-y).toFixed(1)}`;
const RUN_PATHS: Record<string, [number, number][]> = {
  'Inside Zone': [[0.8, 0], [1, 7]], 'Outside Zone': [[6, 0], [8, 7]], Power: [[2.4, 0], [3, 7]], Counter: [[-2, -4], [2.4, 0], [3, 7]],
  Draw: [[0, 0], [0, 7]], Toss: [[8, -4], [10, 6]], 'Read Option': [[1, 0], [1, 6]], 'QB Sneak': [[0, 3]],
};
/** Offence's right is screen-right. Routes mirror for receivers on the left, as in the playbook file. */
export function playArt(p: OffPlay): string {
  const f = OFF_FORMATIONS[p.formation]!, first = p.reads?.[0];
  const line = Object.values(LINE).map(([x, y]) => `<rect x="${x - 0.6}" y="${-y - 0.6}" width="1.2" height="1.2"/>`).join('');
  const men = Object.values(f).map(([x, y]) => `<circle cx="${x}" cy="${-y}" r=".85"/>`).join('');
  let paths = '';
  if (p.kind === 'pass') for (const [slot, route] of Object.entries(p.routes ?? {})) {
    const at = f[slot], r = ROUTES[route]; if (!at || !r?.length) continue;
    const m = at[0] < 0 ? -1 : 1;
    paths += `<polyline class="${slot === first ? 'one' : ''}" points="${[at, ...r.map(([x, y]) => [at[0] + x * m, Math.min(17, at[1] + y)] as [number, number])].map(([x, y]) => pt(x, y)).join(' ')}"/>`;
  } else {
    const from = (p.concept === 'QB Sneak' ? f['QB'] : f['RB'])!;
    paths = `<polyline class="one" points="${[from, ...RUN_PATHS[p.concept ?? '']!].map(([x, y]) => pt(x, y)).join(' ')}"/>`;
  }
  return `<svg viewBox="-24 -18 48 27" aria-hidden="true"><path class="los" d="M-24 0H24"/>${paths}${line}${men}</svg>`;
}

type Item = { id: string; name: string; note: string; art: string; go: () => void; off?: boolean };
const PAGES = ['Runs', 'Passes', 'Special'] as const;

export class CallSheet {
  private page = 1; private at = 0; private items: Item[] = []; private shown = ''; private held = 0;
  constructor(private host: HTMLElement, private drive: () => Drive, private picked: () => void) {
    host.innerHTML = `<div class="tabs" role="tablist">${PAGES.map((p, i) => `<button role="tab" data-page="${i}">${p}</button>`).join('')}<span class="how">L1 and R1 turn the page, ✕ calls the play</span></div><div class="cards"></div>`;
    host.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      if (b.dataset.page) { this.page = +b.dataset.page; this.at = 0; this.draw(); } else if (b.dataset.i) { this.at = +b.dataset.i; this.choose(); }
    });
  }
  show(on: boolean) { if (this.host.hidden === on) { this.host.hidden = !on; if (on) { this.shown = ''; this.draw(); } } }
  private build(): Item[] {
    const d = this.drive(), sp = (k: Special) => () => { d.special(k); this.picked(); };
    if (PAGES[this.page] === 'Special') return [
      { id: 'timeout', name: 'Timeout', note: d.mode === 'practice' ? 'Not needed in practice' : `${d.state.timeouts.home} left`, art: '', go: sp('timeout'), off: d.mode === 'practice' || d.state.timeouts.home < 1 },
      { id: 'spike', name: 'Spike the ball', note: 'Stops the clock, costs a down', art: '', go: sp('spike'), off: !d.canSpike },
      { id: 'kick', name: 'Field goal', note: d.canKick ? `${117 - d.state.ballOn} yards` : 'Too far away', art: '', go: sp('field_goal'), off: !d.canKick }];
    const kind = PAGES[this.page] === 'Runs' ? 'run' : 'pass';
    return OFF_PLAYS.filter((p) => p.kind === kind).map((p) => ({ id: p.id, name: p.name, note: p.formation, art: playArt(p), go: () => { d.call(p); this.picked(); } }));
  }
  private draw() {
    this.items = this.build(); const key = this.page + '|' + this.items.map((i) => i.id + i.note + i.off).join();
    const cards = this.host.querySelector<HTMLElement>('.cards')!;
    if (key !== this.shown) {
      this.shown = key; cards.className = 'cards' + (this.items[0]!.art ? '' : ' plain');
      cards.innerHTML = this.items.map((it, i) => `<button data-i="${i}" ${it.off ? 'disabled' : ''}>${it.art}<b>${it.name}</b><small>${it.note}</small></button>`).join('');
    }
    this.host.querySelectorAll('[data-page]').forEach((b, i) => b.setAttribute('aria-selected', String(i === this.page)));
    cards.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('sel', i === this.at); if (i === this.at) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  private choose() { const it = this.items[this.at]; if (it && !it.off) it.go(); }
  /** Controller: held directions repeat, so a long page is quick to cross. */
  update(p: PadState, now: number) {
    if (this.host.hidden) return;
    const turn = (p.pressed.r1 ? 1 : 0) - (p.pressed.l1 ? 1 : 0);
    if (turn) { this.page = (this.page + turn + PAGES.length) % PAGES.length; this.at = 0; this.draw(); }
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
