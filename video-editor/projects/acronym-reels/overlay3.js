// Acronym layers matching Hakeem's posted LEGACY acronym (2026-12-10 standard): left-aligned stack at x=140, block
// ~80% of the frame width, vertically centred, Outfit 600 white words with sage initials in a fixed column.
// Writes <prefix>_l<k>.png (line k: initial + word), transparent 1080x1920, and prints JSON with size and line-0 box.
// Usage: node overlay3.js <prefix> Word1 Word2 ...
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [prefix, ...words] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const lines = words.map((w, k) => `<div class="l" id="l${k}"><span class="i">${w[0]}</span><span class="w">${w.slice(1)}</span></div>`).join('');
  const html = (size, col) => `<!doctype html><html><head><style>
  @font-face{font-family:'Outfit';font-weight:600;src:url('${f(600)}') format('woff2')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .blk{position:absolute;left:140px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column}
  .l{font-family:'Outfit';font-weight:600;font-size:${size}px;line-height:${Math.round(size * 1.04)}px;color:#fff;white-space:nowrap;
     text-shadow:0 2px 4px rgba(32,37,45,.8),0 0 18px rgba(32,37,45,.5)}
  .i{display:inline-block;width:${col}px;color:#5CA581}
  </style></head><body><div class="blk">${lines}</div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const measure = async (size, col) => {
    await p.setContent(html(size, col)); await p.evaluate(() => document.fonts.ready);
    return p.evaluate(() => {
      const iw = Math.max(...[...document.querySelectorAll('.i')].map(e => { const s = document.createElement('span'); s.textContent = e.textContent; s.style.font = getComputedStyle(e).font; document.body.appendChild(s); const w = s.getBoundingClientRect().width; s.remove(); return w; }));
      const r = document.querySelector('.blk').getBoundingClientRect();
      const ww = Math.max(...[...document.querySelectorAll('.l')].map(e => e.scrollWidth));
      return [iw, ww, r.height];
    });
  };
  let size = 150, col = 120;
  for (let it = 0; it < 5; it++) {
    const [iw, ww, h] = await measure(size, col);
    col = Math.ceil(iw + size * 0.04);
    size = Math.floor(size * Math.min(800 / ww, 1300 / h));
  }
  await measure(size, col);
  if (!(await p.evaluate(() => document.fonts.check("600 40px Outfit")))) { console.error('Outfit failed'); process.exit(1); }
  for (let k = 0; k < words.length; k++) {
    await p.evaluate((k) => document.querySelectorAll('.l').forEach((e, j) => e.style.visibility = j === k ? 'visible' : 'hidden'), k);
    await p.screenshot({ path: `${prefix}_l${k}.png`, omitBackground: true });
  }
  const box = await p.evaluate(() => { const e = document.getElementById('l0'); const r = e.getBoundingClientRect(); return [r.left, r.top, r.left + e.scrollWidth, r.bottom].map(Math.round); });
  console.log(JSON.stringify({ size, col, box }));
  await b.close();
})();
