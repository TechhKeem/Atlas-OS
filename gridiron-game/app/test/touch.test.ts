import { describe, it, expect } from 'vitest';
import { TouchCore, layoutSlots, slotDefs, touchSize, STICK_TRAVEL, JUKE_HOLD_MS, NO_INSETS, type Insets } from '../src/input/touch-core';
import { BUTTONS, type PadState } from '../src/input/types';
import type { TouchMode } from '../src/input/touch';

function base(source: PadState['source'] = 'keyboard'): PadState {
  const z = () => ({ x: 0, y: 0 });
  const rec = <T>(v: T) => Object.fromEntries(BUTTONS.map((b) => [b, v])) as Record<(typeof BUTTONS)[number], T>;
  return {
    connected: source === 'gamepad', source, id: '', mapping: '', left: z(), right: z(), l2: 0, r2: 0,
    held: rec(false), pressed: rec(false), released: rec(false), lost: false, heldMs: rec(0),
  };
}

const W = 844;
const H = 390;

function slotAt(core: TouchCore, label: string) {
  const s = core.view().slots.find((x) => x.label === label);
  if (!s) throw new Error(`no slot ${label}`);
  return s;
}

function setup(mode: TouchMode, receivers = 5, w = W, h = H) {
  const core = new TouchCore();
  core.setLayout(w, h, NO_INSETS);
  core.setMode(mode, receivers);
  return core;
}

describe('touch buttons: press, release, hold', () => {
  it('a press shows one frame of pressed, then held, then one frame of released', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    expect(core.pointerDown(1, snap.cx, snap.cy, 1000)).toBe(true);
    const a = core.apply(base(), 1016);
    expect(a.held.cross).toBe(true);
    expect(a.pressed.cross).toBe(true);
    expect(a.released.cross).toBe(false);
    const b = core.apply(base(), 1033);
    expect(b.held.cross).toBe(true);
    expect(b.pressed.cross).toBe(false);
    core.pointerUp(1, 1050);
    const c = core.apply(base(), 1066);
    expect(c.held.cross).toBe(false);
    expect(c.released.cross).toBe(true);
    expect(c.pressed.cross).toBe(false);
    const d = core.apply(base(), 1083);
    expect(d.released.cross).toBe(false);
  });

  it('heldMs counts from the press to now while held, and to the lift on release', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 1000);
    core.apply(base(), 1000);
    expect(core.apply(base(), 1300).heldMs.cross).toBe(300);
    core.pointerUp(1, 1400);
    expect(core.apply(base(), 1420).heldMs.cross).toBe(400);
  });

  it('a tap that starts and ends between two frames still shows pressed and released', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 500);
    core.pointerUp(1, 530);
    const out = core.apply(base(), 533);
    expect(out.pressed.cross).toBe(true);
    expect(out.released.cross).toBe(true);
    expect(out.held.cross).toBe(false);
    expect(out.heldMs.cross).toBe(30);
  });

  it('a touch outside every button and outside the left share is not claimed', () => {
    const core = setup('presnap');
    expect(core.pointerDown(1, W * 0.7, H * 0.2, 0)).toBe(false);
    expect(core.view().stick.on).toBe(false);
  });
});

describe('two fingers', () => {
  it('stick and a button work together', () => {
    const core = setup('pass', 3);
    core.pointerDown(1, 120, 250, 0);
    core.pointerMove(1, 180, 250, 10);
    const snap = slotAt(core, '✕');
    core.pointerDown(2, snap.cx, snap.cy, 20);
    const out = core.apply(base(), 30);
    expect(out.held.cross).toBe(true);
    expect(out.left.x).toBeGreaterThan(0.99);
    expect(out.left.y).toBeCloseTo(0, 6);
  });

  it('the second finger on the left does not start a second stick', () => {
    const core = setup('run');
    core.pointerDown(1, 100, 200, 0);
    expect(core.pointerDown(2, 150, 200, 0)).toBe(false);
  });
});

