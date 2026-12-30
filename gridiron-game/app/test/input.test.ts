import { describe, it, expect, vi } from 'vitest';
import { createInput, radialStick } from '../src/input/index';
import { BUTTONS, type Button } from '../src/input/types';
import { BUTTON_NAMES } from '../src/input/names';

type Listener = (e: unknown) => void;

interface FakePad {
  id: string;
  mapping: string;
  connected: boolean;
  buttons: { pressed: boolean; value: number }[];
  axes: number[];
}

function makePad(nButtons = 16, mapping = 'standard'): FakePad {
  return {
    id: 'Fake Pad (Vendor 054c)',
    mapping,
    connected: true,
    buttons: Array.from({ length: nButtons }, () => ({ pressed: false, value: 0 })),
    axes: [0, 0, 0, 0],
  };
}

function fakeWindow(pads: (FakePad | null)[] = []) {
  const listeners = new Map<string, Set<Listener>>();
  const state = { pads, throws: false, missing: false, activeElement: null as unknown };
  const win = {
    navigator: {
      getGamepads: () => {
        if (state.throws) throw new Error('blocked');
        if (state.missing) return undefined;
        return state.pads;
      },
    },
    document: { get activeElement() { return state.activeElement; } },
    addEventListener(type: string, fn: Listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: Listener) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type: string, ev: unknown) {
      for (const fn of listeners.get(type) ?? []) fn(ev);
    },
    listenerCount(type: string) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  return { win, state, asWindow: win as unknown as Window & typeof win };
}

function key(k: string, target: unknown = null) {
  return { key: k, target, preventDefault: vi.fn() };
}

function setPad(pad: FakePad, btn: number, pressed: boolean, value?: number) {
  pad.buttons[btn] = { pressed, value: value ?? (pressed ? 1 : 0) };
}

describe('gamepad mapping', () => {
  it('maps every standard button index to its name', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    const indexOf: Record<string, number> = {
      cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7,
      share: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15,
    };
    for (const b of BUTTONS) {
      // reset
      pad.buttons.forEach((x) => { x.pressed = false; x.value = 0; });
      input.poll(0);
      const idx = indexOf[b]!;
      setPad(pad, idx, true);
      const s = input.poll(10);
      for (const other of BUTTONS) {
        if (other === b) continue;
        expect(s.held[other], `${other} should not be held when ${b} (index ${idx}) is`).toBe(false);
      }
      // triggers use the value with hysteresis, so a pressed flag of 1 gives 1
      expect(s.held[b], `${b} held`).toBe(true);
      input.poll(20);
    }
  });

  it('reports the mapping string as given and missing buttons read as not held', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad(6, 'vendor-odd');
    state.pads = [pad];
    const s = createInput(asWindow).poll(0);
    expect(s.source).toBe('gamepad');
    expect(s.connected).toBe(true);
    expect(s.mapping).toBe('vendor-odd');
    expect(s.id).toBe('Fake Pad (Vendor 054c)');
    expect(s.held.r3).toBe(false);
    expect(s.held.right).toBe(false);
    expect(s.held.cross).toBe(false);
  });

  it('uses the first pad with at least 4 buttons and keeps it', () => {
    const { asWindow, state } = fakeWindow();
    const tiny = makePad(2);
    const first = makePad(16);
    const second = makePad(16);
    second.id = 'second';
    state.pads = [null, tiny, first, second];
    const input = createInput(asWindow);
    expect(input.poll(0).id).toBe('Fake Pad (Vendor 054c)');
    // a new pad appearing earlier in the list does not steal the controller
    const intruder = makePad(16);
    intruder.id = 'intruder';
    state.pads = [intruder, null, first, second];
    expect(input.poll(16).id).toBe('Fake Pad (Vendor 054c)');
  });

  it('switches to another pad only after the chosen one disconnects', () => {
    const { asWindow, state } = fakeWindow();
    const a = makePad(16);
    const b = makePad(16);
    b.id = 'pad B';
    state.pads = [a, b];
    const input = createInput(asWindow);
    expect(input.poll(0).id).toBe('Fake Pad (Vendor 054c)');
    state.pads = [null, b];
    const s = input.poll(16);
    expect(s.id).toBe('pad B');
    expect(s.connected).toBe(true);
  });

  it('uses the browser stick axes: 0,1 left and 2,3 right, with y positive down', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    pad.axes = [0.6, -0.8, 0, 0];
    const s = input.poll(0);
    // raw length 1.0 is past full deflection, so the direction is kept and length is 1
    expect(s.left.x).toBeCloseTo(0.6, 5);
    expect(s.left.y).toBeCloseTo(-0.8, 5);
    expect(s.left.y).toBeLessThan(0);
    expect(s.right).toEqual({ x: 0, y: 0 });
    pad.axes = [0, 0, 0, 1];
    const r = input.poll(16).right;
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeGreaterThan(0.9);
  });
});

