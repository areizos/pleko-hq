/* Draws the app icon (square, full bleed: iPhone rounds the corners itself) and the opening screen from ../../favicon.svg. Run: node icons.cjs (needs Playwright). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const svg = fs.readFileSync(path.join(__dirname, '../../favicon.svg'), 'utf8').split('rx="112"').join('rx="0"');
const ass = path.join(__dirname, 'ios/App/App/Assets.xcassets');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  async function draw(file, w, h, css, inner) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;display:grid;place-items:center;${css}}svg{display:block}</style>${inner || ''}`);
    await p.screenshot({ path: file });
  }
  const at = s => svg.replace('<svg ', `<svg width="${s}" height="${s}" `);
  await draw(ass + '/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, '', at(1024));
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) await draw(ass + '/Splash.imageset/' + f, 2732, 2732, 'background:#F4F6F3');
  await b.close();
})();
