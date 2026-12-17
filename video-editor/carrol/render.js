// node render.js OUTDIR : slide-N.html -> slide-N.png (1080x1350); fails if Outfit did not load
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const dir = path.resolve(process.argv[2]); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const files = fs.readdirSync(dir).filter(f => /^slide-\d+\.html$/.test(f)).sort((a, c) => parseInt(a.slice(6)) - parseInt(c.slice(6)));
  for (const f of files) {
    await p.goto('file://' + path.join(dir, f)); await p.evaluate(() => document.fonts.ready);
    if (!(await p.evaluate(() => document.fonts.check('600 76px "Outfit"')))) throw new Error(f + ': Outfit not loaded');
    await p.screenshot({ path: path.join(dir, f.replace('.html', '.png')) });
  }
  await b.close(); console.log('rendered', files.length);
})();
