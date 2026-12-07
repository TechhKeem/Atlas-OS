// Render a transparent 1080x1920 PNG of one acronym block (Outfit; sage initials, white words).
// Usage: node overlay.js <out.png> <unused> <fontPx> [--fit=0.75] [--show=k] Word1 Word2 ...
//   --fit=0.75  scale the type so the block fills ~75% of the frame (widest line ~75% of the width, block at most
//               75% of the height), centred (Hakeem, 2026-12-07). Without it, fontPx is used as given.
//   --show=k    only the first k lines are visible (the rest keep their place), for the line-by-line intro build.
// Prints JSON: { size, block:[top,bottom,left,right], lines:[centre y of each line] }.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, top, size0, ...rest] = process.argv.slice(2);
  const opt = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
  const words = rest.filter((a) => !a.startsWith('--'));
  const show = opt.show ? Number(opt.show) : words.length;
  let size = Number(size0);
  const f = (w) => 'data:font/woff2;base64,' + require('fs').readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const page = (size) => {
  const lines = words.map((w, k) => `<div class="l"${k >= show ? ' style="visibility:hidden"' : ''}><span class="i">${w[0]}</span><span class="w">${w.slice(1)}</span></div>`).join('');
  return `<!doctype html><html><head><style>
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
  };
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const measure = () => p.evaluate(() => { const r = document.querySelector('.blk').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  await p.setContent(page(size));
  await p.evaluate(() => document.fonts.ready);
  if (opt.fit) {
    // Two passes: the block scales almost linearly with the type size.
    for (let pass = 0; pass < 2; pass++) {
      const m = await measure();
      size = Math.floor(size * Math.min((1080 * Number(opt.fit)) / m.w, (1920 * Number(opt.fit)) / m.h));
      await p.setContent(page(size));
      await p.evaluate(() => document.fonts.ready);
    }
  }
  const ok = await p.evaluate(() => document.fonts.check("800 40px Outfit") && document.fonts.check("500 40px Outfit"));
  if (!ok) { console.error('Outfit failed to load'); process.exit(1); }
  const geo = await p.evaluate(() => {
    const r = document.querySelector('.blk').getBoundingClientRect();
    return { block: [r.top, r.bottom, r.left, r.right].map(Math.round),
      lines: [...document.querySelectorAll('.l')].map((l) => { const q = l.getBoundingClientRect(); return Math.round((q.top + q.bottom) / 2); }) };
  });
  await p.screenshot({ path: out, omitBackground: true });
  console.log(JSON.stringify({ out, size, ...geo }));
  await b.close();
})();
