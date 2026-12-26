/* Draws the app icon and the plain opening screen from ../../fit/icon.svg. Run: node icons.cjs (needs Playwright). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const svg = fs.readFileSync(path.join(__dirname, '../../fit/icon.svg'), 'utf8');
const res = path.join(__dirname, 'android/app/src/main/res'), ass = path.join(__dirname, 'ios/App/App/Assets.xcassets');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  async function draw(file, w, h, css, inner, clear) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;display:grid;place-items:center;${css}}svg{display:block}</style>${inner || ''}`);
    await p.screenshot({ path: file, omitBackground: !!clear });
  }
  const at = s => svg.replace('<svg ', `<svg width="${s}" height="${s}" `), bare = s => at(s).replace(/<rect[^>]*\/>/, '');
  await draw(ass + '/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, '', at(1024));
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) await draw(ass + '/Splash.imageset/' + f, 2732, 2732, 'background:#FAF8F5');
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const dir = res + '/mipmap-' + d, s = 48 * k, f = 108 * k;
    await draw(dir + '/ic_launcher.png', s, s, '', `<div style="border-radius:22%;overflow:hidden">${at(s)}</div>`, true);
    await draw(dir + '/ic_launcher_round.png', s, s, '', `<div style="border-radius:50%;overflow:hidden">${at(s)}</div>`, true);
    await draw(dir + '/ic_launcher_foreground.png', f, f, '', bare(f * 0.62), true);
  }
  for (const d of fs.readdirSync(res).filter(x => x.startsWith('drawable') && fs.existsSync(res + '/' + x + '/splash.png'))) {
    const b2 = fs.readFileSync(res + '/' + d + '/splash.png'); await draw(res + '/' + d + '/splash.png', b2.readUInt32BE(16), b2.readUInt32BE(20), 'background:#FAF8F5');
  }
  await b.close();
})();