describe('radial dead zone', () => {
  it('is zero inside the dead zone', () => {
    expect(radialStick(0.1, 0.05)).toEqual({ x: 0, y: 0 });
    expect(radialStick(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('starts at 0 just outside the dead zone and reaches length 1 at raw 0.95', () => {
    const just = radialStick(0.1201, 0);
    expect(Math.hypot(just.x, just.y)).toBeLessThan(0.01);
    const full = radialStick(0.95, 0);
    expect(full.x).toBeCloseTo(1, 6);
    expect(full.y).toBeCloseTo(0, 6);
  });

  it('keeps diagonal direction and clamps to length 1', () => {
    const d = radialStick(0.5, 0.5);
    expect(d.x).toBeCloseTo(d.y, 9);
    expect(d.x).toBeGreaterThan(0);
    const mid = radialStick(0.6, 0.8); // raw length 1.0, direction 0.6/0.8
    expect(mid.y / mid.x).toBeCloseTo(0.8 / 0.6, 6);
    expect(Math.hypot(mid.x, mid.y)).toBeCloseTo(1, 6);
    const corner = radialStick(1, 1);
    expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1, 6);
    expect(corner.x).toBeCloseTo(corner.y, 9);
  });
});

describe('triggers', () => {
  it('counts held above 0.35 and released only below 0.25', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    const at = (v: number) => {
      setPad(pad, 6, v > 0, v);
      return input.poll(0);
    };
    expect(at(0.3).held.l2).toBe(false);
    expect(at(0.36).held.l2).toBe(true);
    expect(at(0.3).held.l2).toBe(true); // hysteresis: still held between 0.25 and 0.35
    expect(at(0.26).held.l2).toBe(true);
    const s = at(0.24);
    expect(s.held.l2).toBe(false);
    expect(s.released.l2).toBe(true);
    expect(s.l2).toBeCloseTo(0.24);
  });

  it('reports the trigger value clamped to 0..1 and r2 uses the same rule', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    setPad(pad, 7, true, 1.7);
    const s = input.poll(0);
    expect(s.r2).toBe(1);
    expect(s.held.r2).toBe(true);
    setPad(pad, 7, false, -0.5);
    expect(input.poll(16).r2).toBe(0);
  });
});

describe('pressed, released and heldMs', () => {
  it('pressed and released are true for exactly one poll', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    setPad(pad, 0, true);
    const down = input.poll(0);
    expect(down.pressed.cross).toBe(true);
    expect(down.held.cross).toBe(true);
    const still = input.poll(16);
    expect(still.pressed.cross).toBe(false);
    expect(still.held.cross).toBe(true);
    setPad(pad, 0, false);
    const up = input.poll(32);
    expect(up.released.cross).toBe(true);
    expect(up.held.cross).toBe(false);
    expect(input.poll(48).released.cross).toBe(false);
  });

  it('heldMs counts from the press and keeps the final duration on the released frame', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    setPad(pad, 0, true);
    expect(input.poll(1000).heldMs.cross).toBe(0);
    expect(input.poll(1100).heldMs.cross).toBe(100);
    expect(input.poll(1250).heldMs.cross).toBe(250);
    setPad(pad, 0, false);
    const up = input.poll(1300);
    expect(up.released.cross).toBe(true);
    expect(up.heldMs.cross).toBe(300);
    expect(input.poll(1400).heldMs.cross).toBe(0);
  });

  it('a tap is short and a hold is long', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    setPad(pad, 1, true);
    input.poll(0);
    setPad(pad, 1, false);
    expect(input.poll(60).heldMs.circle).toBe(60);
  });
});

describe('disconnect', () => {
  it('reports the loss once and lets go without a release, so no throw happens', () => {
    const { asWindow, state } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    setPad(pad, 0, true);
    setPad(pad, 4, true);
    pad.axes = [0.9, 0, 0, 0];
    const held = input.poll(0);
    expect(held.held.cross && held.held.l1).toBe(true);
    state.pads = [null];
    const gone = input.poll(16);
    expect(gone.connected).toBe(false);
    expect(gone.source).toBe('keyboard');
    expect(gone.lost).toBe(true);
    expect(gone.released.cross).toBe(false);
    expect(gone.released.l1).toBe(false);
    expect(gone.held.cross).toBe(false);
    expect(gone.left).toEqual({ x: 0, y: 0 });
    expect(gone.heldMs.cross).toBe(0);
    const next = input.poll(32);
    expect(next.lost).toBe(false);
    expect(next.released.cross).toBe(false);
    expect(next.released.l1).toBe(false);
  });
});

describe('getGamepads failure', () => {
  it('does not throw when getGamepads throws or is missing', () => {
    const { asWindow, state } = fakeWindow();
    const input = createInput(asWindow);
    state.throws = true;
    expect(() => input.poll(0)).not.toThrow();
    expect(input.poll(16).source).toBe('keyboard');
    state.throws = false;
    state.missing = true;
    expect(() => input.poll(32)).not.toThrow();
    expect(input.poll(48).connected).toBe(false);
  });
});

