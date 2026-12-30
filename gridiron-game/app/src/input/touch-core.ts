/**
 * Touch-screen controls, logic only (no DOM), so it runs in Node tests.
 * touch.ts draws the elements and forwards pointer events here.
 */
import { BUTTONS, type Button, type PadState, type Stick } from './types';
import { BUTTON_NAMES } from './names';
import type { TouchMode } from './touch';

/** Floating stick: full travel in px, and a small dead zone in px. */
export const STICK_TRAVEL = 60;
export const STICK_DEAD_ZONE = 6;
/** Left stick is claimed when the thumb lands in the left share of the host. */
export const STICK_EDGE_SHARE = 0.45;
/** In pass, run, defence and receive modes, the stick at this length or more also holds sprint (r2). Not in kick. */
export const SPRINT_LEVEL = 0.92;
/** Juke: a horizontal swipe of this many px sets right stick x for JUKE_HOLD_MS. */
export const JUKE_SWIPE_PX = 24;
export const JUKE_HOLD_MS = 150;
/** Gap between neighbouring button edges. */
export const BUTTON_GAP = 12;
const MARGIN = 12;
const HIT_SLOP = 4;
const ROW_STEP = Math.sqrt(3) / 2;
const MAX_RECEIVERS = 5;
const SPRINT_MODES: ReadonlySet<TouchMode> = new Set<TouchMode>(['pass', 'run', 'defence', 'receive']);

export interface Insets { top: number; right: number; bottom: number; left: number }
export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export type SlotButton = Button | 'juke';
export interface SlotDef { button: SlotButton; label: string; big: boolean }
export interface Slot extends SlotDef { cx: number; cy: number; d: number }

function clampReceivers(n: number | undefined): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return MAX_RECEIVERS;
  return Math.max(1, Math.min(MAX_RECEIVERS, Math.floor(n)));
}

/** Which buttons a mode shows, in order. */
export function slotDefs(mode: TouchMode, receivers?: number): SlotDef[] {
  if (mode === 'presnap') return [{ button: 'cross', label: 'Snap', big: true }, { button: 'square', label: 'Flip', big: false }];
  if (mode === 'align') return [{ button: 'circle', label: 'Switch', big: false }, { button: 'square', label: 'Flip', big: false }];
  if (mode === 'pass') {
    const order: Button[] = ['cross', 'circle', 'square', 'triangle', 'r1'];
    const n = clampReceivers(receivers);
    const defs: SlotDef[] = order.slice(0, n).map((b) => ({ button: b, label: BUTTON_NAMES[b].symbol, big: false }));
    defs.push({ button: 'r3', label: 'Throw away', big: false });
    return defs;
  }
  if (mode === 'run') {
    return [
      { button: 'cross', label: 'Dive', big: false },
      { button: 'circle', label: 'Spin', big: false },
      { button: 'square', label: 'Stiff arm', big: false },
      { button: 'triangle', label: 'Hurdle', big: false },
      { button: 'juke', label: 'Juke', big: false },
    ];
  }
  if (mode === 'defence') {
    return [
      { button: 'circle', label: 'Switch', big: false },
      { button: 'square', label: 'Dive', big: true },
      { button: 'cross', label: 'Tackle', big: false },
      { button: 'triangle', label: 'Swat', big: false },
    ];
  }
  if (mode === 'kick') return [{ button: 'cross', label: 'Kick', big: true }];
  if (mode === 'receive') return [{ button: 'triangle', label: 'Fair catch', big: true }];
  return [];
}

/** Round button diameter for a screen: at least 60 px, at most 76 px, about a fifth of the short side. */
export function touchSize(w: number, h: number): number {
  return Math.round(Math.max(60, Math.min(76, Math.min(w, h) * 0.19)));
}

/**
 * Places the buttons of a mode. A large button (if any) sits in the bottom-right corner. Ordinary buttons sit on
 * a hexagonal grid anchored at the corner (or just left of the large button), nearest the thumb first. Neighbours
 * on that grid are exactly one pitch apart, so they never overlap, and grid cells that would touch the large
 * button are skipped.
 */
