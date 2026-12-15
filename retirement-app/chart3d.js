// 3D bar chart of net worth by age: two rows of bars (proposed plan in front, current plan behind),
// the proposed bars stacked: Private Pension annuity value, investments, then life insurance. Plain canvas,
// no library: drag to turn it, hover for the numbers, double-click to reset the view.

const COL = {
  current: '#6B7480',
  invest: '#C1C4C8',
  annuity: '#5CA581',
  life: '#20252D',
  hover: '#20252D',
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/**
 * Draw into `host` (an element). data: [{ age, current, invest, annuity }]; opts: { dark, height,
 * money(v), labels: { current, proposed, invest, annuity }, onHover(row|null) }.
 */
export function netWorth3d(host, data, opts = {}) {
  const dark = !!opts.dark;
  const ink = dark ? '#DDE0E3' : '#6B7480';
  const grid = dark ? 'rgba(255,255,255,.14)' : '#E3E6EA';
  const money = opts.money ?? ((v) => '$' + Math.round(v).toLocaleString());
  const H = opts.height ?? 460;
  host.innerHTML = '';
  host.style.position = 'relative';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `width:100%;height:${H}px;display:block;cursor:grab;touch-action:none`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', opts.ariaLabel ?? 'Net worth by age, current plan vs proposed plan, in 3D');
  host.appendChild(canvas);
  const tip = document.createElement('div');
  tip.className = 'tip3d';
  tip.style.cssText = 'position:absolute;pointer-events:none;display:none;background:#20252D;color:#fff;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;box-shadow:0 6px 20px rgba(0,0,0,.25);white-space:nowrap;z-index:2';
  host.appendChild(tip);

  const n = data.length;
  const total = (d) => d.invest + d.annuity + (d.life || 0);
  const lifeCol = dark ? '#F6F7F9' : COL.life;
  const maxV = Math.max(1, ...data.map((d) => Math.max(d.current, total(d))));
  const step = (() => { const raw = maxV / 4; const p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw); })();
  const top = Math.ceil(maxV / step) * step;
  // World units: x along ages, y up (value), z depth (row 0 front, row 1 back).
  const W = n * 1.0, D = 3.4, Hy = 10;
  const bw = 0.62, bd = 0.85;
  const rowZ = { proposed: 0.7, current: 2.6 }; // proposed in front so the taller current bars don't hide it
  const YAW = opts.yaw ?? -0.32, PITCH = opts.pitch ?? 0.6;
  let yaw = YAW, pitch = PITCH, hover = -1;

  function boxes() {
    const out = [];
    data.forEach((d, i) => {
      const x0 = i + (1 - bw) / 2;
      const hy = (v) => (v / top) * Hy;
      const zc = rowZ.current, zp = rowZ.proposed;
      out.push({ i, x0, x1: x0 + bw, z0: zc - bd / 2, z1: zc + bd / 2, y0: 0, y1: hy(d.current), color: COL.current });
      const ya = hy(d.annuity);
      if (d.annuity > 0) out.push({ i, x0, x1: x0 + bw, z0: zp - bd / 2, z1: zp + bd / 2, y0: 0, y1: ya, color: COL.annuity });
      const yi = ya + hy(d.invest);
      out.push({ i, x0, x1: x0 + bw, z0: zp - bd / 2, z1: zp + bd / 2, y0: ya, y1: yi, color: COL.invest });
      if (d.life > 0) out.push({ i, x0, x1: x0 + bw, z0: zp - bd / 2, z1: zp + bd / 2, y0: yi, y1: yi + hy(d.life), color: lifeCol });
    });
    return out.filter((b) => b.y1 - b.y0 > 0.001);
  }

  let cw = 0, ch = 0, scale = 1, cx = 0, cy = 0;
  function project(x, y, z) {
    // Center the scene, then turn it.
    const X = x - W / 2, Y = y - Hy / 2, Z = z - D / 2;
    const c1 = Math.cos(yaw), s1 = Math.sin(yaw);
    const x1 = X * c1 - Z * s1, z1 = X * s1 + Z * c1;
    const c2 = Math.cos(pitch), s2 = Math.sin(pitch);
    const y2 = Y * c2 + z1 * s2, z2 = -Y * s2 + z1 * c2;
    return { x: cx + x1 * scale, y: cy - y2 * scale, d: z2 };
  }

  function face(ctx, pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    cw = canvas.clientWidth; ch = H;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    // Fit the scene: widest extent of the turned floor and walls.
    scale = 1; cx = 0; cy = 0;
    const corners = [];
    for (const x of [0, W]) for (const y of [0, Hy]) for (const z of [0, D]) corners.push(project(x, y, z));
    const minX = Math.min(...corners.map((p) => p.x)), maxX = Math.max(...corners.map((p) => p.x));
    const minY = Math.min(...corners.map((p) => p.y)), maxY = Math.max(...corners.map((p) => p.y));
    scale = Math.min((cw - 220) / (maxX - minX), (ch - 60) / (maxY - minY));
    cx = cw / 2 + 30 - ((minX + maxX) / 2) * scale; cy = ch / 2 - 10 - ((minY + maxY) / 2) * scale;
    const P = project;
    ctx.font = '12px Outfit, sans-serif';

    // Floor and back wall with value lines.
    face(ctx, [P(0, 0, 0), P(W, 0, 0), P(W, 0, D), P(0, 0, D)], dark ? 'rgba(255,255,255,.04)' : '#F6F7F9', grid);
    const backZ = Math.sin(yaw) > 0 ? 0 : D; // the wall on the far side
    face(ctx, [P(0, 0, backZ), P(W, 0, backZ), P(W, Hy, backZ), P(0, Hy, backZ)], dark ? 'rgba(255,255,255,.025)' : 'rgba(246,247,249,.7)', grid);
    const sideX = Math.cos(yaw) > 0 ? 0 : W;
    face(ctx, [P(sideX, 0, 0), P(sideX, 0, D), P(sideX, Hy, D), P(sideX, Hy, 0)], dark ? 'rgba(255,255,255,.02)' : 'rgba(246,247,249,.5)', grid);
    for (let v = step; v <= top + 1; v += step) {
      const y = (v / top) * Hy;
      const a = P(0, y, backZ), b = P(W, y, backZ), s = P(sideX, y, backZ === D ? 0 : D);
      ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo((sideX ? b : a).x, (sideX ? b : a).y); ctx.lineTo(s.x, s.y); ctx.stroke();
      const lab = P(sideX === 0 ? 0 : W, y, backZ === D ? 0 : D);
      ctx.fillStyle = ink; ctx.textAlign = sideX === 0 ? 'right' : 'left';
      ctx.fillText(money(v), lab.x + (sideX === 0 ? -8 : 8), lab.y + 4);
    }

    // Bars, far to near; each box's faces far to near.
    const list = boxes().map((b) => ({ ...b, d: P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2).d }));
    list.sort((a, b) => b.d - a.d);
    for (const b of list) {
      const v = (x, y, z) => P(x, y, z);
      const faces = [
        { pts: [v(b.x0, b.y1, b.z0), v(b.x1, b.y1, b.z0), v(b.x1, b.y1, b.z1), v(b.x0, b.y1, b.z1)], f: 1.12 }, // top
        { pts: [v(b.x0, b.y0, b.z0), v(b.x1, b.y0, b.z0), v(b.x1, b.y1, b.z0), v(b.x0, b.y1, b.z0)], f: 0.96 }, // front
        { pts: [v(b.x0, b.y0, b.z1), v(b.x1, b.y0, b.z1), v(b.x1, b.y1, b.z1), v(b.x0, b.y1, b.z1)], f: 0.96 }, // back
        { pts: [v(b.x0, b.y0, b.z0), v(b.x0, b.y0, b.z1), v(b.x0, b.y1, b.z1), v(b.x0, b.y1, b.z0)], f: 0.8 }, // left
        { pts: [v(b.x1, b.y0, b.z0), v(b.x1, b.y0, b.z1), v(b.x1, b.y1, b.z1), v(b.x1, b.y1, b.z0)], f: 0.8 }, // right
      ].map((fc) => ({ ...fc, d: fc.pts.reduce((a, p) => a + p.d, 0) / 4 }))
        .sort((a, b2) => b2.d - a.d);
      const k = b.i === hover ? 0.85 : 1;
      for (const fc of faces) face(ctx, fc.pts, shade(b.color, fc.f * k), b.i === hover ? COL.hover : 'rgba(32,37,45,.18)');
    }

    // Age labels along the front edge, and row labels.
    ctx.fillStyle = ink; ctx.textAlign = 'center';
    data.forEach((d, i) => {
      if (d.age % 5 && i !== 0 && i !== n - 1) return;
      const p = P(i + 0.5, 0, -0.35);
      ctx.fillText(String(d.age), p.x, p.y + 12);
    });
    ctx.font = '600 13px Outfit, sans-serif';
    const lab = (z, text) => { const p = P(sideX === 0 ? W + 0.3 : -0.3, 0, z); ctx.textAlign = sideX === 0 ? 'left' : 'right'; ctx.fillText(text, p.x, p.y + 4); };
    lab(rowZ.current, opts.labels?.current ?? 'Current plan');
    lab(rowZ.proposed, opts.labels?.proposed ?? 'Proposed plan');
  }

  function nearest(px, py) {
    let best = -1, bestD = Infinity;
    data.forEach((d, i) => {
      for (const [z, v] of [[rowZ.current, d.current], [rowZ.proposed, total(d)]]) {
        const top3 = project(i + 0.5, (v / top) * Hy, z);
        const base3 = project(i + 0.5, 0, z);
        // Distance to the bar's vertical segment on screen.
        const t = Math.max(0, Math.min(1, ((px - base3.x) * (top3.x - base3.x) + (py - base3.y) * (top3.y - base3.y)) / (((top3.x - base3.x) ** 2 + (top3.y - base3.y) ** 2) || 1)));
        const qx = base3.x + t * (top3.x - base3.x), qy = base3.y + t * (top3.y - base3.y);
        const dd = Math.hypot(px - qx, py - qy);
        if (dd < bestD) { bestD = dd; best = i; }
      }
    });
    return bestD < 28 ? best : -1;
  }

  function showTip(i, px, py) {
    if (i < 0) { tip.style.display = 'none'; opts.onHover?.(null); return; }
    const d = data[i];
    const diff = total(d) - d.current;
    tip.innerHTML = `<b>Age ${d.age}${d.year ? ` · ${d.year}` : ''}</b><br>
      <span style="color:#C1C4C8">${opts.labels?.current ?? 'Current plan'}:</span> ${money(d.current)}<br>
      <span style="color:#7CC4A0">${opts.labels?.proposed ?? 'Proposed plan'}:</span> ${money(total(d))}<br>
      <span style="color:#C1C4C8;font-size:12px">&nbsp;&nbsp;${opts.labels?.annuity ?? 'Private Pension Account'} ${money(d.annuity)} · Investments ${money(d.invest)}${d.life ? ` · ${opts.labels?.life ?? 'Life insurance'} ${money(d.life)}` : ''}</span>
      ${d.paid ? `<br><span style="color:#C1C4C8;font-size:12px">&nbsp;&nbsp;Lifetime income paid so far: ${money(d.paid)}</span>` : ''}
      <br><span style="font-size:12px;color:${diff >= 0 ? '#7CC4A0' : '#F0B27A'}">${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))} ${diff >= 0 ? 'more' : 'less'} with the proposed plan</span>`;
    tip.style.display = 'block';
    const r = host.getBoundingClientRect();
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(r.width - tw - 6, Math.max(6, px + 14)) + 'px';
    tip.style.top = Math.max(6, py - 20) + 'px';
    opts.onHover?.(d);
  }

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    if (drag) {
      yaw = drag.yaw + (e.clientX - drag.x) * 0.008;
      pitch = Math.max(0.05, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * 0.006));
      tip.style.display = 'none';
      draw();
      return;
    }
    const i = nearest(px, py);
    if (i !== hover) { hover = i; draw(); }
    showTip(i, px, py);
  });
  const end = () => { drag = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag) { hover = -1; tip.style.display = 'none'; draw(); } });
  canvas.addEventListener('dblclick', () => { yaw = YAW; pitch = PITCH; draw(); });
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') yaw -= 0.1; else if (e.key === 'ArrowRight') yaw += 0.1;
    else if (e.key === 'ArrowUp') pitch = Math.min(1.2, pitch + 0.08); else if (e.key === 'ArrowDown') pitch = Math.max(0.05, pitch - 0.08);
    else return;
    e.preventDefault(); draw();
  });
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);
  draw();
  return { redraw: draw };
}
