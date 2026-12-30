import { BUTTONS, type Button, type PadState } from '../input/types';

/** On-screen controller: a plain shape of our own. Lights up what is held and remembers what has worked. */
const AT: Record<Button, [x: number, y: number, r: number, label: string]> = {
  l2: [52, 18, 0, 'L2'], l1: [52, 42, 0, 'L1'], r2: [268, 18, 0, 'R2'], r1: [268, 42, 0, 'R1'],
  up: [52, 76, 11, '▲'], down: [52, 116, 11, '▼'], left: [32, 96, 11, '◀'], right: [72, 96, 11, '▶'],
  triangle: [268, 74, 12, '△'], cross: [268, 118, 12, '✕'], square: [246, 96, 12, '□'], circle: [290, 96, 12, '○'],
  share: [104, 72, 0, 'Share'], options: [216, 72, 0, 'Options'], l3: [112, 130, 23, 'L3'], r3: [208, 130, 23, 'R3'],
};
export interface PadView { update(p: PadState): void; seen(): { buttons: Button[]; missing: Button[]; sticks: string[]; count: number } }

export function createPadView(host: HTMLElement): PadView {
  const shape = (b: Button) => { const [x, y, r, t] = AT[b]; const w = t.length > 2 ? 46 : 58;
    return (r ? `<circle class="b" id="b-${b}" cx="${x}" cy="${y}" r="${r}"/>` : `<rect class="b" id="b-${b}" x="${x - w / 2}" y="${y - 10}" width="${w}" height="20" rx="6"/>`) + `<text id="t-${b}" x="${x}" y="${y}">${t}</text>`; };
  host.innerHTML = `<svg viewBox="0 0 320 170" role="img" aria-label="Controller buttons"><path d="M28 54H292Q312 54 314 84L318 140Q318 168 298 166 284 164 270 146H50Q36 164 22 166 2 168 2 140L6 84Q8 54 28 54Z" fill="#ffffff0d"/>${BUTTONS.map(shape).join('')}</svg>`;
  const el = Object.fromEntries(BUTTONS.map(b => [b, [host.querySelector('#b-' + b)!, host.querySelector('#t-' + b)!]])) as unknown as Record<Button, [SVGElement, SVGElement]>;
  const got = new Set<Button>(), sticks = { left: false, right: false };
  return {
    update(p) {
      const live = p.source !== 'none';
      for (const b of BUTTONS) {
        const on = live && p.held[b];
        if (on && p.source === 'gamepad') got.add(b);
        el[b][0].classList.toggle('on', on); el[b][0].classList.toggle('seen', got.has(b));
      }
      for (const [k, s] of [['l3', p.left], ['r3', p.right]] as const) {
        const t = `translate(${(s.x * 9).toFixed(1)} ${(s.y * 9).toFixed(1)})`;
        el[k][0].setAttribute('transform', t); el[k][1].setAttribute('transform', t);
      }
      if (p.source === 'gamepad') { if (Math.hypot(p.left.x, p.left.y) > .9) sticks.left = true; if (Math.hypot(p.right.x, p.right.y) > .9) sticks.right = true; }
    },
    seen() {
      const s = [...(sticks.left ? ['left'] : []), ...(sticks.right ? ['right'] : [])];
      return { buttons: BUTTONS.filter(b => got.has(b)), missing: BUTTONS.filter(b => !got.has(b)), sticks: s, count: got.size + s.length };
    },
  };
}
