import { BUTTONS, type Button, type Input, type PadState, type Stick } from './types';

/** Radial dead zone on the raw stick length, and the raw length that gives full deflection. */
const DEAD_ZONE = 0.12;
const FULL_DEFLECTION = 0.95;
/** Trigger hysteresis: a trigger becomes held above ON, and is released only below OFF. */
const TRIGGER_ON = 0.35;
const TRIGGER_OFF = 0.25;
/** A pad needs at least this many buttons to be used (filters out keyboards, wheels and the like). */
const MIN_BUTTONS = 4;

/** W3C "standard" gamepad mapping: button index for each named button. */
const PAD_INDEX: Record<Button, number> = {
  cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7,
  share: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15,
};

/** Keyboard fallback. Keys are normalised: single letters are lower-cased, others use KeyboardEvent.key. */
const KEY_BUTTON: Record<string, Button> = {
  ' ': 'cross', e: 'circle', q: 'square', f: 'triangle', '1': 'l1', '2': 'r1',
  c: 'share', Shift: 'r2', Control: 'l2', Escape: 'options',
};
const LEFT_STICK_KEYS = new Set(['w', 'a', 's', 'd']);
const RIGHT_STICK_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const USED_KEYS = new Set<string>([...Object.keys(KEY_BUTTON), ...LEFT_STICK_KEYS, ...RIGHT_STICK_KEYS]);

const TRIGGERS = ['l2', 'r2'] as const;

