// Acronym layers for the 2026-12-10 standard: block fills ~80% of the frame width (centred), and each word is its own
// layer so the words can appear one at a time. Writes <prefix>_init.png (sage initials only) and <prefix>_w<k>.png
// (word k only), all transparent 1080x1920, plus <prefix>_scrim.png (soft charcoal blur behind the block).
// Usage: node overlay2.js <prefix> Word1 Word2 ...
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [prefix, ...words] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const lines = words.map((w, k) => `<div class="l"><span class="i">${w[0]}</span><span class="w" id="w${k}">${w.slice(1)}</span></div>`).join('');
  const html = (size) => `<!doctype html><html><head><style>
  @font-face{font-family:'Outfit';font-weight:500;src:url('${f(500)}') format('woff2')}
  @font-face{font-family:'Outfit';font-weight:800;src:url('${f(800)}') format('woff2')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .wrap{position:absolute;inset:0;display:flex;justify-content:center;align-items:center}
  .blk{display:flex;flex-direction:column;position:relative}
  .scrim{position:absolute;inset:-40px -56px;border-radius:60px;background:rgba(32,37,45,.45);filter:blur(34px)}
  .l{position:relative;font-family:'Outfit';font-size:${size}px;line-height:${Math.round(size * 1.06)}px;color:#fff;white-space:nowrap;
     text-shadow:0 3px 4px rgba(32,37,45,.85),0 0 26px rgba(32,37,45,.55)}
  .i{display:inline-block;font-size:.92em;margin-right:0.02em;font-weight:800;color:#5CA581;
     -webkit-text-stroke:${Math.max(2, Math.round(size / 26))}px #20252D;paint-order:stroke fill}
  .w{font-weight:500;letter-spacing:-0.01em}
  </style></head><body><div class="wrap"><div class="blk"><div class="scrim"></div>${lines}</div></div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  // fit: block width = 80% of 1080, block height <= 80% of 1920
  let size = 100;
  for (let it = 0; it < 4; it++) {
    await p.setContent(html(size)); await p.evaluate(() => document.fonts.ready);
    const [w, h] = await p.evaluate(() => { const r = document.querySelector('.blk').getBoundingClientRect(); return [r.width, r.height]; });
    size = Math.floor(size * Math.min(864 / w, 1536 / h));
  }
  await p.setContent(html(size)); await p.evaluate(() => document.fonts.ready);
  if (!(await p.evaluate(() => document.fonts.check("800 40px Outfit") && document.fonts.check("500 40px Outfit")))) { console.error('Outfit failed'); process.exit(1); }
  const show = async (sel) => p.evaluate((sel) => { document.querySelectorAll('.scrim,.i,.w').forEach(e => e.style.visibility = 'hidden'); document.querySelectorAll(sel).forEach(e => e.style.visibility = 'visible'); }, sel);
  await show('.scrim'); await p.screenshot({ path: `${prefix}_scrim.png`, omitBackground: true });
  await show('.i'); await p.screenshot({ path: `${prefix}_init.png`, omitBackground: true });
  for (let k = 0; k < words.length; k++) { await show(`#w${k}`); await p.screenshot({ path: `${prefix}_w${k}.png`, omitBackground: true }); }
  const bb = await p.evaluate(() => { const r = document.querySelector('.blk').getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom].map(Math.round); });
  console.log(prefix, 'size', size, 'block x', bb[0], '-', bb[1], 'y', bb[2], '-', bb[3]);
  await b.close();
})();