export function layoutSlots(mode: TouchMode, receivers: number, w: number, h: number, insets: Insets = NO_INSETS): Slot[] {
  const defs = slotDefs(mode, receivers);
  if (defs.length === 0 || !(w > 0) || !(h > 0)) return [];
  const d = touchSize(w, h);
  const pitch = d + BUTTON_GAP;
  const out: Slot[] = [];
  const rightEdge = w - insets.right - MARGIN;
  const bottomEdge = h - insets.bottom - MARGIN;

  let rest = defs;
  const big = defs.find((s) => s.big);
  let bigX = 0;
  let bigY = 0;
  let bigR = 0;
  if (big) {
    const bd = Math.round(d * 1.6);
    bigX = rightEdge - bd / 2;
    bigY = bottomEdge - bd / 2;
    bigR = bd / 2;
    out.push({ ...big, cx: bigX, cy: bigY, d: bd });
    rest = defs.filter((s) => !s.big);
  }
  if (rest.length === 0) return out;

  const ax = big ? bigX - (bigR + d / 2 + BUTTON_GAP) : rightEdge - d / 2;
  const ay = big ? bigY : bottomEdge - d / 2;
  const cands: { x: number; y: number; k: number }[] = [];
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 12; c++) {
      const x = ax - c * pitch - (r % 2 ? pitch / 2 : 0);
      const y = ay - r * pitch * ROW_STEP;
      if (x - d / 2 < insets.left + 2 || x + d / 2 > w - insets.right - 2) continue;
      if (y - d / 2 < insets.top + 2 || y + d / 2 > h - insets.bottom - 2) continue;
      if (big && Math.hypot(x - bigX, y - bigY) < bigR + d / 2 + BUTTON_GAP - 0.5) continue;
      cands.push({ x, y, k: Math.hypot(x - ax, y - ay) });
    }
  }
  cands.sort((a, b) => a.k - b.k);
  rest.forEach((s, i) => {
    const c = cands[i];
    if (c) out.push({ ...s, cx: c.x, cy: c.y, d });
  });
  return out;
}

/** Stick vector from the raw finger offset: dead zone, then length 0..1 at full travel. */
export function stickVector(dx: number, dy: number, out: Stick): Stick {
  const d = Math.hypot(dx, dy);
  if (!(d > STICK_DEAD_ZONE)) {
    out.x = 0;
    out.y = 0;
    return out;
  }
  const len = Math.min(1, (d - STICK_DEAD_ZONE) / (STICK_TRAVEL - STICK_DEAD_ZONE));
  const k = len / d;
  out.x = dx * k;
  out.y = dy * k;
  return out;
}

interface SlotPtr { kind: 'slot'; epoch: number; index: number; btn: Button }
interface JukePtr { kind: 'juke'; epoch: number; index: number; sx: number }
interface StickPtr { kind: 'stick'; ox: number; oy: number; x: number; y: number }
type Ptr = SlotPtr | JukePtr | StickPtr;

export interface TouchView {
  /** Shown at all: touched at least once, no gamepad, mode is not hidden. */
  on: boolean;
  slots: Slot[];
  pressed: boolean[];
  stick: { on: boolean; ox: number; oy: number; kx: number; ky: number };
  juke: boolean;
}

function record<T>(v: T): Record<Button, T> {
  const o = {} as Record<Button, T>;
  for (const b of BUTTONS) o[b] = v;
  return o;
}

/**
 * The touch state machine. Pointer ids come from the DOM; times are milliseconds.
 * Rules: a mode change, a cancel or a window blur ends the touches silently (no `released`); a press
 * and release inside one frame still show as one tap; a connected gamepad wins and touch goes quiet.
 */
export class TouchCore {
  mode: TouchMode = 'hidden';
  receivers = MAX_RECEIVERS;
  touched = false;
  dirty = true;

  private w = 0;
  private h = 0;
  private insets: Insets = NO_INSETS;
  private slots: Slot[] = [];
  private epoch = 0;
  private ptrs = new Map<number, Ptr>();
  private padOn = false;
  private lastNow = 0;
  private lastHeld = record(false);
  private heldNow = record(false);
  private pendPress = record(false);
  private pendRel = record(false);
  private pressAt = record(0);
  private relAt = record(0);
  private juke = { dir: 0 as -1 | 0 | 1, until: 0 };
  private leftBuf: Stick = { x: 0, y: 0 };
  private rightBuf: Stick = { x: 0, y: 0 };
  private stickBuf: Stick = { x: 0, y: 0 };
  private out: PadState = {
    connected: false, source: 'none', id: '', mapping: '', left: { x: 0, y: 0 }, right: { x: 0, y: 0 },
    l2: 0, r2: 0, held: record(false), pressed: record(false), released: record(false), lost: false, heldMs: record(0),
  };

