// Render Hakeem's opening-title box (his manual-post look) as a transparent 1080x1920 PNG.
// Usage: node title_card.js <out.png> <centerY> <fontPx> "Line one" ["Line two"]
// Look (from his own posts, 2026-12-08): solid black box, square corners, white Outfit 300, title case, centred.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [out, cy, size, ...lines] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<!doctype html><html><head><style>
  @font-face{font-family:'Outfit';font-weight:300;src:url('${f(300)}') format('woff2')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .box{position:absolute;left:50%;top:${cy}px;transform:translate(-50%,-50%);background:#000;color:#fff;
       font-family:'Outfit';font-weight:300;font-size:${size}px;line-height:1.22;text-align:center;
       padding:${Math.round(size * 0.3)}px ${Math.round(size * 0.5)}px;white-space:nowrap;letter-spacing:.005em}
  </style></head><body><div class="box">${lines.map(esc).join('<br>')}</div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  if (!(await p.evaluate(() => document.fonts.check("300 40px Outfit")))) { console.error('Outfit failed to load'); process.exit(1); }
  const r = await p.evaluate(() => { const r = document.querySelector('.box').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  await p.screenshot({ path: out, omitBackground: true });
  console.log(JSON.stringify({ box: r }));
  await b.close();
})();