describe('the floating stick', () => {
  it('is zero inside the dead zone and reaches length 1 at full travel', () => {
    const core = setup('hidden');
    core.setMode('presnap');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 103, 250, 5);
    expect(core.apply(base(), 10).left).toEqual({ x: 0, y: 0 });
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 15);
    const full = core.apply(base(), 20).left;
    expect(full.x).toBeCloseTo(1, 6);
    expect(full.y).toBeCloseTo(0, 6);
    core.pointerMove(1, 100, 250 + 30, 25);
    const down = core.apply(base(), 30).left;
    expect(down.x).toBeCloseTo(0, 6);
    expect(down.y).toBeCloseTo((30 - 6) / (STICK_TRAVEL - 6), 6);
  });

  it('clamps beyond the travel and reports the knob position', () => {
    const core = setup('presnap');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 400, 250, 5);
    expect(core.apply(base(), 10).left.x).toBeCloseTo(1, 6);
    expect(core.view().stick.kx).toBe(STICK_TRAVEL);
  });

  it('starts only in the left 45 percent, and a thumb on a button is a button, not a stick', () => {
    const core = setup('pass', 5, 440, 840);
    expect(core.pointerDown(1, 440 * 0.45 + 1, 300, 0)).toBe(false);
    expect(core.pointerDown(2, 440 * 0.45 - 20, 300, 0)).toBe(true);
    expect(core.view().stick.on).toBe(true);
    const fresh = setup('pass', 5, 440, 840);
    const first = fresh.view().slots[0]!;
    fresh.pointerDown(9, first.cx, first.cy, 0);
    expect(fresh.view().stick.on).toBe(false);
    expect(fresh.view().pressed[0]).toBe(true);
  });

  it('runs in presnap, where the stick alone is useful', () => {
    const core = setup('presnap');
    core.pointerDown(1, 60, 200, 0);
    expect(core.view().stick.on).toBe(true);
  });
});

describe('mode changes', () => {
  it('changing mode while a finger is down does not throw and does not release the old button', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    expect(core.apply(base(), 16).held.cross).toBe(true);
    core.setMode('pass', 5);
    const a = core.apply(base(), 32);
    expect(a.released.cross).toBe(false);
    expect(a.pressed.cross).toBe(false);
    expect(a.held.cross).toBe(false);
    core.pointerUp(1, 50);
    const b = core.apply(base(), 66);
    expect(b.released.cross).toBe(false);
    expect(b.held.cross).toBe(false);
  });

  it('a finger that is down on a mode change does not reattach to a new button', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    core.apply(base(), 16);
    core.setMode('pass', 5);
    const pass = slotAt(core, '✕');
    core.pointerMove(1, pass.cx, pass.cy, 40);
    expect(core.apply(base(), 48).held.cross).toBe(false);
  });

  it('a stick held across a mode change keeps working', () => {
    const core = setup('presnap');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 160, 250, 5);
    core.setMode('run');
    expect(core.apply(base(), 10).left.x).toBeCloseTo(1, 6);
  });

  it('hidden mode shows nothing and claims nothing', () => {
    const core = setup('hidden');
    expect(core.pointerDown(1, 100, 100, 0)).toBe(false);
    expect(core.view().on).toBe(false);
  });

  it('a receiver count sets the number of pass buttons, labelled in order, with Throw away last', () => {
    expect(slotDefs('pass', 2).map((s) => s.label)).toEqual(['✕', '○', 'Throw away']);
    expect(slotDefs('pass', 5).map((s) => s.label)).toEqual(['✕', '○', '□', '△', 'R1', 'Throw away']);
    expect(slotDefs('pass', 9).length).toBe(6);
    expect(slotDefs('run').map((s) => s.label)).toEqual(['Dive', 'Spin', 'Stiff arm', 'Hurdle', 'Juke']);
    expect(slotDefs('presnap').map((s) => s.label)).toEqual(['Snap', 'Flip']);
    expect(slotDefs('align').map((s) => [s.button, s.label])).toEqual([['cross', 'Switch'], ['square', 'Flip']]);
    expect(slotDefs('hidden')).toEqual([]);
  });
});