describe('keyboard fallback', () => {
  it('maps keys to buttons and sticks', () => {
    const { asWindow, win } = fakeWindow();
    const input = createInput(asWindow);
    const pairs: [string, Button][] = [
      [' ', 'cross'], ['e', 'circle'], ['q', 'square'], ['f', 'triangle'], ['1', 'l1'],
      ['2', 'r1'], ['Shift', 'r2'], ['Control', 'l2'], ['c', 'share'], ['Escape', 'options'],
    ];
    for (const [k, b] of pairs) {
      win.dispatch('keydown', key(k));
      const s = input.poll(0);
      expect(s.source).toBe('keyboard');
      expect(s.held[b], `${k} -> ${b}`).toBe(true);
      expect(s.pressed[b]).toBe(true);
      win.dispatch('keyup', key(k));
      expect(input.poll(16).released[b]).toBe(true);
    }
  });

  it('WASD is the left stick and arrows are the right stick; diagonals are unit length', () => {
    const { asWindow, win } = fakeWindow();
    const input = createInput(asWindow);
    win.dispatch('keydown', key('d'));
    expect(input.poll(0).left).toEqual({ x: 1, y: 0 });
    win.dispatch('keydown', key('s'));
    const diag = input.poll(16).left;
    expect(diag.x).toBeCloseTo(Math.SQRT1_2, 9);
    expect(diag.y).toBeCloseTo(Math.SQRT1_2, 9);
    win.dispatch('keyup', key('d'));
    win.dispatch('keyup', key('s'));
    win.dispatch('keydown', key('ArrowUp'));
    expect(input.poll(32).right).toEqual({ x: 0, y: -1 });
    win.dispatch('keyup', key('ArrowUp'));
    win.dispatch('keydown', key('ArrowLeft'));
    expect(input.poll(48).right).toEqual({ x: -1, y: 0 });
  });

  it('letters are case-insensitive, so shift plus E still gives circle', () => {
    const { asWindow, win } = fakeWindow();
    const input = createInput(asWindow);
    win.dispatch('keydown', key('E'));
    expect(input.poll(0).held.circle).toBe(true);
  });

  it('calls preventDefault only for the keys used', () => {
    const { asWindow, win } = fakeWindow();
    createInput(asWindow);
    const used = key(' ');
    win.dispatch('keydown', used);
    expect(used.preventDefault).toHaveBeenCalledTimes(1);
    const other = key('x');
    win.dispatch('keydown', other);
    expect(other.preventDefault).not.toHaveBeenCalled();
  });

  it('never calls preventDefault while a text field has focus', () => {
    const { asWindow, state, win } = fakeWindow();
    const input = createInput(asWindow);
    const field = { tagName: 'INPUT' };
    state.activeElement = field;
    const ev = key(' ', field);
    win.dispatch('keydown', ev);
    expect(ev.preventDefault).not.toHaveBeenCalled();
    expect(input.poll(0).held.cross).toBe(false);
    const areaEv = key('a', { tagName: 'TEXTAREA' });
    win.dispatch('keydown', areaEv);
    expect(areaEv.preventDefault).not.toHaveBeenCalled();
    state.activeElement = null;
  });

  it('a connected gamepad wins: keys are ignored while the pad is in use', () => {
    const { asWindow, state, win } = fakeWindow();
    const pad = makePad();
    state.pads = [pad];
    const input = createInput(asWindow);
    win.dispatch('keydown', key(' '));
    const s = input.poll(0);
    expect(s.source).toBe('gamepad');
    expect(s.held.cross).toBe(false);
  });
});

describe('blur', () => {
  it('clears all keys so none stick', () => {
    const { asWindow, win } = fakeWindow();
    const input = createInput(asWindow);
    win.dispatch('keydown', key(' '));
    win.dispatch('keydown', key('d'));
    expect(input.poll(0).held.cross).toBe(true);
    win.dispatch('blur', {});
    const s = input.poll(16);
    expect(s.held.cross).toBe(false);
    expect(s.released.cross).toBe(true);
    expect(s.left).toEqual({ x: 0, y: 0 });
  });
});

describe('dispose', () => {
  it('removes its listeners', () => {
    const { asWindow, win } = fakeWindow();
    const input = createInput(asWindow);
    expect(win.listenerCount('keydown')).toBe(1);
    input.dispose();
    expect(win.listenerCount('keydown')).toBe(0);
    expect(win.listenerCount('keyup')).toBe(0);
    expect(win.listenerCount('blur')).toBe(0);
  });
});

describe('names', () => {
  it('has a label for every button', () => {
    for (const b of BUTTONS) {
      expect(BUTTON_NAMES[b].symbol.length).toBeGreaterThan(0);
      expect(BUTTON_NAMES[b].plain.length).toBeGreaterThan(0);
      expect(BUTTON_NAMES[b].touch.length).toBeGreaterThan(0);
    }
    expect(BUTTON_NAMES.cross.symbol).toBe('✕');
    expect(BUTTON_NAMES.circle.symbol).toBe('○');
    expect(BUTTON_NAMES.l1.symbol).toBe('L1');
  });
});
