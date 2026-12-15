// Render Hakeem's opening-title box (his manual-post look) as a transparent 1080x1920 PNG.
// Usage: node title_card.js <out.png> <centerY> <fontPx> "Line one" ["Line two"]
// Look (Hakeem, 2026-12-10, standard): BOLD brand title so it stands out on the black-and-white first frame:
// charcoal #20252D rounded box, white Outfit 800, words wrapped in *stars* in sage #8FD6AE. TITLE_STYLE=light gives the
// older manual-post look (black square box, Outfit 300).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [out, cy, size, ...lines] = process.argv.slice(2);
  const f = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', `outfit-latin-${w}-normal.woff2`)).toString('base64');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const light = process.env.TITLE_STYLE === 'light';
  const W = light ? 300 : 800;
  const mark = (s) => esc(s).replace(/\*([^*]+)\*/g, light ? '$1' : '<span style="color:#8FD6AE">$1</span>');
  const html = `<!doctype html><html><head><style>
  @font-face{font-family:'Outfit';font-weight:${W};src:url('${f(W)}') format('woff2')}
  html,body{margin:0;width:1080px;height:1920px;background:transparent}
  .box{position:absolute;left:50%;top:${cy}px;transform:translate(-50%,-50%);background:${light ? '#000' : '#20252D'};color:#fff;border-radius:${light ? 0 : Math.round(size * 0.32)}px;box-shadow:${light ? 'none' : '0 14px 40px rgba(0,0,0,.45)'};
       font-family:'Outfit';font-weight:${W};font-size:${size}px;line-height:${light ? 1.22 : 1.08};text-align:center;
       padding:${Math.round(size * 0.3)}px ${Math.round(size * 0.5)}px;white-space:nowrap;letter-spacing:${light ? '.005em' : '-.005em'}}
  </style></head><body><div class="box">${lines.map(mark).join('<br>')}</div></body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  if (!(await p.evaluate((w) => document.fonts.check(w + ' 40px Outfit'), W))) { console.error('Outfit failed to load'); process.exit(1); }
  const r = await p.evaluate(() => { const r = document.querySelector('.box').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  await p.screenshot({ path: out, omitBackground: true });
  console.log(JSON.stringify({ box: r }));
  await b.close();
})();
