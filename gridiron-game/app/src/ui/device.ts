/** What we need to know about the player's device, in words they can paste back. */
import { BUTTONS, type PadState } from '../input/types';

let padEvents = 0;
if (typeof addEventListener === 'function') addEventListener('gamepadconnected', () => { padEvents++; });
/** Tells "no controller paired" apart from "this app does not let pages see controllers". */
export function padAccess(): string {
  if (typeof navigator.getGamepads !== 'function') return 'not offered by this browser';
  const policy = (document as { featurePolicy?: { allowsFeature(f: string): boolean } }).featurePolicy;
  if (policy && !policy.allowsFeature('gamepad')) return 'blocked by the app showing this page';
  try { return `allowed, ${[...navigator.getGamepads()].filter(Boolean).length} found, ${padEvents} connected so far, page ${document.hasFocus() ? 'has' : 'does not have'} focus`; }
  catch (e) { return `blocked: ${(e as Error).name}`; }
}
/** Apps with a built-in browser (the Claude app is one) often keep controllers from pages; Safari and other real browsers pass them on. */
export const inApp = navigator.maxTouchPoints > 1 && !/Safari\/|CriOS|FxiOS/.test(navigator.userAgent);
export const pageUrl = import.meta.env.VITE_PAGE_URL as string | undefined; // set when building for a host, so the link can be copied
export const device = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iPad' : 'other';
export const openedAs = () => matchMedia('(display-mode: standalone)').matches ? 'Home Screen app' : inApp ? 'inside an app (not Safari)' : self !== top ? 'inside Claude' : 'browser tab';

/** Watches real play: which controller inputs arrived, and how fast the picture ran while a play was live. */
export class PlayLog {
  private modes = new Set<string>(); private seen = new Set<string>(); private padId = ''; private touch = false; private frames: number[] = []; plays = 0;
  constructor() { addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.touch = true; }, true); }
  mode(m: string) { this.modes.add(m); }
  input(p: PadState) {
    if (p.source !== 'gamepad') return;
    if (p.id) this.padId = p.id;
    for (const b of BUTTONS) if (p.held[b]) this.seen.add(b);
    if (Math.hypot(p.left.x, p.left.y) > 0.8) this.seen.add('left stick');
    if (Math.hypot(p.right.x, p.right.y) > 0.8) this.seen.add('right stick');
  }
  /** Only frames of live football count; a tab switch is not a slow frame. Keeps about the last two minutes. */
  frame(sec: number) { if (sec < 1) { this.frames.push(sec); if (this.frames.length > 7200) this.frames.shift(); } }
  speed(): string {
    const n = this.frames.length; if (n < 120) return 'not enough play yet';
    const worst = [...this.frames].sort((a, b) => b - a).slice(0, Math.max(1, Math.floor(n / 100))), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    return `average ${(n / sum(this.frames)).toFixed(1)}, slowest 1% ${(worst.length / sum(worst)).toFixed(1)} frames a second over ${Math.round(sum(this.frames))} s of play`;
  }
  report(screen: string): string {
    const all = [...BUTTONS, 'left stick', 'right stick'] as string[], missing = all.filter((b) => !this.seen.has(b));
    return ['Gridline stage 4 results', `Device: ${device()}`, `Controller: ${this.padId || 'none seen'}`, `Controller access: ${padAccess()}`, `Used: ${all.length - missing.length} of ${all.length}`, `Not used yet: ${missing.join(', ') || 'nothing'}`,
      `Touch used: ${this.touch ? 'yes' : 'no'}`, `Plays run: ${this.plays}`, `Played: ${[...this.modes].join(', ') || 'nothing yet'}`, `Speed: ${this.speed()}`, `Screen: ${screen}`, `Opened as: ${openedAs()}`, `Browser: ${navigator.userAgent}`].join('\n');
  }
}