  setLayout(w: number, h: number, insets: Insets = NO_INSETS): void {
    const same = w === this.w && h === this.h && insets.top === this.insets.top && insets.right === this.insets.right
      && insets.bottom === this.insets.bottom && insets.left === this.insets.left;
    if (same) return;
    this.w = w;
    this.h = h;
    this.insets = { ...insets };
    this.slots = layoutSlots(this.mode, this.receivers, w, h, this.insets);
    this.dirty = true;
  }

  setMode(mode: TouchMode, receivers?: number): void {
    const r = receivers === undefined ? this.receivers : clampReceivers(receivers);
    if (mode === this.mode && r === this.receivers) return;
    this.mode = mode;
    this.receivers = r;
    this.epoch++;
    this.juke.until = 0;
    this.slots = layoutSlots(mode, r, this.w, this.h, this.insets);
    this.silentSync();
    this.dirty = true;
  }

  /** A finger landed somewhere on the page, perhaps on a menu: this player uses touch. */
  wake(): void { if (!this.touched) { this.touched = true; this.dirty = true; } }

  pointerDown(id: number, x: number, y: number, now: number): boolean {
    this.lastNow = now;
    this.touched = true;
    this.dirty = true;
    if (this.padOn || this.mode === 'hidden' || this.ptrs.has(id)) return false;
    const hit = this.hitSlot(x, y);
    if (hit >= 0) {
      const s = this.slots[hit];
      if (!s) return false;
      if (s.button === 'juke') {
        this.ptrs.set(id, { kind: 'juke', epoch: this.epoch, index: hit, sx: x });
      } else {
        this.ptrs.set(id, { kind: 'slot', epoch: this.epoch, index: hit, btn: s.button });
        this.pendPress[s.button] = true;
        this.pressAt[s.button] = now;
      }
      return true;
    }
    if (x < STICK_EDGE_SHARE * this.w && !this.stickPtr()) {
      this.ptrs.set(id, { kind: 'stick', ox: x, oy: y, x, y });
      return true;
    }
    return false;
  }

  pointerMove(id: number, x: number, y: number, now: number): void {
    this.lastNow = now;
    const p = this.ptrs.get(id);
    if (!p) return;
    if (p.kind === 'stick') {
      p.x = x;
      p.y = y;
      this.dirty = true;
    } else if (p.kind === 'juke' && p.epoch === this.epoch) {
      const dx = x - p.sx;
      if (Math.abs(dx) >= JUKE_SWIPE_PX) {
        this.juke.dir = dx > 0 ? 1 : -1;
        this.juke.until = now + JUKE_HOLD_MS;
        p.sx = x;
        this.dirty = true;
      }
    }
  }

  /** A finger lifted normally: the button is released (heard by the game on the next apply). */
  pointerUp(id: number, now: number): void {
    this.lastNow = now;
    const p = this.ptrs.get(id);
    if (!p) return;
    this.ptrs.delete(id);
    if (p.kind === 'slot' && p.epoch === this.epoch) {
      this.pendRel[p.btn] = true;
      this.relAt[p.btn] = now;
    }
    this.dirty = true;
  }

  /** pointercancel: the touch is dropped without a `released`. */
  pointerCancel(id: number): void {
    if (!this.ptrs.delete(id)) return;
    this.silentSync();
    this.dirty = true;
  }

  /** Drops every touch without a `released` (window blur, gamepad takes over). */
  cancelAll(): void {
    this.ptrs.clear();
    this.juke.until = 0;
    this.silentSync();
    this.dirty = true;
  }

