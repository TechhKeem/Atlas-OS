// Render the six logo chips (white glass circles, brand-colour marks) to transparent PNGs for the orbit.
// Marks: simple-icons (CC0) paths; Microsoft drawn as its four squares. Usage: node logos.js <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const dir = path.join(__dirname, 'logos'), out = process.argv[2];
const icon = (n, color) => fs.readFileSync(path.join(dir, n + '.svg'), 'utf8').replace('<svg ', `<svg fill="${color}" `);
const LOGOS = {
  nvidia: icon('nvidia', '#76B900'), apple: icon('apple', '#20252D'), google: icon('google', '#4285F4'),
  amazon: icon('amazon', '#FF9900'), spacex: icon('spacex', '#20252D'),
  microsoft: '<svg viewBox="0 0 24 24"><rect x="0" y="0" width="11.2" height="11.2" fill="#F25022"/><rect x="12.8" y="0" width="11.2" height="11.2" fill="#7FBA00"/><rect x="0" y="12.8" width="11.2" height="11.2" fill="#00A4EF"/><rect x="12.8" y="12.8" width="11.2" height="11.2" fill="#FFB900"/></svg>',
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 300, height: 300 } });
  for (const [n, svg] of Object.entries(LOGOS)) {
    const w = n === 'spacex' ? 190 : 128;
    await p.setContent(`<html><body style="margin:0;background:transparent"><div style="position:absolute;left:20px;top:20px;width:260px;height:260px;border-radius:50%;
      background:radial-gradient(circle at 35% 30%,#FFFFFF,#F1F3F5);border:3px solid rgba(255,255,255,.9);box-shadow:0 14px 34px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center"><div style="width:${w}px;height:${w}px;display:flex;align-items:center">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`);
    await p.screenshot({ path: path.join(out, `logo_${n}.png`), omitBackground: true });
  }
  await b.close(); console.log('logos written');
})();