function emptyButtons<T>(value: T): Record<Button, T> {
  const out = {} as Record<Button, T>;
  for (const b of BUTTONS) out[b] = value;
  return out;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function finite(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

/** Radial dead zone: zero inside 0.12, rescaled so output starts at 0 and reaches length 1 at raw 0.95. Direction kept. */
export function radialStick(x: number, y: number): Stick {
  const r = Math.hypot(x, y);
  if (!(r > DEAD_ZONE)) return { x: 0, y: 0 };
  const len = Math.min(1, (r - DEAD_ZONE) / (FULL_DEFLECTION - DEAD_ZONE));
  const k = len / r;
  return { x: x * k, y: y * k };
}

function keyName(e: KeyboardEvent): string {
  const k = e.key ?? '';
  return k.length === 1 ? k.toLowerCase() : k;
}

function isTextField(el: unknown): boolean {
  if (!el || typeof el !== 'object') return false;
  const node = el as { tagName?: string; isContentEditable?: boolean };
  const tag = (node.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || node.isContentEditable === true;
}

function readPads(target: Window): (Gamepad | null)[] {
  try {
    const nav = (target as { navigator?: Navigator }).navigator ?? (globalThis as { navigator?: Navigator }).navigator;
    const list = nav?.getGamepads?.();
    return list ? Array.from(list) : [];
  } catch {
    return [];
  }
}

function usablePad(p: Gamepad | null | undefined): p is Gamepad {
  return !!p && !!p.connected && (p.buttons?.length ?? 0) >= MIN_BUTTONS;
}

/**
 * Creates the input reader. Call poll(nowMs) once per frame; the game reads only the returned PadState.
 * A connected gamepad (the first with at least 4 buttons, kept until it disconnects) wins over the keyboard.
 */
export function createInput(target: Window): Input {
  const keys = new Set<string>();
  let padIndex: number | null = null;
  let hadPad = false;
  let prevHeld = emptyButtons(false);
  const pressAt: Partial<Record<Button, number>> = {};

  const onKeyDown = (e: KeyboardEvent) => {
    const name = keyName(e);
    if (!USED_KEYS.has(name)) return;
    if (isTextField(e.target) || isTextField(target.document?.activeElement)) return;
    keys.add(name);
    e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const name = keyName(e);
    keys.delete(name);
    if (!USED_KEYS.has(name)) return;
    if (isTextField(e.target) || isTextField(target.document?.activeElement)) return;
    e.preventDefault();
  };
  const onBlur = () => keys.clear();

  target.addEventListener('keydown', onKeyDown as EventListener);
  target.addEventListener('keyup', onKeyUp as EventListener);
  target.addEventListener('blur', onBlur);

  function findPad(): Gamepad | null {
    const pads = readPads(target);
    if (padIndex !== null) {
      const kept = pads[padIndex];
      if (usablePad(kept)) return kept;
      padIndex = null;
    }
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (usablePad(p)) {
        padIndex = i;
        return p;
      }
    }
    return null;
  }

  function readGamepad(pad: Gamepad): { held: Record<Button, boolean>; values: Record<'l2' | 'r2', number>; left: Stick; right: Stick } {
    const held = emptyButtons(false);
    const values = { l2: 0, r2: 0 };
    for (const b of BUTTONS) {
      if ((TRIGGERS as readonly string[]).includes(b)) continue;
      held[b] = !!pad.buttons?.[PAD_INDEX[b]]?.pressed;
    }
    for (const t of TRIGGERS) {
      const btn = pad.buttons?.[PAD_INDEX[t]];
      const raw = btn ? (typeof btn.value === 'number' && Number.isFinite(btn.value) ? btn.value : btn.pressed ? 1 : 0) : 0;
      const v = clamp01(raw);
      values[t] = v;
      held[t] = prevHeld[t] ? v >= TRIGGER_OFF : v > TRIGGER_ON;
    }
    const axes = pad.axes ?? [];
    return {
      held,
      values,
      left: radialStick(finite(axes[0]), finite(axes[1])),
      right: radialStick(finite(axes[2]), finite(axes[3])),
    };
  }

  function readKeyboard(): { held: Record<Button, boolean>; values: Record<'l2' | 'r2', number>; left: Stick; right: Stick } {
    const held = emptyButtons(false);
    for (const name of keys) {
      const b = KEY_BUTTON[name];
      if (b) held[b] = true;
    }
    const values = { l2: held.l2 ? 1 : 0, r2: held.r2 ? 1 : 0 };
    const stick = (up: string, down: string, left: string, right: string): Stick => {
      let x = (keys.has(right) ? 1 : 0) - (keys.has(left) ? 1 : 0);
      let y = (keys.has(down) ? 1 : 0) - (keys.has(up) ? 1 : 0);
      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      return { x, y };
    };
    return {
      held,
      values,
      left: stick('w', 's', 'a', 'd'),
      right: stick('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'),
    };
  }

  return {
    poll(nowMs: number): PadState {
      const pad = findPad();
      const lost = hadPad && !pad;
      hadPad = !!pad;
      const source = pad ? readGamepad(pad) : readKeyboard();

      const held = source.held;
      const pressed = emptyButtons(false);
      const released = emptyButtons(false);
      const heldMs = emptyButtons(0);

      for (const b of BUTTONS) {
        const down = held[b];
        const was = prevHeld[b];
        pressed[b] = down && !was;
        released[b] = !down && was && !lost;
        if (lost && !down) delete pressAt[b];
        if (pressed[b]) {
          pressAt[b] = nowMs;
          heldMs[b] = 0;
        } else if (down) {
          heldMs[b] = nowMs - (pressAt[b] ?? nowMs);
        } else if (released[b]) {
          heldMs[b] = nowMs - (pressAt[b] ?? nowMs);
          delete pressAt[b];
        }
      }
      prevHeld = { ...held };

      return {
        connected: !!pad,
        source: pad ? 'gamepad' : 'keyboard',
        id: pad ? pad.id ?? '' : 'keyboard',
        mapping: pad ? pad.mapping ?? '' : 'keyboard',
        left: source.left,
        right: source.right,
        l2: source.values.l2,
        r2: source.values.r2,
        held,
        pressed,
        released,
        lost,
        heldMs,
      };
    },

    dispose(): void {
      target.removeEventListener('keydown', onKeyDown as EventListener);
      target.removeEventListener('keyup', onKeyUp as EventListener);
      target.removeEventListener('blur', onBlur);
      keys.clear();
      padIndex = null;
      prevHeld = emptyButtons(false);
      for (const k of Object.keys(pressAt)) delete pressAt[k as Button];
    },
  };
}
