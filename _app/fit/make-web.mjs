/* Copies the live pleko Fit files into www/, the folder that goes inside the iPhone and Android app.
   Nothing in /fit/ is changed. The few differences the app needs are made here, on the copy,
   and the script stops if a line it expects is no longer there. Run it with: npm run sync */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..'), www = join(here, 'www');
const WEB = 'https://360.pleko.es/fit/beta/';

function swap(text, from, to, times, file) {
  const n = text.split(from).length - 1;
  if (n !== times) throw new Error(`${file}: expected ${times} × "${from}", found ${n}. Update make-web.mjs.`);
  return text.split(from).join(to);
}
function copy(from, to = from) { mkdirSync(dirname(join(www, to)), { recursive: true }); cpSync(join(root, from), join(www, to)); }

rmSync(www, { recursive: true, force: true });
['fit/fig.js', 'fit/fit.css', 'fit/icon.svg', 'fit/apple-touch-icon.png', 'fit/beta/app.css', 'fit/beta/version.json',
  'kit/feedback/feedback.js', 'kit/feedback/feedback.css', 'fonts/source-sans-3-latin.woff2', 'fonts/literata-latin.woff2'].forEach(f => copy(f));

let js = readFileSync(join(root, 'fit/beta/app.js'), 'utf8');
// Invite links must point at the website, not at the inside of the app.
js = swap(js, 'location.origin + location.pathname', `'${WEB}'`, 2, 'app.js');
// The web manifest is for browsers only.
js = swap(js, 'if (!IOS) { var mf', 'if (false) { var mf', 1, 'app.js');
writeFileSync(join(www, 'fit/beta/app.js'), js);

let html = readFileSync(join(root, 'fit/beta/index.html'), 'utf8');
html = swap(html, '<script src="../fig.js', '<script src="native.js"></script>\n<script src="../fig.js', 1, 'index.html');
writeFileSync(join(www, 'fit/beta/index.html'), html);
cpSync(join(here, 'native.js'), join(www, 'fit/beta/native.js'));

// Capacitor opens www/index.html, so that page only hands over to the real one.
writeFileSync(join(www, 'index.html'), '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>pleko Fit</title><script src="open.js"></script></head><body></body></html>\n');
writeFileSync(join(www, 'open.js'), "location.replace('fit/beta/index.html');\n");
console.log('www/ is ready (pleko Fit version ' + JSON.parse(readFileSync(join(www, 'fit/beta/version.json'), 'utf8')).v + ').');
