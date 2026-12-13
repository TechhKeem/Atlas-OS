// Render one text beat of a "short reel + text" (template H) as a transparent 1080x1920 PNG.
// node text.js <out.png> <centerY> <fontPx> "line|line" ; *word* = sage keyword
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const [out, cy, size, text] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lines = text.split('|').map((s) => esc(s).replace(/\*([^*]+)\*/g, '<span style="color:#8FD6AE">$1</span>'));
  const html = `<!doctype html><html><head><style>
  @font-face{font-family:Outfit;font-weight:600;src:url('${f(600)}')}@font-face{font-family:Outfit;font-weight:800;src:url('${f(800)}')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .b{position:absolute;left:50%;top:${cy}px;transform:translate(-50%,-50%);background:rgba(32,37,45,.88);color:#fff;border-radius:${Math.round(size*.36)}px;
     font:600 ${size}px/1.22 Outfit;text-align:center;padding:${Math.round(size*.42)}px ${Math.round(size*.62)}px;white-space:nowrap;box-shadow:0 12px 36px rgba(0,0,0,.4)}
  </style></head><body><div class="b">${lines.join('<br>')}</div></body></html>`;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  if (!(await p.evaluate(() => document.fonts.check('600 40px Outfit')))) { console.error('Outfit failed'); process.exit(1); }
  const r = await p.evaluate(() => { const r = document.querySelector('.b').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  await p.screenshot({ path: out, omitBackground: true }); console.log(JSON.stringify(r)); await b.close();
})();
