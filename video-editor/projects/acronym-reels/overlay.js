// Render a transparent 1080x1920 PNG of one acronym block (Outfit; sage initials, white words).
// Usage: node overlay.js <out.png> <unused> <fontPx> Word1 Word2 ...
// Block is centred in the frame (matches Hakeem's original Acronym reel: 96px words, ~101px line pitch).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, top, size, ...words] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + require('fs').readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const lines = words.map(w => `<div class="l"><span class="i">${w[0]}</span><span class="w">${w.slice(1)}</span></div>`).join('');
  const html = `<!doctype html><html><head><style>
  @font-face{font-family:'Outfit';font-weight:500;src:url('${f(500)}') format('woff2')}
  @font-face{font-family:'Outfit';font-weight:800;src:url('${f(800)}') format('woff2')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .wrap{position:absolute;inset:0;display:flex;justify-content:center;align-items:center}
  .blk{display:flex;flex-direction:column;position:relative}
  .blk::before{content:'';position:absolute;inset:-34px -46px;border-radius:48px;background:rgba(32,37,45,.42);filter:blur(28px);z-index:-1}
  .l{font-family:'Outfit';font-size:${size}px;line-height:${Math.round(size * 1.05)}px;color:#fff;white-space:nowrap;
     text-shadow:0 2px 3px rgba(32,37,45,.85),0 0 22px rgba(32,37,45,.55)}
  .i{display:inline-block;width:${Math.round(size * 0.68)}px;font-size:.9em;font-weight:800;color:#5CA581;
     -webkit-text-stroke:${Math.max(2, Math.round(size / 28))}px #20252D;paint-order:stroke fill}
  .w{font-weight:500;letter-spacing:-0.01em}
  </style></head><body><div class="wrap"><div class="blk">${lines}</div></div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  const ok = await p.evaluate(() => document.fonts.check("800 40px Outfit") && document.fonts.check("500 40px Outfit"));
  if (!ok) { console.error('Outfit failed to load'); process.exit(1); }
  const bb = await p.evaluate(() => { const r = document.querySelector('.blk').getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right].map(Math.round); });
  await p.screenshot({ path: out, omitBackground: true });
  console.log(out, 'block y', bb[0], '-', bb[1], 'x', bb[2], '-', bb[3]);
  await b.close();
})();