  apply(p: PadState, nowMs: number): PadState {
    this.lastNow = nowMs;
    if (p.source === 'gamepad') {
      if (!this.padOn) {
        this.padOn = true;
        this.cancelAll();
      }
      return p;
    }
    this.padOn = false;
    this.computeHeld();
    const out = this.out;
    for (const b of BUTTONS) {
      const th = this.heldNow[b];
      const was = this.lastHeld[b];
      const tp = this.pendPress[b] || (th && !was);
      const tr = !th && (was || this.pendRel[b]);
      if (tp && !this.pendPress[b]) this.pressAt[b] = nowMs;
      if (tr && !this.pendRel[b]) this.relAt[b] = nowMs;
      out.held[b] = th || p.held[b];
      out.pressed[b] = tp || p.pressed[b];
      out.released[b] = tr || p.released[b];
      if (th) out.heldMs[b] = nowMs - this.pressAt[b];
      else if (tr) out.heldMs[b] = this.relAt[b] - this.pressAt[b];
      else out.heldMs[b] = p.heldMs[b];
      this.lastHeld[b] = th;
      this.pendPress[b] = false;
      this.pendRel[b] = false;
    }
    out.r2 = this.heldNow.r2 ? 1 : p.r2;
    out.l2 = p.l2;

    const sp = this.stickPtr();
    if (sp) {
      stickVector(sp.x - sp.ox, sp.y - sp.oy, this.leftBuf);
      out.left = this.leftBuf;
    } else {
      this.leftBuf.x = p.left.x;
      this.leftBuf.y = p.left.y;
      out.left = this.leftBuf;
    }
    if (this.juke.until > 0 && nowMs < this.juke.until) {
      this.rightBuf.x = this.juke.dir;
      this.rightBuf.y = 0;
    } else {
      this.rightBuf.x = p.right.x;
      this.rightBuf.y = p.right.y;
    }
    out.right = this.rightBuf;

    out.connected = p.connected;
    out.source = p.source;
    out.id = p.id;
    out.mapping = p.mapping;
    out.lost = p.lost;
    if (this.juke.until > 0) {
      this.dirty = true;
      if (nowMs >= this.juke.until) this.juke.until = 0;
    }
    return out;
  }

  /** What the DOM should draw. Call takeDirty first to skip unchanged frames. */
  takeDirty(): boolean {
    const d = this.dirty;
    this.dirty = false;
    return d;
  }

  view(): TouchView {
    const pressed: boolean[] = this.slots.map(() => false);
    let stickOn = false;
    let ox = 0;
    let oy = 0;
    let kx = 0;
    let ky = 0;
    for (const p of this.ptrs.values()) {
      if (p.kind === 'slot' && p.epoch === this.epoch) pressed[p.index] = true;
      else if (p.kind === 'juke' && p.epoch === this.epoch) pressed[p.index] = this.juke.until > 0;
      else if (p.kind === 'stick') {
        stickOn = true;
        ox = p.ox;
        oy = p.oy;
        kx = clamp(p.x - p.ox, -STICK_TRAVEL, STICK_TRAVEL);
        ky = clamp(p.y - p.oy, -STICK_TRAVEL, STICK_TRAVEL);
      }
    }
    return {
      on: this.touched && !this.padOn && this.mode !== 'hidden',
      slots: this.slots,
      pressed,
      stick: { on: stickOn, ox, oy, kx, ky },
      juke: this.juke.until > 0 && this.lastNow < this.juke.until,
    };
  }

  private stickPtr(): StickPtr | undefined {
    for (const p of this.ptrs.values()) if (p.kind === 'stick') return p;
    return undefined;
  }

  private hitSlot(x: number, y: number): number {
    let best = -1;
    let bestD = Infinity;
    this.slots.forEach((s, i) => {
      const dd = Math.hypot(x - s.cx, y - s.cy);
      if (dd <= s.d / 2 + HIT_SLOP && dd < bestD) {
        best = i;
        bestD = dd;
      }
    });
    return best;
  }

  private computeHeld(): void {
    for (const b of BUTTONS) this.heldNow[b] = false;
    for (const p of this.ptrs.values()) {
      if (p.kind === 'slot' && p.epoch === this.epoch) this.heldNow[p.btn] = true;
    }
    if (this.sprintOn()) this.heldNow.r2 = true;
  }

  private sprintOn(): boolean {
    if (!SPRINT_MODES.has(this.mode)) return false;
    const sp = this.stickPtr();
    if (!sp) return false;
    const v = stickVector(sp.x - sp.ox, sp.y - sp.oy, this.stickBuf);
    return Math.hypot(v.x, v.y) >= SPRINT_LEVEL;
  }

  /** Ends touches with no event: anything no longer held is quietly marked up. */
  private silentSync(): void {
    this.computeHeld();
    for (const b of BUTTONS) {
      if (this.heldNow[b]) continue;
      this.lastHeld[b] = false;
      this.pendPress[b] = false;
      this.pendRel[b] = false;
    }
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
