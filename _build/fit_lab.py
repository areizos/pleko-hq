"""Builds fit/lab/fig-lab.js: a copy of fit/fig.js whose limbs can be drawn in several test styles.
Run after changing fit/fig.js:  python3 _build/fit_lab.py"""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'fit/fig.js').read_text()
head = "var FIG = (function () {"
assert head in s
s = s.replace(head, "function makeFIG(STYLE) {", 1)
tail = "})();\nif (typeof module !== 'undefined') module.exports = FIG;"
assert tail in s
s = s.replace(tail, "}\nif (typeof module !== 'undefined') module.exports = makeFIG;")
old = "  function ln(p, q, w, c) {"
assert old in s
s = s.replace(old, "  function lnFlat(p, q, w, c) {", 1)
old = "  function dot(p, r, c) {"
assert old in s
s = s.replace(old, "  function dotFlat(p, r, c) {", 1)
extra = r'''
  /* ---- test styles (lab only) ---- */
  function tone(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = k < 0 ? 0 : 255, a = Math.abs(k);
    return '#' + [r, g, b].map(function (v) { return ('0' + Math.round(v + (t - v) * a).toString(16)).slice(-2); }).join(''); }
  function isBody(c) { return c === C.body || c === C.hot || c === C.far; }
  function cap(p, q, w, k, c, extra) { // tapered capsule from p (width w) to q (width w * k)
    var dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, a = w / 2, b = w * k / 2;
    return '<path d="M' + n1(p[0] + nx * a) + ' ' + n1(p[1] + ny * a) + 'L' + n1(q[0] + nx * b) + ' ' + n1(q[1] + ny * b) + 'A' + n1(b) + ' ' + n1(b) + ' 0 0 0 ' + n1(q[0] - nx * b) + ' ' + n1(q[1] - ny * b) + 'L' + n1(p[0] - nx * a) + ' ' + n1(p[1] - ny * a) + 'A' + n1(a) + ' ' + n1(a) + ' 0 0 0 ' + n1(p[0] + nx * a) + ' ' + n1(p[1] + ny * a) + 'Z" fill="' + c + '"' + (extra || '') + '/>'; }
  function shift(p, d) { return [p[0] - d * 0.6, p[1] - d * 0.8]; }
  function ln(p, q, w, c) {
    if (!STYLE || w < 9 || !isBody(c)) return lnFlat(p, q, w, c);
    var o = '', k = w >= 20 ? 0.74 : 0.8, hi = tone(c, 0.28), lo = tone(c, -0.22);
    if (STYLE === 1) return lnFlat(p, q, w, c) + dotFlat(p, w * 0.24, tone(c, 0.45)) + dotFlat(q, w * 0.16, tone(c, 0.45));
    if (STYLE === 2) return lnFlat(p, q, w, c) + lnFlat(shift(p, w * 0.2), shift(q, w * 0.2), w * 0.34, hi);
    if (STYLE === 3) return cap(p, q, w + 4, k, tone(c, -0.38)) + cap(p, q, w, k, c) + lnFlat(shift(p, w * 0.18), shift(q, w * 0.14), w * 0.22, hi);
    if (STYLE === 4) { o = cap(p, q, w, k, lo) + cap(shift(p, w * 0.1), shift(q, w * 0.08), w * 0.84, k, c) + lnFlat(shift(p, w * 0.24), shift(along(p, q, 0.8), w * 0.18), w * 0.2, hi);
      return o + '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(w * 0.3) + '" fill="none" stroke="' + lo + '" stroke-width="1.5" opacity="0.7"/>'; }
    // 5: bone and muscle. A pale limb, the muscle as a spindle inside it, thin tendons to each joint.
    var pale = c === C.far ? tone(C.far, 0.35) : tone(C.body, 0.62), m0 = along(p, q, 0.2), m1 = along(p, q, 0.72), mid = along(p, q, 0.44);
    o = cap(p, q, w, k, pale) + lnFlat(p, m0, 2.5, c) + lnFlat(m1, q, 2.5, c) + cap(mid, m0, w * 0.7, 0.42, c) + cap(mid, m1, w * 0.7, 0.36, c) + lnFlat(shift(m0, w * 0.1), shift(mid, w * 0.16), w * 0.12, hi);
    return o + dotFlat(p, w * 0.2, '#fff') + '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(w * 0.2) + '" fill="none" stroke="' + C.body + '" stroke-width="1.5"/>';
  }
  function dot(p, r, c) {
    if (!STYLE || STYLE === 1 || r < 6 || !isBody(c)) return dotFlat(p, r, c);
    if (STYLE === 5 && r < 12) return dotFlat(p, r, tone(C.body, 0.62)) + dotFlat(p, r * 0.5, c);
    var o = (STYLE === 3 ? dotFlat(p, r + 2, tone(c, -0.38)) : '') + (STYLE === 4 ? dotFlat(p, r, tone(c, -0.22)) + dotFlat(shift(p, r * 0.12), r * 0.88, c) : dotFlat(p, r, c));
    return o + dotFlat(shift(p, r * 0.4), r * 0.32, tone(c, 0.3));
  }
  function shadow() { return STYLE >= 2 ? '<ellipse cx="160" cy="' + (GROUND + 3) + '" rx="78" ry="5" fill="#14302F" opacity="0.09"/>' : ''; }
'''
anchor = "  function box(x, y, w, h, r, c) {"
assert anchor in s
s = s.replace(anchor, extra + anchor, 1)
old = "stroke-linecap=\"round\"/>') + inner + '</svg>';"
assert old in s
s = s.replace(old, "stroke-linecap=\"round\"/>' + shadow()) + inner + '</svg>';")
(root / 'fit/lab/fig-lab.js').write_text("/* BUILT by _build/fit_lab.py from fit/fig.js. Do not edit by hand. Lab only: test drawing styles. */\n" + s)
print('ok')
