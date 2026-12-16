// Render <deck>/slide-N.html -> <deck>/slides/slide-N.png (1080x1350); asserts Outfit loaded.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const deck of ['market', 'funds']) {
    const dir = path.join(__dirname, deck);
    const n = fs.readdirSync(dir).filter(f => /^slide-\d+\.html$/.test(f)).length;
    for (let i = 1; i <= n; i++) {
      await page.goto('file://' + path.join(dir, `slide-${i}.html`));
      await page.evaluate(() => document.fonts.ready);
      const ok = await page.evaluate(() => ['300', '600', '700'].map(w => document.fonts.check(`${w} 40px "Outfit"`)));
      if (ok.includes(false)) throw new Error(`${deck} ${i}: Outfit not loaded ${ok}`);
      const over = await page.evaluate(() => [...document.querySelectorAll('.glass')].some(g => { const r = g.getBoundingClientRect(); return r.top < 110 || r.bottom > 1350; }));
      if (over) console.log(`WARN ${deck} ${i}: card outside frame`);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(dir, 'slides', `slide-${i}.png`) });
    }
    console.log('rendered', deck, n);
  }
  await browser.close();
})();