describe('cancel and blur', () => {
  it('pointercancel lets go of the button without released', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    expect(core.apply(base(), 16).held.cross).toBe(true);
    core.pointerCancel(1);
    const out = core.apply(base(), 32);
    expect(out.held.cross).toBe(false);
    expect(out.released.cross).toBe(false);
    expect(core.apply(base(), 48).released.cross).toBe(false);
  });

  it('a window blur drops every touch without released', () => {
    const core = setup('pass', 3);
    const snap = slotAt(core, '✕');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    core.pointerDown(2, 100, 250, 0);
    core.pointerMove(2, 160, 250, 5);
    core.apply(base(), 10);
    core.cancelAll();
    const out = core.apply(base(), 20);
    expect(out.held.cross).toBe(false);
    expect(out.released.cross).toBe(false);
    expect(out.left.x).toBe(0);
    expect(core.apply(base(), 30).released.cross).toBe(false);
  });

  it('a cancel of one finger does not drop a button still held by another', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    core.pointerDown(2, snap.cx, snap.cy, 5);
    core.apply(base(), 10);
    core.pointerCancel(2);
    const out = core.apply(base(), 20);
    expect(out.held.cross).toBe(true);
    expect(out.released.cross).toBe(false);
  });
});

describe('sprint at the stick edge', () => {
  it('holds r2 in pass and run modes when the stick is at the edge', () => {
    const core = setup('pass', 3);
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 5);
    const on = core.apply(base(), 10);
    expect(on.held.r2).toBe(true);
    expect(on.pressed.r2).toBe(true);
    expect(on.r2).toBe(1);
    core.pointerMove(1, 100 + 10, 250, 15);
    const off = core.apply(base(), 20);
    expect(off.held.r2).toBe(false);
    expect(off.released.r2).toBe(true);
  });

  it('does not sprint in presnap or hidden', () => {
    const core = setup('presnap');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 5);
    expect(core.apply(base(), 10).held.r2).toBe(false);
  });
});

describe('juke', () => {
  it('a horizontal swipe on the juke pad sets right stick x for 150 ms in the swipe direction', () => {
    const core = setup('run');
    const juke = slotAt(core, 'Juke');
    core.pointerDown(1, juke.cx, juke.cy, 0);
    core.pointerMove(1, juke.cx + 30, juke.cy, 20);
    const right = core.apply(base(), 30);
    expect(right.right).toEqual({ x: 1, y: 0 });
    expect(core.apply(base(), 20 + JUKE_HOLD_MS - 1).right.x).toBe(1);
    expect(core.apply(base(), 20 + JUKE_HOLD_MS + 1).right.x).toBe(0);
    core.pointerMove(1, juke.cx - 10, juke.cy, 300);
    core.pointerMove(1, juke.cx - 40, juke.cy, 320);
    expect(core.apply(base(), 330).right.x).toBe(-1);
  });

  it('a tap on the juke pad is not a swipe', () => {
    const core = setup('run');
    const juke = slotAt(core, 'Juke');
    core.pointerDown(1, juke.cx, juke.cy, 0);
    core.pointerMove(1, juke.cx + 5, juke.cy, 10);
    core.pointerUp(1, 20);
    expect(core.apply(base(), 30).right.x).toBe(0);
  });

  it('juke does not press a button', () => {
    const core = setup('run');
    const juke = slotAt(core, 'Juke');
    core.pointerDown(1, juke.cx, juke.cy, 0);
    const out = core.apply(base(), 10);
    expect(BUTTONS.some((b) => out.held[b])).toBe(false);
  });
});

