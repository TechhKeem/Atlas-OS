/**
 * On-screen touch controls for iPad and iPhone. Nothing shows until the first real touch, and a connected
 * gamepad hides everything. The game reads only the PadState that apply() returns.
 */
import type { PadState } from './types';
import { TouchCore, NO_INSETS, STICK_TRAVEL, type Insets } from './touch-core';

export type TouchMode = 'hidden' | 'presnap' | 'align' | 'pass' | 'run' | 'defence' | 'kick' | 'receive';

export interface TouchPad {
  apply(p: PadState, nowMs: number): PadState;
  setMode(m: TouchMode, receivers?: number): void;
  dispose(): void;
}

const MAX_SLOTS = 6;

const CSS = `
.tp-root{position:absolute;inset:0;pointer-events:none;z-index:20;display:none;overflow:visible;
  font-family:"Barlow Condensed",system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tp-root.tp-on{display:block}
.tp-probe{position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.tp-btn{position:absolute;box-sizing:border-box;display:none;align-items:center;justify-content:center;text-align:center;
  border-radius:50%;border:2px solid #F3F1E7;background:rgba(13,42,34,.45);color:#F3F1E7;font-weight:700;
  line-height:1.05;letter-spacing:.02em;padding:4px;white-space:normal;margin:0}
.tp-btn.tp-show{display:flex}
.tp-btn.tp-pressed{background:#FF6A2B;border-color:#FF6A2B;color:#1C0D05}
.tp-stick{position:absolute;box-sizing:border-box;display:none;width:${STICK_TRAVEL * 2}px;height:${STICK_TRAVEL * 2}px;
  margin:0;border-radius:50%;border:2px solid rgba(243,241,231,.55);background:rgba(13,42,34,.45)}
.tp-stick.tp-show{display:block}
.tp-knob{position:absolute;box-sizing:border-box;display:none;width:52px;height:52px;margin:0;border-radius:50%;
  border:2px solid #F3F1E7;background:rgba(243,241,231,.25)}
.tp-knob.tp-show{display:block}
`;

function el(doc: Document, cls: string): HTMLDivElement {
  const e = doc.createElement('div');
  e.className = cls;
  return e;
}

export function createTouchPad(host: HTMLElement): TouchPad {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const core = new TouchCore();
  let disposed = false;

  const saved = {
    position: host.style.position,
    touchAction: host.style.touchAction,
    userSelect: host.style.userSelect,
    webkitUserSelect: host.style.getPropertyValue('-webkit-user-select'),
    callout: host.style.getPropertyValue('-webkit-touch-callout'),
  };
  if (win && win.getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.style.touchAction = 'none';
  host.style.userSelect = 'none';
  host.style.setProperty('-webkit-user-select', 'none');
  host.style.setProperty('-webkit-touch-callout', 'none');

  const style = doc.createElement('style');
  style.textContent = CSS;
  host.appendChild(style);

  const root = el(doc, 'tp-root');
  const probe = el(doc, 'tp-probe');
  root.appendChild(probe);
  const stickEl = el(doc, 'tp-stick');
  const knobEl = el(doc, 'tp-knob');
  root.appendChild(stickEl);
  root.appendChild(knobEl);
  const btns: HTMLDivElement[] = [];
  for (let i = 0; i < MAX_SLOTS; i++) {
    const b = el(doc, 'tp-btn');
    root.appendChild(b);
    btns.push(b);
  }
  host.appendChild(root);

  function readInsets(): Insets {
    if (!win) return NO_INSETS;
    const cs = win.getComputedStyle(probe);
    const num = (v: string) => parseFloat(v) || 0;
    return { top: num(cs.paddingTop), right: num(cs.paddingRight), bottom: num(cs.paddingBottom), left: num(cs.paddingLeft) };
  }

  function ensureLayout(w: number, h: number): void {
    core.setLayout(w, h, readInsets());
  }

  function render(): void {
    if (!core.takeDirty()) return;
    const v = core.view();
    root.classList.toggle('tp-on', v.on);
    for (let i = 0; i < MAX_SLOTS; i++) {
      const b = btns[i];
      if (!b) continue;
      const s = v.slots[i];
      if (!s || !v.on) {
        b.classList.remove('tp-show', 'tp-pressed');
        continue;
      }
      b.style.left = `${s.cx - s.d / 2}px`;
      b.style.top = `${s.cy - s.d / 2}px`;
      b.style.width = `${s.d}px`;
      b.style.height = `${s.d}px`;
      b.style.fontSize = `${Math.round(s.d * (s.big ? 0.22 : 0.2))}px`;
      if (b.textContent !== s.label) b.textContent = s.label;
      b.classList.add('tp-show');
      b.classList.toggle('tp-pressed', !!v.pressed[i]);
    }
    const st = v.stick;
    stickEl.classList.toggle('tp-show', v.on && st.on);
    knobEl.classList.toggle('tp-show', v.on && st.on);
    if (st.on) {
      stickEl.style.left = `${st.ox - STICK_TRAVEL}px`;
      stickEl.style.top = `${st.oy - STICK_TRAVEL}px`;
      knobEl.style.left = `${st.ox + st.kx - 26}px`;
      knobEl.style.top = `${st.oy + st.ky - 26}px`;
    }
  }

  function local(e: PointerEvent): { x: number; y: number } {
    const r = host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function syncLayout(): void {
    const r = host.getBoundingClientRect();
    ensureLayout(r.width, r.height);
  }

  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    syncLayout();
    const p = local(e);
    if (core.pointerDown(e.pointerId, p.x, p.y, now())) {
      try {
        host.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer may already be gone */
      }
      e.preventDefault();
    }
    render();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    const p = local(e);
    core.pointerMove(e.pointerId, p.x, p.y, now());
    render();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    core.pointerUp(e.pointerId, now());
    render();
  };
  const onCancel = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    core.pointerCancel(e.pointerId);
    render();
  };
  const onBlur = () => {
    core.cancelAll();
    render();
  };
  const onResize = () => {
    syncLayout();
    render();
  };

  const onWake = (e: PointerEvent) => { if (e.pointerType === 'touch') { core.wake(); render(); } };
  win?.addEventListener('pointerdown', onWake, true);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onCancel);
  win?.addEventListener('blur', onBlur);
  win?.addEventListener('resize', onResize);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  ro?.observe(host);
  syncLayout();

  return {
    apply(p: PadState, nowMs: number): PadState {
      if (disposed) return p;
      const out = core.apply(p, nowMs);
      render();
      return out;
    },
    setMode(m: TouchMode, receivers?: number): void {
      if (disposed) return;
      core.setMode(m, receivers);
      render();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      win?.removeEventListener('pointerdown', onWake, true);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onCancel);
      win?.removeEventListener('blur', onBlur);
      win?.removeEventListener('resize', onResize);
      ro?.disconnect();
      core.cancelAll();
      root.remove();
      style.remove();
      host.style.position = saved.position;
      host.style.touchAction = saved.touchAction;
      host.style.userSelect = saved.userSelect;
      host.style.setProperty('-webkit-user-select', saved.webkitUserSelect);
      host.style.setProperty('-webkit-touch-callout', saved.callout);
    },
  };
}
