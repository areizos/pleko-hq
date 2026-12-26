/* Makes fit/musclemap-data.js: the muscle drawings for pleko Fit's muscle map.
   The shapes come from the open-source package react-native-body-highlighter (MIT, see fit/musclemap-LICENSE.txt).
   Run it only when the drawing itself has to change:
     mkdir /tmp/mm && cd /tmp/mm && npm i svgpath react-native-body-highlighter@3.2.0
     NODE_PATH=/tmp/mm/node_modules node <repo>/_build/fit_musclemap.mjs /tmp/mm/node_modules/react-native-body-highlighter
   It simplifies every shape to plain "M L C Q Z" steps with whole coordinates listed in pairs, so the app can reshape them without a library. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const svgpath = require('svgpath');
const pkg = process.argv[2];
const A = n => require(path.join(pkg, 'dist/assets', n + '.js'))[n];
const wrap = f => Object.fromEntries([...fs.readFileSync(path.join(pkg, 'dist/components', f), 'utf8').matchAll(/side === "(front|back)" && \(<[^>]*? d="([^"]+)"/g)].map(m => [m[1], m[2]]));
const KEY = { chest: 'chest', deltoids: 'shoulders', biceps: 'biceps', triceps: 'triceps', forearm: 'forearms', abs: 'core', obliques: 'obliques', trapezius: 'upperback', 'upper-back': 'upperback', 'lower-back': 'lowerback', gluteal: 'glutes', quadriceps: 'quads', hamstring: 'hamstrings', adductors: 'innerthighs', calves: 'calves' };
function plain(d) {
  let out = '';
  svgpath(d).abs().unarc().unshort().iterate((g, i, x, y) => {
    const c = g[0];
    if (c === 'Z' || c === 'z') { out += 'Z'; return; }
    const n = c === 'H' ? [g[1], y] : c === 'V' ? [x, g[1]] : g.slice(1);
    out += (c === 'H' || c === 'V' ? 'L' : c) + n.map(v => Math.round(v * 10) / 10).join(' ');
  });
  return out;
}
function box(d) { const n = d.match(/-?[\d.]+/g).map(Number); let b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < n.length; i += 2) { b[0] = Math.min(b[0], n[i]); b[1] = Math.min(b[1], n[i + 1]); b[2] = Math.max(b[2], n[i]); b[3] = Math.max(b[3], n[i + 1]); } return b.map(Math.round); }
function side(parts, border, keepHair) {
  const edge = plain(border), list = [];
  for (const p of parts) {
    if (p.slug === 'hair' && !keepHair) continue;
    const all = [...(p.path.left || []), ...(p.path.right || []), ...(p.path.common || [])];
    list.push([p.slug === 'hair' ? 'hair' : KEY[p.slug] || '', all.map(plain).join('')]);
  }
  return { box: box(edge), edge, parts: list };
}
const mb = wrap('SvgMaleWrapper.js'), fb = wrap('SvgFemaleWrapper.js');
const data = {
  m: { f: side(A('bodyFront'), mb.front, true), b: side(A('bodyBack'), mb.back, true) },
  f: { f: side(A('bodyFemaleFront'), fb.front, false), b: side(A('bodyFemaleBack'), fb.back, false) }
};
const here = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(here, '../fit/musclemap-data.js'), '/* pleko Fit: the muscle drawings. Made by _build/fit_musclemap.mjs, do not edit by hand.\n   Shapes from react-native-body-highlighter, (c) 2022 ELABBASSI Hicham, MIT licence: see musclemap-LICENSE.txt. */\nwindow.PlekoMuscleData=' + JSON.stringify(data) + ';\n');
console.log(Object.entries(data).map(([k, v]) => k + ': ' + v.f.parts.length + ' + ' + v.b.parts.length + ' parts, boxes ' + v.f.box + ' | ' + v.b.box).join('\n'));