describe('gamepad and keyboard', () => {
  it('a gamepad wins: the state is returned unchanged and touch goes quiet', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    core.apply(base(), 16);
    const pad = base('gamepad');
    pad.held.triangle = true;
    const out = core.apply(pad, 32);
    expect(out).toBe(pad);
    expect(core.view().on).toBe(false);
    expect(core.pointerDown(2, snap.cx, snap.cy, 40)).toBe(false);
  });

  it('after a gamepad the touch controls are not stuck down', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    core.pointerDown(1, snap.cx, snap.cy, 0);
    core.apply(base(), 16);
    core.apply(base('gamepad'), 32);
    const out = core.apply(base(), 48);
    expect(out.held.cross).toBe(false);
    expect(out.released.cross).toBe(false);
  });

  it('keyboard state is merged: a touch press adds to a held key, and keys still work', () => {
    const core = setup('presnap');
    const snap = slotAt(core, 'Snap');
    const kb = base('keyboard');
    kb.held.circle = true;
    kb.left = { x: -1, y: 0 };
    kb.l2 = 0.4;
    expect(core.apply(kb, 0).held.circle).toBe(true);
    core.pointerDown(1, snap.cx, snap.cy, 10);
    const out = core.apply(kb, 16);
    expect(out.held.cross).toBe(true);
    expect(out.held.circle).toBe(true);
    expect(out.left).toEqual({ x: -1, y: 0 });
    expect(out.l2).toBe(0.4);
  });
});

describe('first touch reveals the controls', () => {
  it('nothing is shown before the first touch, and everything is shown after', () => {
    const core = setup('pass', 3);
    expect(core.view().on).toBe(false);
    core.pointerDown(1, 100, 250, 0);
    expect(core.view().on).toBe(true);
  });
});

describe('layout', () => {
  const sizes: [number, number][] = [[844, 390], [440, 840], [834, 1194], [1194, 834]];
  const insetCases: Insets[] = [NO_INSETS, { top: 0, right: 47, bottom: 21, left: 47 }];
  const modes: { mode: 'presnap' | 'align' | 'pass' | 'run'; receivers: number }[] = [
    { mode: 'align', receivers: 5 },
    { mode: 'presnap', receivers: 5 },
    ...[1, 2, 3, 4, 5].map((receivers) => ({ mode: 'pass' as const, receivers })),
    { mode: 'run', receivers: 5 },
  ];

  for (const [w, h] of sizes) {
    for (const ins of insetCases) {
      for (const { mode, receivers } of modes) {
        it(`${mode}${mode === 'pass' ? ` x${receivers}` : ''} at ${w}x${h} (insets ${ins.left ? 'safe' : 'none'}): no overlap, on screen, all placed`, () => {
          const slots = layoutSlots(mode, receivers, w, h, ins);
          expect(slots.length).toBe(slotDefs(mode, receivers).length);
          for (const s of slots) {
            expect(s.d).toBeGreaterThanOrEqual(60);
            expect(s.cx - s.d / 2).toBeGreaterThanOrEqual(ins.left);
            expect(s.cx + s.d / 2).toBeLessThanOrEqual(w - ins.right);
            expect(s.cy - s.d / 2).toBeGreaterThanOrEqual(ins.top);
            expect(s.cy + s.d / 2).toBeLessThanOrEqual(h - ins.bottom);
          }
          for (let i = 0; i < slots.length; i++) {
            for (let j = i + 1; j < slots.length; j++) {
              const a = slots[i]!;
              const b = slots[j]!;
              const gap = Math.hypot(a.cx - b.cx, a.cy - b.cy) - (a.d / 2 + b.d / 2);
              expect(gap, `${a.label} vs ${b.label}`).toBeGreaterThanOrEqual(0);
            }
          }
        });
      }
    }
  }

  it('button size is at least 60 px and at most 76 px across the four sizes', () => {
    for (const [w, h] of sizes) {
      const d = touchSize(w, h);
      expect(d).toBeGreaterThanOrEqual(60);
      expect(d).toBeLessThanOrEqual(76);
    }
  });

  it('every button can be hit at its centre in every layout, and never starts a stick instead', () => {
    for (const [w, h] of sizes) {
      for (let r = 1; r <= 5; r++) {
        const core = setup('pass', r, w, h);
        core.view().slots.forEach((s, i) => {
          expect(core.pointerDown(100 + i, s.cx, s.cy, 0), `${w}x${h} ${s.label}`).toBe(true);
        });
        expect(core.view().stick.on).toBe(false);
        expect(core.view().pressed.every(Boolean)).toBe(true);
      }
    }
  });
});

