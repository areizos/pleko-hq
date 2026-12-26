#!/usr/bin/env python3
"""Builds /fit/lab/next/: the coming version of pleko Fit with made-up workouts, for Alex to try before it goes live.
It never touches the phone's real data (its memory is replaced) and never calls the server. Run from the repo root,
delete the folder once the version is live."""
import json, os, re, shutil
OUT = 'fit/lab/next'; os.makedirs(OUT, exist_ok=True)
def swap(t, a, b, n=1):
    assert t.count(a) == n, f'{a!r}: {t.count(a)}'
    return t.replace(a, b)
js = open('fit/beta/app.js').read().replace('localStorage.', 'MEMORY.')
assert 'localStorage' not in js
js, n = re.subn(r"return fetch\(SRV \+ path.*?\n.*?\n", 'return PRETEND(path, body);\n', js)
assert n == 1
js = swap(js, 'function checkVersion() {', 'function checkVersion() { return;')
js = swap(js, "look: LS.get('look'),", "base: '../../', look: LS.get('look'),")
js = swap(js, "(IOS || DROID) && !SAVED", "false && !SAVED")
open(f'{OUT}/app.js', 'w').write(js)
for f in ('fit/fig.js', 'fit/beta/app.css', 'fit/beta/progress.js', 'fit/musclemap-data.js', 'fit/musclemap.js', 'fit/muscle3d.js'): shutil.copy(f, OUT)
v = json.load(open('fit/beta/version.json'))['v']
html = open('fit/beta/index.html').read()
html = re.sub(r"connect-src [^;]+; ", "connect-src 'self'; ", html)
html = html.replace('<title>pleko Fit</title>', '<title>pleko Fit: what comes next (made-up numbers)</title>')
html = re.sub(r'<script src="[^\n]+\n', '', html).replace('../../kit/', '../../../kit/').replace('../../fonts/', '../../../fonts/')
html = html.replace('href="../icon', 'href="../../icon').replace('href="../apple', 'href="../../apple').replace('href="../fit.css', 'href="../../fit.css').replace('href="../musclemap', 'href="../../musclemap')
html = html.replace('<main id="app">', '<p class="mute" id="note">Try-out with made-up workouts. Nothing you do here is saved.</p>\n<main id="app">')
s = ''.join(f'<script src="{x}?v={v}"></script>\n' for x in ('sample.js', 'fig.js', 'musclemap-data.js', 'musclemap.js', 'muscle3d.js', 'progress.js', 'app.js'))
open(f'{OUT}/index.html', 'w').write(html.replace('</body>', s + '</body>'))
print('built', OUT, 'v', v)