describe('waking up', () => {
  it('a touch on a menu is enough to show the buttons', () => {
    const c = new TouchCore(); c.setLayout(1194, 834, NO_INSETS); c.setMode('presnap');
    expect(c.view().on).toBe(false); c.wake(); expect(c.view().on).toBe(true);
  });
});

describe('stage 4 modes: defence, kick, receive', () => {
  const sizes: [number, number][] = [[844, 390], [440, 840], [834, 1194], [1194, 834]];
  const insetCases: Insets[] = [NO_INSETS, { top: 0, right: 47, bottom: 21, left: 47 }];
  const newModes: TouchMode[] = ['defence', 'kick', 'receive'];

  it('defence shows Switch (cross), Tackle (square, the largest), Dive (circle) and Swat (triangle)', () => {
    const defs = slotDefs('defence');
    expect(defs.map((s) => [s.button, s.label])).toEqual([
      ['cross', 'Switch'], ['square', 'Tackle'], ['circle', 'Dive'], ['triangle', 'Swat'],
    ]);
    const slots = layoutSlots('defence', 5, 844, 390);
    const tackle = slots.find((s) => s.label === 'Tackle')!;
    for (const s of slots) if (s !== tackle) expect(s.d).toBeLessThan(tackle.d);
  });

  it('kick shows one large Kick (cross) and receive one large Fair catch (triangle)', () => {
    expect(slotDefs('kick').map((s) => [s.button, s.label, s.big])).toEqual([['cross', 'Kick', true]]);
    expect(slotDefs('receive').map((s) => [s.button, s.label, s.big])).toEqual([['triangle', 'Fair catch', true]]);
    for (const m of ['kick', 'receive'] as const) {
      const slots = layoutSlots(m, 5, 440, 840);
      expect(slots.length).toBe(1);
      expect(slots[0]!.d).toBeGreaterThan(touchSize(440, 840));
    }
  });

  it('defence: pushing the left stick to the edge holds r2 (sprint)', () => {
    const core = setup('defence');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 5);
    const out = core.apply(base(), 10);
    expect(out.held.r2).toBe(true);
    expect(out.left.x).toBeCloseTo(1, 6);
  });

  it('receive: the stick sprints at the edge too', () => {
    const core = setup('receive');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 5);
    expect(core.apply(base(), 10).held.r2).toBe(true);
  });

  it('kick: the stick still aims (left x,y) but pushing it to the edge does NOT hold r2', () => {
    const core = setup('kick');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250 + 20, 5);
    const out = core.apply(base(), 10);
    expect(out.held.r2).toBe(false);
    expect(out.r2).toBe(0);
    expect(out.left.x).toBeGreaterThan(0.9);
    expect(out.left.y).toBeGreaterThan(0);
  });

  it('kick: tapping Kick holds cross and releases it cleanly', () => {
    const core = setup('kick');
    const k = slotAt(core, 'Kick');
    core.pointerDown(1, k.cx, k.cy, 0);
    expect(core.apply(base(), 16).pressed.cross).toBe(true);
    core.pointerUp(1, 100);
    expect(core.apply(base(), 116).released.cross).toBe(true);
  });

  it('receive: Fair catch (triangle) presses triangle', () => {
    const core = setup('receive');
    const f = slotAt(core, 'Fair catch');
    core.pointerDown(1, f.cx, f.cy, 0);
    const out = core.apply(base(), 16);
    expect(out.held.triangle).toBe(true);
    expect(out.pressed.triangle).toBe(true);
  });

  it('defence buttons press the right buttons', () => {
    const core = setup('defence');
    const expected: [string, keyof ReturnType<typeof base>['held']][] = [['Switch', 'cross'], ['Tackle', 'square'], ['Dive', 'circle'], ['Swat', 'triangle']];
    let id = 1;
    for (const [label, btn] of expected) {
      const s = slotAt(core, label);
      core.pointerDown(id, s.cx, s.cy, 0);
      expect(core.apply(base(), 10 * id).held[btn], label).toBe(true);
      core.pointerUp(id, 10 * id + 5);
      core.apply(base(), 10 * id + 6);
      id++;
    }
  });

  it('every mode change, including to and from the new modes, never fires released or leaves a button down', () => {
    const all: TouchMode[] = ['presnap', 'align', 'pass', 'run', ...newModes];
    for (const from of all) {
      for (const to of all) {
        if (from === to) continue;
        const core = setup(from);
        const first = core.view().slots[0]!;
        core.pointerDown(1, first.cx, first.cy, 0);
        expect(core.apply(base(), 16).held[first.button === 'juke' ? 'cross' : first.button]).toBe(true);
        core.setMode(to);
        const a = core.apply(base(), 32);
        const tag = `${from} -> ${to}`;
        for (const b of BUTTONS) {
          expect(a.released[b], `${tag} released ${b}`).toBe(false);
          expect(a.held[b], `${tag} held ${b}`).toBe(false);
        }
        core.pointerUp(1, 40);
        const c = core.apply(base(), 48);
        for (const b of BUTTONS) expect(c.released[b], `${tag} late release ${b}`).toBe(false);
      }
    }
  });

  it('a stick held across any mode change does not get stuck, and sprint drops with it when leaving sprint modes', () => {
    const core = setup('defence');
    core.pointerDown(1, 100, 250, 0);
    core.pointerMove(1, 100 + STICK_TRAVEL, 250, 5);
    expect(core.apply(base(), 10).held.r2).toBe(true);
    core.setMode('kick');
    const out = core.apply(base(), 20);
    expect(out.held.r2).toBe(false);
    expect(out.left.x).toBeGreaterThan(0.9);
    core.pointerUp(1, 30);
    expect(core.apply(base(), 40).left.x).toBe(0);
  });

  for (const [w, h] of sizes) {
    for (const ins of insetCases) {
      for (const mode of newModes) {
        for (const receivers of [5]) {
          it(`${mode} at ${w}x${h} (insets ${ins.left ? 'safe' : 'none'}): no overlap, on screen, all placed, buttons hittable`, () => {
            const slots = layoutSlots(mode, receivers, w, h, ins);
            expect(slots.length).toBe(slotDefs(mode, receivers).length);
            for (const s of slots) {
              expect(s.d).toBeGreaterThanOrEqual(60);
              expect(s.cx - s.d / 2).toBeGreaterThanOrEqual(ins.left);
              expect(s.cx + s.d / 2).toBeLessThanOrEqual(w - ins.right);
              expect(s.cy - s.d / 2).toBeGreaterThanOrEqual(ins.top);
              expect(s.cy + s.d / 2).toBeLessThanOrEqual(h - ins.bottom);
            }
            for (let i = 0; i < slots.length; i++) {
              for (let j = i + 1; j < slots.length; j++) {
                const a = slots[i]!;
                const b = slots[j]!;
                const gap = Math.hypot(a.cx - b.cx, a.cy - b.cy) - (a.d / 2 + b.d / 2);
                expect(gap, `${a.label} vs ${b.label}`).toBeGreaterThanOrEqual(0);
              }
            }
            const core = new TouchCore();
            core.setLayout(w, h, ins);
            core.setMode(mode, receivers);
            core.view().slots.forEach((s, i) => {
              expect(core.pointerDown(50 + i, s.cx, s.cy, 0), s.label).toBe(true);
            });
            expect(core.view().stick.on).toBe(false);
          });
        }
      }
    }
  }
});
