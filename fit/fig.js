/* pleko Fit figures. One side-view figure drawn from a few joint points.
   Knees and elbows are worked out automatically, so a pose is a handful of numbers
   and any start position can glide into its end position. */
var FIG = (function () {
  'use strict';
  var L = { thigh: 54, shin: 52, upper: 36, fore: 34, head: 13 };
  var C = { body: '#1E8C8A', far: '#9FD3D0', hot: '#CC5500', kit: '#8A8178', kitSoft: '#DDD6CC', line: '#E3DCD2' };
  var W = 320, H = 250, GROUND = 232;

  function ik(a, b, l1, l2, s) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5));
    var k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), ux = dx / d, uy = dy / d;
    return [a[0] + ux * k - uy * h * s, a[1] + uy * k + ux * h * s];
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /* arc: a jump. Lifts the whole pose by up to `arc` units, highest halfway between the two poses. */
  function lift(p, arc, t, keys) {
    if (!arc) return p;
    var d = arc * Math.sin(Math.PI * t);
    keys.forEach(function (k) { if (Array.isArray(p[k])) p[k] = [p[k][0], p[k][1] - d]; else if (typeof p[k] === 'number') p[k] -= d; });
    return p;
  }
  function mix(A, B, t) {
    var o = {};
    for (var k in A) {
      var a = A[k], b = B[k] === undefined ? a : B[k];
      o[k] = Array.isArray(a) ? a.map(function (v, i) { return lerp(v, b[i], t); }) : (typeof a === 'number' ? lerp(a, b, t) : a);
    }
    return o;
  }
  function n1(v) { return v.toFixed(1); }
  function lnFlat(p, q, w, c) { return '<line x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function dotFlat(p, r, c) { return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + r + '" fill="' + c + '"/>'; }

  /* Outlined style (Alex's pick, 26 Dec 2026): body parts are tapered, with a dark outline and a light streak,
     so overlapping limbs stay readable. Equipment and thin lines stay flat. */
  function tone(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = k < 0 ? 0 : 255, a = Math.abs(k);
    return '#' + [r, g, b].map(function (v) { return ('0' + Math.round(v + (t - v) * a).toString(16)).slice(-2); }).join(''); }
  function isBody(c) { return c === C.body || c === C.hot || c === C.far; }
  function cap(p, q, w, k, c) { // tapered capsule from p (width w) to q (width w * k)
    var dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, a = w / 2, b = w * k / 2;
    return '<path d="M' + n1(p[0] + nx * a) + ' ' + n1(p[1] + ny * a) + 'L' + n1(q[0] + nx * b) + ' ' + n1(q[1] + ny * b) + 'A' + n1(b) + ' ' + n1(b) + ' 0 0 0 ' + n1(q[0] - nx * b) + ' ' + n1(q[1] - ny * b) + 'L' + n1(p[0] - nx * a) + ' ' + n1(p[1] - ny * a) + 'A' + n1(a) + ' ' + n1(a) + ' 0 0 0 ' + n1(p[0] + nx * a) + ' ' + n1(p[1] + ny * a) + 'Z" fill="' + c + '"/>'; }
  function shift(p, d) { return [p[0] - d * 0.6, p[1] - d * 0.8]; }
  function ln(p, q, w, c) {
    if (w < 9 || !isBody(c)) return lnFlat(p, q, w, c);
    var k = w >= 20 ? 0.74 : 0.8;
    return cap(p, q, w + 4, k, tone(c, -0.38)) + cap(p, q, w, k, c) + lnFlat(shift(p, w * 0.18), shift(q, w * 0.14), w * 0.22, tone(c, 0.28));
  }
  function dot(p, r, c) {
    if (r < 6 || !isBody(c)) return dotFlat(p, r, c);
    return dotFlat(p, r + 2, tone(c, -0.38)) + dotFlat(p, r, c) + dotFlat(shift(p, r * 0.4), r * 0.32, tone(c, 0.3));
  }
  function box(x, y, w, h, r, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>'; }
  function along(p, q, t) { return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }
  function off(p, q, d) { var dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; return [-dy / n * d, dx / n * d]; }
  function strip(p, q, t0, t1, d, w, c) { var o = off(p, q, d), a = along(p, q, t0), b = along(p, q, t1); return ln([a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], w, c); }

  /* Body types (26 Dec 2026): [arms, legs, trunk] as a share of today's widths, then shoulders and hips wider (+) or narrower (-) in the front view. At the end: 1 = woman (a waist and a bob), 2 = man with short hair. */
  var BUILDS = { now: [1, 1, 1, 0, 0], slimmer: [0.86, 0.86, 0.8, -1, -1], slim: [0.76, 0.76, 0.62, -2, -2], athletic: [0.86, 0.84, 0.7, 1, -3, 2], athleticw: [0.76, 0.8, 0.56, -2.5, 0.5, 1], fuller: [1.06, 1.06, 1.2, 0, 3] };
  /* The bob, drawn around the middle of the head (radius 13): behind the head, over the forehead, and seen from behind. */
  var BOB = {
    under: 'M-13 15C-19 10 -20 -16 0 -18C20 -16 19 10 13 15C10 17 7 15 7 12L-7 12C-7 15 -10 17 -13 15Z',
    over: 'M-14 3C-19 -12 -10 -18 0 -18C10 -18 19 -12 14 3C13 -4 10 -8 5 -10C0 -6 -7 -4 -11 -5C-13 -3 -14 0 -14 3Z',
    back: 'M-14 14C-20 6 -19 -17 0 -18C19 -17 20 6 14 14C7 18 -7 18 -14 14Z'
  };
  /* The man's short hair, same way: over the forehead, and seen from behind. */
  var CROP = {
    over: 'M-13.6 -1C-16 -11 -9 -16 0 -16C9 -16 16 -11 13.6 -1C12.5 -6 9.5 -9 4.5 -10C-1 -9.2 -7 -8.4 -10.6 -6.6C-12.4 -5 -13.2 -3 -13.6 -1Z',
    back: 'M-13.8 3C-17 -10 -9 -16 0 -16C9 -16 17 -10 13.8 3C8 8.5 -8 8.5 -13.8 3Z'
  };
  /* The same two haircuts from the side, drawn facing right. */
  var SIDE = {
    1: 'M10.5 -8C8 -15.5 1 -18.5 -6 -17C-14 -15 -18.5 -8 -17.5 2C-17 8 -15 13 -12 15.5C-8 17 -4.5 15.5 -4 12C-3.5 7 -4.5 2 -3 -2C-1 -6 3 -8 7 -8C8.5 -8 9.5 -8 10.5 -8Z',
    2: 'M10 -9.5C7 -15 0 -16.5 -5 -15.5C-12 -14 -16.5 -8 -15 0C-14.5 3 -13.5 5 -12 6.5C-11.5 3 -10 0 -7.5 -2C-6 -6 -1 -9 4 -8.5C6.5 -8.5 8.5 -9 10 -9.5Z'
  };
  var SHINE = '<path d="M-9 -11.5C-6.5 -14 -3 -15 1 -15" fill="none" stroke-width="2.2" stroke-linecap="round" ';
  var HAIR_TOP = 18; // how far hair reaches above the middle of the head

  /* pose: hip, sh (shoulder), hand, foot, toe [dx,dy], kb / eb = which way knee / elbow bends (1 or -1).
     Optional second limbs: hand2, foot2 (drawn lighter, behind). */
  function figure(p, ex, build) {
    var hot = ex.hot || {}, s = '';
    var B = BUILDS[build] || BUILDS.now, wa = B[0], wl = B[1], wt = build ? 0.45 + 0.55 * B[2] : 1, hairdo = B[5];
    function w(v, k) { return k === 1 ? v : Math.max(9.2, v * k); }   // limbs thinner than 9 lose their outline, so stop there
    var f1 = p.fs || 1, f2 = p.fs2 || 1;
    var knee = ik(p.hip, p.foot, L.thigh * f1, L.shin * f1, p.kb), elbow = ik(p.sh, p.hand, L.upper, L.fore, p.eb);
    var tx = p.sh[0] - p.hip[0], ty = p.sh[1] - p.hip[1], tn = Math.hypot(tx, ty) || 1;
    var head = [p.sh[0] + tx / tn * 25 + (p.nod || 0) * (-ty / tn), p.sh[1] + ty / tn * 25 + (p.nod || 0) * (tx / tn)];
    var toe = [p.foot[0] + p.toe[0], p.foot[1] + p.toe[1]];
    var J = { knee: knee, elbow: elbow, head: head, toe: toe };
    if (ex.back) s += ex.back(p, J);
    if (p.foot2) { var k2 = ik(p.hip, p.foot2, L.thigh * f2, L.shin * f2, p.kb2 || p.kb), t2 = p.toe2 || p.toe; s += ln(p.hip, k2, w(21, wl), C.far) + ln(k2, p.foot2, w(15, wl), C.far) + ln(p.foot2, [p.foot2[0] + t2[0], p.foot2[1] + t2[1]], w(10, wl), C.far); }
    if (p.hand2) { var e2 = ik(p.sh, p.hand2, L.upper, L.fore, p.eb2 || p.eb); s += ln(p.sh, e2, w(14, wa), C.far) + ln(e2, p.hand2, w(11, wa), C.far) + dot(p.hand2, wa === 1 ? 6.5 : 6, C.far); }
    s += ln(p.hip, knee, w(23, wl), hot.thigh ? C.hot : C.body) + ln(knee, p.foot, w(16, wl), hot.calf ? C.hot : C.body) + ln(p.foot, toe, w(11, wl), C.body);
    if (hot.ham) s += strip(p.hip, knee, 0.12, 0.9, p.kb * -5 * wl, w(12, wl), C.hot);
    /* The trunk is widest at the hips today. A man's body type turns it round (chest wider than waist); a woman's keeps the hips. */
    s += hairdo === 2 ? ln(p.sh, p.hip, 30 * wt + 2, C.body) : ln(p.hip, p.sh, 30 * wt, C.body);
    if (hot.glute) s += dot(p.hip, 14 * (build ? wl : 1), C.hot);
    if (hot.lats) s += strip(p.hip, p.sh, 0.42, 0.9, -7 * wt * (p.face || 1), w(14, wt), C.hot);
    if (hot.lowback) s += strip(p.hip, p.sh, 0.08, 0.45, -8 * wt * (p.face || 1), w(12, wt), C.hot);
    if (hot.chest) s += strip(p.hip, p.sh, 0.62, 0.92, 7 * wt * (p.face || 1), w(14, wt), C.hot);
    if (hot.core) s += strip(p.hip, p.sh, 0.1, 0.55, 7 * wt * (p.face || 1), w(14, wt), C.hot);
    s += dot(head, L.head, C.body);
    if (hairdo) { // hair turns with the body: local x = the way the face looks, local y = towards the feet
      var f = p.face || 1, tr = ' transform="matrix(' + [-ty / tn * f, tx / tn * f, -tx / tn, -ty / tn, head[0], head[1]].map(function (v) { return Math.round(v * 1000) / 1000; }).join(' ') + ')"';
      s += '<path d="' + SIDE[hairdo] + '"' + tr + ' fill="' + tone(C.body, -0.55) + '"/>' + SHINE + tr + ' stroke="' + tone(C.body, -0.25) + '"/>';
    }
    if (ex.mid) s += ex.mid(p, J);
    s += ln(p.sh, elbow, w(15, wa), hot.upper ? C.hot : C.body) + ln(elbow, p.hand, w(12, wa), hot.fore ? C.hot : C.body) + dot(p.hand, Math.max(6, 7 * wa), C.body);
    if (hot.shoulder) s += dot(p.sh, 10 * wa, C.hot);
    if (ex.front) s += ex.front(p, J);
    return s;
  }

  // Equipment
  function kettlebell(c) { return '<path d="M' + n1(c[0] - 7) + ' ' + n1(c[1] - 9) + 'a7 8 0 0 1 14 0" fill="none" stroke="' + C.kit + '" stroke-width="5" stroke-linecap="round"/>' + dot([c[0], c[1] + 3], 13, C.kit); }
  function dumbbell(c) { return ln([c[0] - 9, c[1]], [c[0] + 9, c[1]], 5, C.kit) + box(n1(c[0] - 14), n1(c[1] - 9), 7, 18, 2.5, C.kit) + box(n1(c[0] + 7), n1(c[1] - 9), 7, 18, 2.5, C.kit); }
  function plate(c, r) { return dot(c, r || 20, C.kit) + dot(c, 4, C.kitSoft); }
  function bench(x, y, w) { return box(x, y, w, 12, 6, C.kitSoft) + ln([x + 12, y + 12], [x + 12, GROUND - 4], 8, C.kitSoft) + ln([x + w - 12, y + 12], [x + w - 12, GROUND - 4], 8, C.kitSoft); }
  function mat() { return box(40, GROUND - 6, 240, 6, 3, C.kitSoft); }

  function tower(x, py, dir) { return ln([x, 16], [x, 228], 8, C.kitSoft) + box(x - 14, 150, 28, 70, 4, C.kitSoft) + ln([x, py], [x + dir * 14, py], 8, C.kitSoft); }
  function cable(a, b) { return ln(a, b, 2.5, C.kit); }
  function ring(c) { return '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="9" fill="none" stroke="' + C.kit + '" stroke-width="4"/>'; }
  function grip(c) { return ln([c[0] - 9, c[1]], [c[0] + 9, c[1]], 5, C.kit); }
  function rope(h, lift) { return '<path d="M' + n1(h[0]) + ' ' + n1(h[1]) + ' Q' + n1(h[0] + 30) + ' ' + n1(h[1] + 50 - lift) + ' ' + n1((h[0] + 300) / 2) + ' ' + n1((h[1] + 226) / 2 + lift) + ' T300 226" fill="none" stroke="' + C.kit + '" stroke-width="5" stroke-linecap="round"/>'; }
  function seat(x, y, w) { return box(x, y, w, 12, 6, C.kitSoft) + ln([x + w / 2, y + 12], [x + w / 2, GROUND - 4], 8, C.kitSoft); }
  function pullBar() { return ln([70, 20], [250, 20], 6, C.kit) + ln([70, 20], [70, 228], 8, C.kitSoft) + ln([250, 20], [250, 228], 8, C.kitSoft); }
  function dipBars(y) { return ln([150, y + 6], [150, 228], 8, C.kitSoft) + ln([104, y + 6], [196, y + 6], 7, C.kit); }

  var T = [22, 3];
  var EX = {
    // 1 Goblet squat
    1: { hot: { thigh: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [170, 72], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [124, 174], sh: [150, 118], hand: [172, 128], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      mid: function (p) { return kettlebell([p.hand[0] + 4, p.hand[1] + 8]); } },

    // 2 Push-up
    2: { hot: { chest: 1, upper: 1 }, back: mat,
      a: { hip: [172, 178], sh: [112, 156], hand: [110, 224], foot: [272, 214], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [172, 204], sh: [110, 202], hand: [110, 224], foot: [277, 212], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 } },
    // 3 Glute bridge
    3: { hot: { glute: 1, ham: 1 }, back: mat,
      a: { hip: [152, 212], sh: [90, 214], hand: [148, 222], foot: [212, 222], toe: [18, 2], kb: -1, eb: 1 },
      b: { hip: [154, 176], sh: [90, 212], hand: [148, 222], foot: [212, 222], toe: [18, 2], kb: -1, eb: 1 } },
    // 5 Dumbbell shoulder press
    5: { z: 0.82, hot: { shoulder: 1, upper: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [172, 50], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 120], sh: [152, 58], hand: [160, -10], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return dumbbell([p.hand[0], p.hand[1] - 2]); } },
    // 7 Dumbbell biceps curl
    7: { hot: { upper: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [160, 126], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 120], sh: [152, 58], hand: [176, 66], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return dumbbell(p.hand); } },
    // 8 Cable triceps pushdown
    8: { hot: { upper: 1 },
      a: { hip: [140, 120], sh: [144, 58], hand: [176, 88], foot: [140, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [140, 120], sh: [144, 58], hand: [166, 126], foot: [140, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      back: function (p) { return ln([226, 16], [226, 228], 8, C.kitSoft) + ln([226, 16], [196, 16], 8, C.kitSoft) + box(212, 150, 28, 70, 4, C.kitSoft) + ln([196, 20], [p.hand[0] + 4, p.hand[1] - 4], 2.5, C.kit); },
      front: function (p) { return ln([p.hand[0] - 8, p.hand[1] + 2], [p.hand[0] + 10, p.hand[1] - 3], 5, C.kit); } },
    // 9 Plank (a hold: only a slow breath)
    9: { hot: { core: 1 }, back: mat,
      a: { hip: [170, 186], sh: [106, 180], hand: [76, 220], foot: [266, 216], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [170, 183], sh: [106, 178], hand: [76, 220], foot: [266, 216], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 } },
    // 11 Bodyweight squat
    11: { hot: { thigh: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [208, 66], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [124, 174], sh: [150, 118], hand: [208, 122], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 } },
    // 12 Bird dog
    12: { hot: { core: 1, glute: 1 }, back: mat,
      a: { hip: [186, 170], sh: [118, 166], hand: [118, 224], hand2: [118, 224], foot: [240, 222], foot2: [240, 222], toe: [10, 4], kb: 1, eb: 1, face: -1, nod: 4 },
      b: { hip: [186, 170], sh: [118, 166], hand: [118, 224], hand2: [52, 150], foot: [240, 222], foot2: [288, 166], toe: [10, 4], kb: 1, eb: 1, face: -1, nod: 4 } },
    // 13 Romanian deadlift
    13: { hot: { ham: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [160, 128], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [132, 124], sh: [188, 100], hand: [186, 168], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      front: function (p) { return dumbbell(p.hand); } },
    // 14 Dumbbell bench press
    14: { hot: { chest: 1, upper: 1 },
      a: { hip: [176, 164], sh: [114, 162], hand: [120, 132], foot: [226, 224], toe: [18, 2], kb: -1, eb: 1, face: -1 },
      b: { hip: [176, 164], sh: [114, 162], hand: [114, 94], foot: [226, 224], toe: [18, 2], kb: -1, eb: 1, face: -1 },
      back: function () { return bench(74, 176, 128); },
      front: function (p) { return dumbbell(p.hand); } },
    // 16 Kettlebell swing
    16: { hot: { glute: 1, ham: 1 },
      a: { hip: [128, 132], sh: [178, 100], hand: [146, 168], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [150, 120], sh: [150, 58], hand: [214, 72], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      front: function (p, J) { var dx = p.hand[0] - J.elbow[0], dy = p.hand[1] - J.elbow[1], n = Math.hypot(dx, dy) || 1; return kettlebell([p.hand[0] + dx / n * 14, p.hand[1] + dy / n * 14 + 4]); } },
    // 19 Reverse lunge
    19: { hot: { thigh: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [158, 114], foot: [154, 224], foot2: [146, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [146, 156], sh: [150, 94], hand: [154, 150], foot: [176, 224], foot2: [92, 216], toe: T, toe2: [4, 10], kb: -1, kb2: -1, eb: -1, nod: 3 } },
    // 21 Barbell deadlift
    21: { hot: { ham: 1, glute: 1, lowback: 1 },
      a: { hip: [118, 152], sh: [170, 116], hand: [176, 184], foot: [156, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [150, 120], sh: [150, 58], hand: [160, 128], foot: [156, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      front: function (p) { return plate([p.hand[0], p.hand[1] + 2], 24); } },
    // 24 Pull-up
    24: { hot: { lats: 1, upper: 1 },
      a: { hip: [154, 152], sh: [156, 90], hand: [162, 24], foot: [124, 226], toe: [-4, 14], kb: 1, eb: 1, nod: 3 },
      b: { hip: [152, 116], sh: [154, 54], hand: [162, 24], foot: [122, 190], toe: [-4, 14], kb: 1, eb: 1, nod: 3 },
      back: function () { return ln([70, 20], [250, 20], 6, C.kit) + ln([70, 20], [70, 228], 8, C.kitSoft) + ln([250, 20], [250, 228], 8, C.kitSoft); } },
    // 56 Barbell back squat
    56: { hot: { thigh: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [160, 60], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [122, 172], sh: [156, 120], hand: [164, 122], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      mid: function (p) { return plate([p.sh[0] - 13, p.sh[1] + 3], 16); } },
    // 60 Barbell bench press
    60: { hot: { chest: 1, upper: 1 },
      a: { hip: [176, 164], sh: [114, 162], hand: [120, 134], foot: [226, 224], toe: [18, 2], kb: -1, eb: 1, face: -1 },
      b: { hip: [176, 164], sh: [114, 162], hand: [116, 94], foot: [226, 224], toe: [18, 2], kb: -1, eb: 1, face: -1 },
      back: function () { return bench(74, 176, 128); },
      front: function (p) { return plate(p.hand, 17); } },
    // 4 One-arm dumbbell row
    4: { hot: { lats: 1, upper: 1 }, back: function () { return bench(186, 178, 100); },
      a: { hip: [120, 130], sh: [180, 114], hand: [178, 182], hand2: [214, 172], foot: [128, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [120, 130], sh: [180, 112], hand: [170, 134], hand2: [214, 172], foot: [128, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return dumbbell(p.hand); } },
    // 10 Dead bug
    10: { hot: { core: 1 }, back: mat,
      a: { hip: [170, 212], sh: [108, 214], hand: [110, 146], hand2: [110, 146], foot: [224, 160], foot2: [224, 160], toe: [4, -16], kb: -1, eb: 1 },
      b: { hip: [170, 212], sh: [108, 214], hand: [42, 200], hand2: [110, 146], foot: [272, 202], foot2: [224, 160], toe: [4, -16], kb: -1, eb: 1 } },
    // 15 Bulgarian split squat
    15: { hot: { thigh: 1, glute: 1 }, back: function () { return bench(34, 178, 80); },
      a: { hip: [146, 124], sh: [148, 62], hand: [152, 130], foot: [176, 224], foot2: [92, 170], toe: T, toe2: [-12, 4], kb: -1, kb2: -1, eb: 1, nod: 3 },
      b: { hip: [140, 160], sh: [146, 98], hand: [150, 166], foot: [176, 224], foot2: [92, 170], toe: T, toe2: [-12, 4], kb: -1, kb2: -1, eb: 1, nod: 3 } },
    // 17 Seated cable row
    17: { hot: { lats: 1, upper: 1 },
      a: { hip: [112, 196], sh: [124, 136], hand: [188, 152], foot: [196, 204], toe: [4, -16], kb: -1, eb: 1, nod: 3 },
      b: { hip: [112, 196], sh: [108, 134], hand: [140, 160], foot: [196, 204], toe: [4, -16], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return tower(256, 160, -1) + cable([244, 160], p.hand) + box(84, 208, 64, 12, 6, C.kitSoft) + ln([206, 180], [206, 226], 8, C.kitSoft); },
      front: function (p) { return ln([p.hand[0], p.hand[1] - 9], [p.hand[0], p.hand[1] + 9], 5, C.kit); } },
    // 18 Suspension row
    18: { hot: { lats: 1, upper: 1 },
      a: { hip: [140, 170], sh: [86, 139], hand: [103, 71], foot: [230, 222], toe: [8, -14], kb: -1, eb: -1 },
      b: { hip: [153, 152], sh: [107, 111], hand: [116, 73], foot: [230, 222], toe: [8, -14], kb: -1, eb: -1 },
      back: function (p) { return ln([60, 12], [180, 12], 6, C.kitSoft) + cable([118, 12], p.hand); },
      front: function (p) { return grip(p.hand); } },
    // 50 Ring row
    50: { hot: { lats: 1, upper: 1 },
      a: { hip: [140, 170], sh: [86, 139], hand: [103, 71], foot: [230, 222], toe: [8, -14], kb: -1, eb: -1 },
      b: { hip: [153, 152], sh: [107, 111], hand: [116, 73], foot: [230, 222], toe: [8, -14], kb: -1, eb: -1 },
      back: function (p) { return ln([60, 12], [180, 12], 6, C.kitSoft) + cable([118, 12], [p.hand[0], p.hand[1] - 9]); },
      front: function (p) { return ring(p.hand); } },
    // 20 Face pull
    20: { hot: { shoulder: 1, lats: 1 },
      a: { hip: [140, 120], sh: [144, 58], hand: [208, 60], foot: [140, 224], foot2: [116, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [138, 120], sh: [140, 58], hand: [164, 50], foot: [140, 224], foot2: [116, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      back: function (p) { return tower(266, 58, -1) + cable([254, 58], p.hand); } },
    // 22 Farmer's carry
    22: { hot: { fore: 1, core: 1 },
      a: { hip: [150, 122], sh: [152, 60], hand: [154, 128], foot: [180, 224], foot2: [120, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 122], sh: [152, 60], hand: [154, 128], foot: [120, 224], foot2: [180, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return kettlebell([p.hand[0], p.hand[1] + 16]); } },
    // 23 Side plank
    23: { hot: { core: 1 }, back: mat,
      a: { hip: [168, 194], sh: [106, 170], hand: [142, 222], hand2: [106, 100], foot: [266, 218], toe: [2, 9], kb: 1, eb: 1, eb2: 1, face: -1, nod: -4 },
      b: { hip: [168, 190], sh: [106, 168], hand: [142, 222], hand2: [106, 98], foot: [266, 218], toe: [2, 9], kb: 1, eb: 1, eb2: 1, face: -1, nod: -4 } },
    // 25 Suspension push-up
    25: { hot: { chest: 1, upper: 1 },
      a: { hip: [172, 166], sh: [112, 140], hand: [110, 206], foot: [272, 214], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [172, 194], sh: [110, 186], hand: [110, 206], foot: [277, 212], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      back: function (p) { return ln([50, 12], [170, 12], 6, C.kitSoft) + cable([110, 12], p.hand); },
      front: function (p) { return grip(p.hand); } },
    // 51 Ring push-up
    51: { hot: { chest: 1, upper: 1 },
      a: { hip: [172, 166], sh: [112, 140], hand: [110, 206], foot: [272, 214], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [172, 194], sh: [110, 186], hand: [110, 206], foot: [277, 212], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      back: function (p) { return ln([50, 12], [170, 12], 6, C.kitSoft) + cable([110, 12], [p.hand[0], p.hand[1] - 9]); },
      front: function (p) { return ring(p.hand); } },
    // 26 Single-leg Romanian deadlift
    26: { hot: { ham: 1, glute: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [160, 128], foot: [150, 224], foot2: [144, 224], toe: T, toe2: [-4, 12], kb: -1, kb2: -1, eb: -1, nod: 3 },
      b: { hip: [140, 122], sh: [198, 106], hand: [194, 174], foot: [150, 224], foot2: [40, 126], toe: T, toe2: [-4, 12], kb: -1, kb2: -1, eb: -1, nod: 3 },
      front: function (p) { return dumbbell(p.hand); } },
    // 27 Turkish get-up (first part: lying to sitting tall)
    27: { hot: { shoulder: 1, core: 1 }, back: mat,
      a: { hip: [170, 212], sh: [108, 214], hand: [108, 146], hand2: [60, 222], foot: [226, 222], foot2: [272, 216], toe: [18, 2], kb: -1, eb: 1 },
      b: { hip: [170, 212], sh: [138, 160], hand: [142, 92], hand2: [100, 222], foot: [226, 222], foot2: [272, 216], toe: [18, 2], kb: -1, eb: 1 },
      front: function (p) { return kettlebell([p.hand[0], p.hand[1] - 16]); } },
    // 28 Single-leg squat to bench
    28: { hot: { thigh: 1, glute: 1 }, back: function () { return bench(56, 182, 84); },
      a: { hip: [140, 120], sh: [142, 58], hand: [198, 66], foot: [144, 224], foot2: [186, 206], toe: T, kb: -1, kb2: -1, eb: 1, nod: 3 },
      b: { hip: [112, 170], sh: [130, 110], hand: [190, 116], foot: [144, 224], foot2: [204, 204], toe: T, kb: -1, kb2: -1, eb: 1, nod: 3 } },
    // 29 Hanging knee raise
    29: { hot: { core: 1 }, back: pullBar,
      a: { hip: [156, 148], sh: [156, 86], hand: [162, 24], foot: [160, 230], toe: [8, 10], kb: -1, eb: 1, nod: 3 },
      b: { hip: [154, 148], sh: [156, 86], hand: [162, 24], foot: [198, 176], toe: [14, 8], kb: -1, eb: 1, nod: 3 } },
    // 30 Pike push-up
    30: { hot: { shoulder: 1, upper: 1 }, back: mat,
      a: { hip: [186, 130], sh: [140, 172], hand: [90, 222], foot: [240, 218], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [178, 150], sh: [126, 184], hand: [90, 222], foot: [240, 218], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 } },
    // 31 90/90 hip stretch
    31: { hot: { glute: 1 }, back: mat,
      a: { hip: [150, 206], sh: [154, 144], hand: [190, 208], foot: [196, 220], foot2: [104, 222], fs: 0.6, fs2: 0.6, toe: [14, 2], toe2: [-14, 2], kb: -1, kb2: 1, eb: 1, nod: 3 },
      b: { hip: [150, 206], sh: [168, 148], hand: [204, 210], foot: [196, 220], foot2: [104, 222], fs: 0.6, fs2: 0.6, toe: [14, 2], toe2: [-14, 2], kb: -1, kb2: 1, eb: 1, nod: 3 } },
    // 32 Supported deep squat
    32: { hot: { glute: 1, thigh: 1 }, back: function () { return ln([214, 40], [214, 228], 8, C.kitSoft); },
      a: { hip: [128, 186], sh: [150, 128], hand: [208, 120], foot: [156, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [126, 190], sh: [148, 132], hand: [208, 120], foot: [156, 224], toe: T, kb: -1, eb: 1, nod: 3 } },
    // 48 Deep squat hold
    48: { hot: { glute: 1, thigh: 1 },
      a: { hip: [128, 186], sh: [150, 128], hand: [178, 150], foot: [156, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [126, 190], sh: [148, 132], hand: [178, 154], foot: [156, 224], toe: T, kb: -1, eb: 1, nod: 3 } },
    // 33 Happy baby
    33: { hot: { glute: 1 }, back: mat,
      a: { hip: [170, 208], sh: [108, 214], hand: [134, 138], foot: [136, 132], toe: [12, -4], kb: -1, eb: -1 },
      b: { hip: [170, 206], sh: [108, 214], hand: [144, 136], foot: [146, 130], toe: [12, -4], kb: -1, eb: -1 } },
    // 34 Wide-knee child's pose
    34: { hot: { lowback: 1, glute: 1 }, back: mat,
      a: { hip: [214, 196], sh: [156, 200], hand: [88, 222], foot: [218, 224], toe: [14, 4], kb: 1, eb: 1, face: -1, nod: 5 },
      b: { hip: [216, 198], sh: [156, 203], hand: [86, 222], foot: [218, 224], toe: [14, 4], kb: 1, eb: 1, face: -1, nod: 5 } },
    // 35 Reclined butterfly
    35: { hot: { thigh: 1 }, back: mat,
      a: { hip: [170, 212], sh: [108, 214], hand: [150, 198], foot: [204, 222], fs: 0.7, toe: [12, 2], kb: -1, eb: -1 },
      b: { hip: [170, 212], sh: [108, 214], hand: [150, 195], foot: [206, 222], fs: 0.7, toe: [12, 2], kb: -1, eb: -1 } },
    // 36 Frog stretch
    36: { hot: { thigh: 1, glute: 1 }, back: mat,
      a: { hip: [196, 182], sh: [130, 190], hand: [86, 222], foot: [240, 222], fs: 0.8, toe: [12, 3], kb: 1, eb: 1, face: -1, nod: 4 },
      b: { hip: [204, 184], sh: [138, 192], hand: [86, 222], foot: [240, 222], fs: 0.8, toe: [12, 3], kb: 1, eb: 1, face: -1, nod: 4 } },
    // 37 Pigeon pose
    37: { hot: { glute: 1 }, back: mat,
      a: { hip: [160, 200], sh: [146, 140], hand: [128, 208], foot: [262, 222], foot2: [136, 222], fs2: 0.6, toe: [10, 4], toe2: [-10, 2], kb: 1, kb2: 1, eb: -1, face: -1, nod: 3 },
      b: { hip: [160, 200], sh: [130, 148], hand: [108, 216], foot: [262, 222], foot2: [136, 222], fs2: 0.6, toe: [10, 4], toe2: [-10, 2], kb: 1, kb2: 1, eb: -1, face: -1, nod: 3 } },
    // 38 Half-kneeling hip flexor stretch
    38: { hot: { thigh: 1 }, back: mat,
      a: { hip: [146, 170], sh: [150, 108], hand: [152, 162], foot: [84, 222], foot2: [196, 224], toe: [-14, 3], toe2: T, kb: -1, kb2: -1, eb: 1, nod: 3 },
      b: { hip: [158, 174], sh: [160, 112], hand: [164, 166], foot: [84, 222], foot2: [196, 224], toe: [-14, 3], toe2: T, kb: -1, kb2: -1, eb: 1, nod: 3 } },
    // 39 Couch stretch
    39: { hot: { thigh: 1 }, back: function () { return box(60, 176, 44, 52, 6, C.kitSoft) + mat(); },
      a: { hip: [150, 172], sh: [158, 110], hand: [168, 164], foot: [108, 172], foot2: [200, 224], toe: [-4, -14], toe2: T, kb: -1, kb2: -1, eb: 1, nod: 3 },
      b: { hip: [146, 170], sh: [146, 108], hand: [156, 162], foot: [108, 172], foot2: [200, 224], toe: [-4, -14], toe2: T, kb: -1, kb2: -1, eb: 1, nod: 3 } },
    // 40 Figure-four stretch
    40: { hot: { glute: 1 }, back: mat,
      a: { hip: [170, 210], sh: [108, 214], hand: [146, 168], foot: [160, 150], foot2: [200, 150], toe: [6, -14], kb: 1, kb2: -1, eb: -1 },
      b: { hip: [170, 208], sh: [108, 214], hand: [138, 166], foot: [152, 148], foot2: [192, 146], toe: [6, -14], kb: 1, kb2: -1, eb: -1 } },
    // 41 Foam roller glutes
    41: { hot: { glute: 1 },
      a: { hip: [156, 194], sh: [136, 136], hand: [112, 200], foot: [222, 224], foot2: [200, 196], toe: [18, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [168, 194], sh: [148, 136], hand: [116, 200], foot: [222, 224], foot2: [208, 196], toe: [18, 2], kb: -1, eb: 1, nod: 3 },
      back: function () { return dot([160, 216], 14, C.kit) + dot([160, 216], 5, C.kitSoft); } },
    // 42 Cat-cow
    42: { hot: { lowback: 1, core: 1 }, back: mat,
      a: { hip: [186, 176], sh: [118, 174], hand: [118, 224], foot: [240, 222], toe: [10, 4], kb: 1, eb: 1, face: -1, nod: 12 },
      b: { hip: [186, 166], sh: [118, 160], hand: [118, 224], foot: [240, 222], toe: [10, 4], kb: 1, eb: 1, face: -1, nod: -10 } },
    // 43 Doorway chest stretch
    43: { hot: { chest: 1, shoulder: 1 }, back: function () { return ln([122, 8], [122, 228], 10, C.kitSoft); },
      a: { hip: [150, 122], sh: [154, 60], hand: [126, 22], foot: [176, 224], foot2: [128, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [158, 122], sh: [168, 62], hand: [126, 22], foot: [176, 224], foot2: [128, 224], toe: T, kb: -1, eb: -1, nod: 3 } },
    // 44 Standing hamstring stretch
    44: { hot: { ham: 1 },
      a: { hip: [140, 122], sh: [180, 168], hand: [182, 218], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [138, 122], sh: [172, 174], hand: [174, 222], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 } },
    // 45 Open book
    45: { hot: { chest: 1, shoulder: 1 }, back: mat,
      a: { hip: [170, 212], sh: [108, 212], hand: [160, 176], hand2: [160, 200], foot: [208, 222], fs: 0.8, toe: [16, 2], kb: -1, eb: 1 },
      b: { hip: [170, 212], sh: [108, 212], hand: [52, 184], hand2: [160, 200], foot: [208, 222], fs: 0.8, toe: [16, 2], kb: -1, eb: 1 } },
    // 46 Standing calf stretch
    46: { hot: { calf: 1 }, back: function () { return ln([256, 8], [256, 228], 10, C.kitSoft); },
      a: { hip: [150, 126], sh: [182, 72], hand: [246, 84], foot: [104, 224], foot2: [180, 224], toe: T, kb: -1, kb2: -1, eb: 1, nod: 3 },
      b: { hip: [158, 128], sh: [190, 76], hand: [246, 84], foot: [104, 224], foot2: [180, 224], toe: T, kb: -1, kb2: -1, eb: 1, nod: 3 } },
    // 47 Neck and shoulder release
    47: { hot: { shoulder: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [156, 128], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: -8 },
      b: { hip: [150, 120], sh: [152, 58], hand: [156, 128], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 12 } },
    // 49 Belly breathing, pelvic floor release
    49: { hot: { core: 1 }, back: mat,
      a: { hip: [170, 212], sh: [108, 214], hand: [150, 197], foot: [214, 222], toe: [18, 2], kb: -1, eb: -1 },
      b: { hip: [170, 212], sh: [108, 214], hand: [150, 190], foot: [214, 222], toe: [18, 2], kb: -1, eb: -1 } },
    // 52 Ring dip
    52: { hot: { chest: 1, upper: 1 },
      a: { hip: [150, 124], sh: [152, 62], hand: [152, 132], foot: [120, 196], toe: [-12, 4], kb: -1, eb: 1, nod: 3 },
      b: { hip: [152, 164], sh: [142, 104], hand: [152, 132], foot: [122, 226], toe: [-12, 4], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return ln([92, 10], [212, 10], 6, C.kitSoft) + cable([152, 10], [152, 122]); },
      front: function (p) { return ring(p.hand); } },
    // 55 Dips
    55: { hot: { chest: 1, upper: 1 },
      a: { hip: [150, 124], sh: [152, 62], hand: [152, 132], foot: [120, 196], toe: [-12, 4], kb: -1, eb: 1, nod: 3 },
      b: { hip: [152, 164], sh: [142, 104], hand: [152, 132], foot: [122, 226], toe: [-12, 4], kb: -1, eb: 1, nod: 3 },
      back: function () { return dipBars(134); } },
    // 53 Battle rope waves
    53: { hot: { shoulder: 1, core: 1 },
      a: { hip: [128, 150], sh: [150, 94], hand: [196, 116], hand2: [196, 160], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [128, 150], sh: [150, 94], hand: [196, 160], hand2: [196, 116], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return rope(p.hand, (138 - p.hand[1]) * 0.8); } },
    // 54 Battle rope slams
    54: { z: 0.82, hot: { shoulder: 1, core: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [172, -6], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [126, 158], sh: [154, 104], hand: [194, 166], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return rope(p.hand, (80 - p.hand[1]) * 0.3); } },
    // 57 Overhead barbell press
    57: { z: 0.82, hot: { shoulder: 1, upper: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [172, 52], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 120], sh: [152, 58], hand: [160, -10], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return plate([p.hand[0], p.hand[1] - 2], 17); } },
    // 58 Barbell row
    58: { hot: { lats: 1, upper: 1 },
      a: { hip: [122, 134], sh: [180, 112], hand: [182, 180], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [122, 134], sh: [180, 112], hand: [170, 136], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      front: function (p) { return plate(p.hand, 18); } },
    // 59 Hip thrust
    59: { hot: { glute: 1, ham: 1 }, back: function () { return bench(34, 172, 84); },
      a: { hip: [152, 204], sh: [102, 166], hand: [158, 190], foot: [216, 224], toe: [18, 2], kb: -1, eb: 1 },
      b: { hip: [160, 170], sh: [102, 164], hand: [164, 156], foot: [216, 224], toe: [18, 2], kb: -1, eb: 1 },
      front: function (p) { return plate([p.hip[0] + 4, p.hip[1] - 16], 16); } },
    // 62 Chest press machine
    62: { hot: { chest: 1, upper: 1 },
      a: { hip: [118, 182], sh: [120, 120], hand: [148, 128], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [118, 182], sh: [120, 120], hand: [188, 124], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return ln([98, 96], [98, 196], 12, C.kitSoft) + seat(92, 196, 60) + ln([p.hand[0], p.hand[1]], [250, 60], 6, C.kitSoft) + ln([250, 40], [250, 228], 8, C.kitSoft); },
      front: function (p) { return ln([p.hand[0], p.hand[1] - 12], [p.hand[0], p.hand[1] + 12], 5, C.kit); } },
    // 63 Shoulder press machine
    63: { hot: { shoulder: 1, upper: 1 },
      a: { hip: [118, 182], sh: [120, 120], hand: [144, 108], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [118, 182], sh: [120, 120], hand: [136, 54], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return ln([98, 96], [98, 196], 12, C.kitSoft) + seat(92, 196, 60) + ln([p.hand[0], p.hand[1]], [70, p.hand[1] + 16], 6, C.kitSoft) + ln([70, 40], [70, 228], 8, C.kitSoft); },
      front: function (p) { return grip(p.hand); } },
    // 64 Leg curl
    64: { hot: { ham: 1 },
      a: { hip: [110, 176], sh: [100, 114], hand: [116, 186], foot: [212, 180], toe: [8, -14], kb: -1, eb: 1, nod: 3 },
      b: { hip: [110, 176], sh: [100, 114], hand: [116, 186], foot: [150, 224], toe: [16, 6], kb: -1, eb: 1, nod: 3 },
      back: function () { return ln([86, 96], [92, 190], 12, C.kitSoft) + seat(86, 190, 80); },
      front: function (p) { return dot([p.foot[0] - 2, p.foot[1] + 12], 8, C.kit); } },
    // 65 Leg extension
    65: { hot: { thigh: 1 },
      a: { hip: [110, 176], sh: [100, 114], hand: [116, 186], foot: [166, 226], toe: [18, 4], kb: -1, eb: 1, nod: 3 },
      b: { hip: [110, 176], sh: [100, 114], hand: [116, 186], foot: [212, 180], toe: [8, -14], kb: -1, eb: 1, nod: 3 },
      back: function () { return ln([86, 96], [92, 190], 12, C.kitSoft) + seat(86, 190, 80); },
      front: function (p) { return dot([p.foot[0] + 10, p.foot[1] - 4], 8, C.kit); } },
    // 66 Pec deck
    66: { hot: { chest: 1 },
      a: { hip: [118, 182], sh: [120, 120], hand: [132, 96], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [118, 182], sh: [120, 120], hand: [184, 116], foot: [172, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      back: function () { return ln([98, 60], [98, 196], 12, C.kitSoft) + seat(92, 196, 60); },
      front: function (p) { return ln([p.hand[0], p.hand[1] - 16], [p.hand[0], p.hand[1] + 22], 9, C.kit); } },
    // 67 Machine calf raise
    67: { z: 0.9, hot: { calf: 1 },
      a: { hip: [150, 112], sh: [152, 50], hand: [166, 56], foot: [150, 216], toe: [22, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 98], sh: [152, 36], hand: [166, 42], foot: [150, 202], toe: [22, 14], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return box(150, 220, 60, 10, 3, C.kit) + ln([100, p.sh[1] - 8], [100, 228], 8, C.kitSoft); },
      front: function (p) { return ln([100, p.sh[1] - 8], [164, p.sh[1] - 12], 9, C.kit); } },
    // 68 Assisted pull-up
    68: { hot: { lats: 1, upper: 1 },
      a: { hip: [154, 152], sh: [156, 90], hand: [162, 24], foot: [124, 216], toe: [-14, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [152, 116], sh: [154, 54], hand: [162, 24], foot: [122, 180], toe: [-14, 2], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return pullBar() + ln([250, p.foot[1] + 4], [150, p.foot[1] + 4], 6, C.kitSoft); },
      front: function (p, J) { return box(n1(J.knee[0] - 22), n1(J.knee[1] + 12), 60, 9, 4, C.kit); } },
    // 69 Cable chest fly
    69: { hot: { chest: 1 },
      a: { hip: [150, 122], sh: [158, 62], hand: [118, 92], foot: [180, 224], foot2: [124, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 122], sh: [158, 62], hand: [214, 100], foot: [180, 224], foot2: [124, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      back: function (p) { return tower(54, 44, 1) + cable([68, 44], p.hand); } },
    // 70 Cable woodchop
    70: { hot: { core: 1 },
      a: { hip: [150, 120], sh: [150, 58], hand: [104, 22], foot: [170, 224], foot2: [128, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 122], sh: [154, 60], hand: [196, 116], foot: [170, 224], foot2: [128, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      back: function (p) { return tower(54, 20, 1) + cable([68, 20], p.hand); } },
    // 71 Cable pull-through
    71: { hot: { glute: 1, ham: 1 },
      a: { hip: [140, 132], sh: [190, 102], hand: [152, 170], foot: [162, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [162, 120], sh: [162, 58], hand: [164, 128], foot: [162, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      back: function (p) { return tower(54, 200, 1) + cable([68, 200], p.hand); } },
    // 72 Rowing intervals
    72: { hot: { thigh: 1, lats: 1 },
      a: { hip: [132, 190], sh: [152, 132], hand: [208, 152], foot: [200, 204], toe: [6, -16], kb: -1, eb: 1, nod: 3 },
      b: { hip: [98, 190], sh: [84, 130], hand: [120, 158], foot: [200, 204], toe: [6, -16], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return ln([60, 210], [262, 210], 6, C.kitSoft) + ln([80, 210], [80, 228], 8, C.kitSoft) + ln([250, 210], [250, 228], 8, C.kitSoft) + dot([262, 176], 24, C.kitSoft) + cable([250, 170], p.hand) + box(n1(p.hip[0] - 18), 198, 36, 10, 5, C.kit); },
      front: function (p) { return ln([p.hand[0], p.hand[1] - 9], [p.hand[0], p.hand[1] + 9], 5, C.kit); } },
    // 73 Jumping jacks
    73: { z: 0.82, arc: 10, hot: { shoulder: 1, calf: 1 },
      a: { hip: [150, 120], sh: [152, 58], hand: [158, 114], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [150, 120], sh: [152, 58], hand: [160, -14], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 } },
    // 74 Squat jump
    74: { z: 0.82, hot: { thigh: 1, glute: 1, calf: 1 },
      a: { hip: [124, 174], sh: [150, 118], hand: [116, 162], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 88], sh: [152, 26], hand: [166, -40], foot: [152, 192], toe: [12, 18], kb: -1, eb: 1, nod: 3 } },
    // 75 Burpee
    75: { z: 0.82, hot: { chest: 1, thigh: 1 }, back: mat,
      a: { hip: [172, 178], sh: [112, 156], hand: [110, 224], foot: [272, 214], toe: [2, 9], kb: 1, eb: -1, face: -1, nod: 4 },
      b: { hip: [164, 96], sh: [160, 34], hand: [150, -32], foot: [166, 200], toe: [-10, 18], kb: 1, eb: -1, face: -1, nod: -3 } },
    // 76 Skipping rope
    76: { hot: { calf: 1, shoulder: 1 },
      a: { hip: [150, 122], sh: [152, 60], hand: [178, 130], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [150, 104], sh: [152, 42], hand: [178, 112], foot: [150, 206], toe: [16, 12], kb: -1, eb: 1, nod: 3 },
      front: function (p) { var u = (224 - p.foot[1]) / 18; return '<path d="M' + n1(p.hand[0]) + ' ' + n1(p.hand[1]) + ' Q' + n1(lerp(196, 200, u)) + ' ' + n1(lerp(p.sh[1] - 78, 244, u)) + ' ' + n1(lerp(118, 148, u)) + ' ' + n1(lerp(p.sh[1] - 62, 230, u)) + '" fill="none" stroke="' + C.kit + '" stroke-width="3.5" stroke-linecap="round"/>' + ln([p.hand[0] - 2, p.hand[1]], [p.hand[0] + 8, p.hand[1] - 3], 5, C.kit); } },
    // 77 Box jump
    77: { arc: 44, hot: { thigh: 1, glute: 1, calf: 1 },
      back: function () { return box(196, 172, 100, 58, 6, C.kitSoft); },
      a: { hip: [70, 174], sh: [96, 118], hand: [64, 160], foot: [96, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [222, 126], sh: [246, 72], hand: [286, 92], foot: [244, 168], toe: T, kb: -1, eb: 1, nod: 3 } },
    // 78 Jumping lunge
    78: { arc: 36, hot: { thigh: 1, glute: 1 },
      a: { hip: [146, 156], sh: [150, 94], hand: [122, 142], hand2: [182, 124], foot: [176, 224], foot2: [92, 216], toe: T, toe2: [4, 10], kb: -1, kb2: -1, eb: 1, eb2: 1, nod: 3 },
      b: { hip: [146, 156], sh: [150, 94], hand: [182, 124], hand2: [122, 142], foot: [92, 216], foot2: [176, 224], toe: [4, 10], toe2: T, kb: -1, kb2: -1, eb: 1, eb2: 1, nod: 3 } },
    // 79 Tuck jump
    79: { z: 0.86, hot: { thigh: 1, core: 1, calf: 1 },
      a: { hip: [132, 156], sh: [152, 98], hand: [130, 150], foot: [150, 224], toe: T, kb: -1, eb: 1, nod: 3 },
      b: { hip: [148, 92], sh: [156, 32], hand: [186, 104], foot: [178, 142], toe: [10, 18], kb: -1, eb: 1, nod: 3 } },
    // 6 Lat pulldown
    6: { hot: { lats: 1, upper: 1 },
      a: { hip: [138, 180], sh: [140, 118], hand: [156, 54], foot: [186, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      b: { hip: [138, 180], sh: [136, 118], hand: [160, 110], foot: [186, 226], toe: [20, 2], kb: -1, eb: 1, nod: 3 },
      back: function (p) { return ln([236, 20], [236, 228], 8, C.kitSoft) + ln([236, 20], [158, 20], 8, C.kitSoft) + box(222, 150, 28, 70, 4, C.kitSoft) + ln([158, 24], [p.hand[0], p.hand[1] - 6], 2.5, C.kit) + box(112, 192, 56, 12, 6, C.kitSoft) + ln([140, 204], [140, 228], 8, C.kitSoft); },
      front: function (p) { return box(158, 152, 38, 12, 6, C.kit) + dot(p.hand, 5, C.kit); } },
    // 61 Leg press
    61: { hot: { thigh: 1, glute: 1 },
      a: { hip: [112, 196], sh: [77, 145], hand: [124, 186], foot: [166, 152], toe: [-12, -16], kb: -1, eb: 1, nod: -4 },
      b: { hip: [112, 196], sh: [77, 145], hand: [124, 186], foot: [192, 131], toe: [-12, -16], kb: -1, eb: 1, nod: -4 },
      back: function (p) { var u = [0.775, -0.63], q = [0.63, 0.775], c = [p.foot[0] + u[0] * 10 - q[0] * 6, p.foot[1] + u[1] * 10 - q[1] * 6];
        return ln([118, 222], [262, 105], 6, C.kitSoft) + ln([52, 112], [98, 208], 14, C.kitSoft) + ln([98, 214], [136, 214], 14, C.kitSoft) + ln([c[0] - q[0] * 30, c[1] - q[1] * 30], [c[0] + q[0] * 30, c[1] + q[1] * 30], 9, C.kit) + ln(c, [c[0] + u[0] * 26, c[1] + u[1] * 26], 6, C.kit); } }
  };

  // Warm-up moves. They are not in the Sheet and are never logged, so they have names instead of numbers.
  EX.march = { hot: { thigh: 1 },
    a: { hip: [150, 120], sh: [152, 58], hand: [128, 116], hand2: [184, 82], foot: [178, 172], foot2: [150, 224], toe: [20, 8], toe2: T, kb: -1, eb: -1, nod: 3 },
    b: { hip: [150, 120], sh: [152, 58], hand: [184, 82], hand2: [128, 116], foot: [150, 224], foot2: [178, 172], toe: T, toe2: [20, 8], kb: -1, eb: -1, nod: 3 } };
  EX.arms = { z: 0.82, hot: { shoulder: 1 },
    a: { hip: [150, 120], sh: [152, 58], hand: [158, 126], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
    b: { hip: [150, 120], sh: [152, 58], hand: [160, -10], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 } };

  /* Front view (camera in front of the person). Symmetric: one side is given, the other is mirrored.
     Numbers: sh / hip = heights, sw / hw = half widths, hx hy = hand, fx fy = foot,
     as / ls = how much of the arm / leg length is visible (limbs pointing at the camera look shorter). */
  function out(a, b, l1, l2, sgn) { var p = ik(a, b, l1, l2, 1), q = ik(a, b, l1, l2, -1), d = (p[0] - q[0]) * sgn; return Math.abs(d) < 0.5 ? (p[1] > q[1] ? p : q) : (d > 0 ? p : q); }
  var F0 = { c: 160, sh: 58, hip: 120, sw: 22, hw: 12, hx: 28, hy: 128, fx: 16, fy: 224, as: 1, ls: 1, hd: -27, torso: 1, legs: 1 };
  function frontFigure(q0, fx) {
    var q = {}, k; for (k in F0) q[k] = F0[k]; for (k in q0) q[k] = q0[k];
    var B = BUILDS[q.build] || BUILDS.now, wa = B[0], wl = B[1], wt = B[2], woman = B[5]; q.sw += B[3]; q.hw += B[4];
    var HR = woman === 2 ? CROP : BOB;
    /* Hair is flat and dark, with one light streak like the limbs have. */
    function hair(d, shine) { var tr = ' transform="translate(' + q.c + ' ' + n1(q.sh + q.hd) + ')"'; return '<path d="' + d + '"' + tr + ' fill="' + tone(C.body, -0.55) + '"/>' + (shine ? SHINE + tr + ' stroke="' + tone(C.body, -0.25) + '"/>' : ''); }
    var hot = fx.hot || {}, s = '', arms = '', sg, S, Hn, E, Hp, Ft, K;
    if (fx.back) s += fx.back(q);
    for (sg = -1; sg <= 1; sg += 2) {
      S = [q.c + sg * q.sw, q.sh]; Hn = [q.c + sg * q.hx, q.hy]; E = out(S, Hn, L.upper * q.as, L.fore * q.as, sg);
      arms += ln(S, E, 15 * wa, hot.upper ? C.hot : C.body) + ln(E, Hn, Math.max(9.2, 12 * wa), hot.fore ? C.hot : C.body) + dot(Hn, Math.max(6, 7 * wa), C.body) + (hot.shoulder ? dot(S, 10 * wa, C.hot) : '');
      if (q.legs) { Hp = [q.c + sg * q.hw, q.hip]; Ft = [q.c + sg * q.fx, q.fy]; K = out(Hp, Ft, L.thigh * q.ls, L.shin * q.ls, sg);
        s += ln(Hp, K, 22 * wl, hot.thigh ? C.hot : C.body) + ln(K, Ft, 16 * wl, hot.calf ? C.hot : C.body) + ln([Ft[0] - 3, Ft[1] + 4], [Ft[0] + sg * 7, Ft[1] + 4], Math.max(9.2, 10 * wl), C.body); }
    }
    if (q.torso) {
      var wy = n1(lerp(q.sh, q.hip, 0.58)), wx = q.hw - 4, tp = woman ? 'M' + n1(q.c - q.sw + 4) + ' ' + n1(q.sh) + 'L' + n1(q.c + q.sw - 4) + ' ' + n1(q.sh) + 'Q' + n1(q.c + q.sw - 5) + ' ' + n1(lerp(q.sh, q.hip, 0.36)) + ' ' + n1(q.c + wx) + ' ' + wy + 'Q' + n1(q.c + q.hw) + ' ' + n1(lerp(q.sh, q.hip, 0.78)) + ' ' + n1(q.c + q.hw) + ' ' + n1(q.hip) + 'L' + n1(q.c - q.hw) + ' ' + n1(q.hip) + 'Q' + n1(q.c - q.hw) + ' ' + n1(lerp(q.sh, q.hip, 0.78)) + ' ' + n1(q.c - wx) + ' ' + wy + 'Q' + n1(q.c - q.sw + 5) + ' ' + n1(lerp(q.sh, q.hip, 0.36)) + ' ' + n1(q.c - q.sw + 4) + ' ' + n1(q.sh) + 'Z' : 'M' + n1(q.c - q.sw + 4) + ' ' + n1(q.sh) + 'L' + n1(q.c + q.sw - 4) + ' ' + n1(q.sh) + 'L' + n1(q.c + q.hw) + ' ' + n1(q.hip) + 'L' + n1(q.c - q.hw) + ' ' + n1(q.hip) + 'Z';
      s += '<path d="' + tp + '" fill="none" stroke="' + tone(C.body, -0.38) + '" stroke-width="' + n1(20 * wt + 4) + '" stroke-linejoin="round"/><path d="' + tp + '" fill="' + C.body + '" stroke="' + C.body + '" stroke-width="' + n1(20 * wt) + '" stroke-linejoin="round"/>' + lnFlat([q.c - q.sw + 2, q.sh - 3], [q.c - 2, q.sh - 3], 3.5, tone(C.body, 0.28));
      if (hot.lats) s += ln([q.c - q.sw + 1, q.sh + 14], [q.c - q.hw - 3, lerp(q.sh, q.hip, 0.6)], 9, C.hot) + ln([q.c + q.sw - 1, q.sh + 14], [q.c + q.hw + 3, lerp(q.sh, q.hip, 0.6)], 9, C.hot);
      if (hot.core) s += ln([q.c, lerp(q.sh, q.hip, 0.45)], [q.c, lerp(q.sh, q.hip, 0.95)], 16, C.hot);
    } else s += ln([q.c - q.sw, q.sh], [q.c + q.sw, q.sh], 24, C.body);
    if (hot.chest) s += ln([q.c - q.sw + 6, q.sh + 8], [q.c + q.sw - 6, q.sh + 8], 13, C.hot);
    if (woman === 1 && !hot.lats && q.torso) s += hair(BOB.under); // no loose strands in floor poses
    s += '<circle cx="' + q.c + '" cy="' + n1(q.sh + q.hd) + '" r="' + L.head + '" fill="' + C.body + '"' + (q.torso ? '' : ' stroke="#fff" stroke-width="2"') + '/>';
    if (woman) s += hair(hot.lats ? HR.back : HR.over, 1);
    if (fx.mid) s += fx.mid(q);
    s += arms;
    if (fx.front) s += fx.front(q);
    return s;
  }
  function fBar(q, y, half, r) { return ln([q.c - half, y], [q.c + half, y], 5, C.kit) + (r ? box(n1(q.c - half - 4), n1(y - r), 8, 2 * r, 3, C.kit) + box(n1(q.c + half - 4), n1(y - r), 8, 2 * r, 3, C.kit) : ''); }
  function fBells(q) { return box(n1(q.c - q.hx - 9), n1(q.hy - 8), 18, 16, 3, C.kit) + box(n1(q.c + q.hx - 9), n1(q.hy - 8), 18, 16, 3, C.kit); }
  function fBody(dy, w) { return function (q) { return '<ellipse cx="' + q.c + '" cy="' + n1(q.sh + dy) + '" rx="' + (w || 24) + '" ry="15" fill="' + C.far + '"/>' + dot([q.c - 13, 226], 6, C.far) + dot([q.c + 13, 226], 6, C.far); }; }
  function fStraps(q) { return ln([70, 12], [250, 12], 6, C.kitSoft) + cable([q.c - q.hx, 12], [q.c - q.hx, q.hy]) + cable([q.c + q.hx, 12], [q.c + q.hx, q.hy]); }
  var PU = { sw: 24, hx: 36, hy: 224, hd: 5, torso: 0, legs: 0 };
  function withBase(base, o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; }
  var FR = {
    2: { hot: { chest: 1, upper: 1 }, back: function (q) { return mat() + fBody(-12)(q); }, a: withBase(PU, { sh: 156 }), b: withBase(PU, { sh: 202, as: 0.85 }) },
    25: { hot: { chest: 1, upper: 1 }, back: function (q) { return fStraps(q) + fBody(-12)(q); }, front: function (q) { return grip([q.c - q.hx, q.hy]) + grip([q.c + q.hx, q.hy]); },
      a: withBase(PU, { sh: 140, hy: 206 }), b: withBase(PU, { sh: 186, hy: 206, as: 0.85 }) },
    51: { hot: { chest: 1, upper: 1 }, back: function (q) { return fStraps(q) + fBody(-12)(q); }, front: function (q) { return ring([q.c - q.hx, q.hy]) + ring([q.c + q.hx, q.hy]); },
      a: withBase(PU, { sh: 140, hy: 206 }), b: withBase(PU, { sh: 186, hy: 206, as: 0.85 }) },
    30: { hot: { shoulder: 1, upper: 1 }, back: function (q) { return mat() + fBody(-44, 22)(q); }, a: withBase(PU, { sh: 160, hd: 14 }), b: withBase(PU, { sh: 192, hd: 14, as: 0.85 }) },
    1: { hot: { thigh: 1 }, a: { fx: 24, hx: 8, hy: 76, as: 0.6 }, b: { fx: 24, hip: 174, sh: 122, hx: 8, hy: 140, as: 0.6, ls: 0.72 },
      front: function (q) { return kettlebell([q.c, q.hy + 6]); } },
    11: { hot: { thigh: 1 }, a: { fx: 24, hx: 16, hy: 68, as: 0.4 }, b: { fx: 24, hip: 174, sh: 122, hx: 16, hy: 132, as: 0.4, ls: 0.72 } },
    56: { hot: { thigh: 1 }, a: { fx: 26, hx: 40, hy: 54, as: 0.75 }, b: { fx: 26, hip: 172, sh: 124, hx: 40, hy: 120, as: 0.75, ls: 0.72 },
      mid: function (q) { return fBar(q, q.sh - 4, 76, 20); } },
    48: { hot: { thigh: 1 }, a: { fx: 28, hip: 186, sh: 130, hx: 5, hy: 156, as: 0.7, ls: 0.62 }, b: { fx: 28, hip: 190, sh: 134, hx: 5, hy: 160, as: 0.7, ls: 0.62 } },
    21: { hot: { thigh: 1, fore: 1 }, a: { fx: 16, hip: 152, sh: 126, hx: 28, hy: 186, ls: 0.86, as: 0.86 }, b: { fx: 16, hip: 120, sh: 58, hx: 28, hy: 128, as: 1, ls: 1 },
      front: function (q) { return fBar(q, q.hy + 2, 80, 26); } },
    24: { hot: { lats: 1, upper: 1 }, back: pullBar, a: { sh: 92, hip: 154, hx: 42, hy: 24, fx: 10, fy: 222, ls: 0.65 }, b: { sh: 54, hip: 116, hx: 42, hy: 24, fx: 10, fy: 184, ls: 0.65 } },
    68: { hot: { lats: 1, upper: 1 }, back: pullBar, a: { sh: 92, hip: 154, hx: 42, hy: 24, fx: 10, fy: 212, ls: 0.56 }, b: { sh: 54, hip: 116, hx: 42, hy: 24, fx: 10, fy: 174, ls: 0.56 },
      front: function (q) { return box(q.c - 34, n1(q.fy + 8), 68, 9, 4, C.kit) + ln([q.c, q.fy + 17], [q.c, 228], 8, C.kitSoft); } },
    6: { hot: { lats: 1, upper: 1 }, a: { sh: 118, hip: 180, hx: 46, hy: 50, fx: 24, ls: 0.5 }, b: { sh: 118, hip: 180, hx: 46, hy: 106, fx: 24, ls: 0.5 },
      back: function (q) { return cable([q.c, 12], [q.c, q.hy - 4]) + ln([110, 12], [210, 12], 8, C.kitSoft) + box(128, 190, 64, 12, 6, C.kitSoft); },
      front: function (q) { return fBar(q, q.hy - 2, 64, 0); } },
    16: { hot: {}, a: { fx: 22, hip: 132, sh: 106, hx: 4, hy: 170, ls: 0.9 }, b: { fx: 22, hip: 120, sh: 58, hx: 4, hy: 74, as: 0.35, ls: 1 },
      front: function (q) { return kettlebell([q.c, q.hy + 10]); } },
    13: { hot: { fore: 1 }, a: { hx: 22, hy: 128 }, b: { hip: 124, sh: 104, hx: 18, hy: 172, as: 0.98, ls: 0.955 }, front: fBells },
    19: { hot: { thigh: 1 }, a: { fx: 13, hx: 30, hy: 128, ls: 1 }, b: { fx: 13, hip: 156, sh: 94, hx: 30, hy: 164, ls: 0.67 } },
    15: { hot: { thigh: 1 }, back: function () { return box(110, 178, 100, 12, 6, C.kitSoft) + ln([122, 190], [122, 228], 8, C.kitSoft) + ln([198, 190], [198, 228], 8, C.kitSoft); },
      a: { fx: 13, hip: 124, sh: 62, hx: 30, hy: 132, ls: 0.96 }, b: { fx: 13, hip: 160, sh: 98, hx: 30, hy: 168, ls: 0.64 } },
    55: { hot: { chest: 1, upper: 1 }, a: { sh: 62, hip: 124, hx: 36, hy: 132, fx: 9, fy: 188, ls: 0.62 }, b: { sh: 104, hip: 164, hx: 36, hy: 132, fx: 9, fy: 226, ls: 0.62, as: 0.8 },
      back: function (q) { return ln([q.c - 36, 140], [q.c - 36, 228], 8, C.kitSoft) + ln([q.c + 36, 140], [q.c + 36, 228], 8, C.kitSoft); },
      front: function (q) { return grip([q.c - 36, q.hy + 6]) + grip([q.c + 36, q.hy + 6]); } },
    52: { hot: { chest: 1, upper: 1 }, a: { sh: 62, hip: 124, hx: 36, hy: 132, fx: 9, fy: 188, ls: 0.62 }, b: { sh: 104, hip: 164, hx: 36, hy: 132, fx: 9, fy: 226, ls: 0.62, as: 0.8 },
      back: function (q) { return ln([70, 10], [250, 10], 6, C.kitSoft) + cable([q.c - 36, 10], [q.c - 36, q.hy - 9]) + cable([q.c + 36, 10], [q.c + 36, q.hy - 9]); },
      front: function (q) { return ring([q.c - 36, q.hy]) + ring([q.c + 36, q.hy]); } },
    63: { hot: { shoulder: 1, upper: 1 }, a: { sh: 120, hip: 182, hx: 46, hy: 108, fx: 24, ls: 0.5 }, b: { sh: 120, hip: 182, hx: 38, hy: 52, fx: 24, ls: 0.5 },
      back: function () { return box(134, 84, 52, 110, 8, C.kitSoft) + box(128, 192, 64, 12, 6, C.kitSoft); },
      front: function (q) { return grip([q.c - q.hx, q.hy]) + grip([q.c + q.hx, q.hy]); } },
    20: { hot: { shoulder: 1 }, a: { fx: 16, hx: 8, hy: 62, as: 0.3 }, b: { fx: 16, hx: 46, hy: 48, as: 0.85 },
      front: function (q) { return dot([q.c - q.hx, q.hy], 4, C.kit) + dot([q.c + q.hx, q.hy], 4, C.kit); } },
    32: { hot: { thigh: 1 }, a: { fx: 28, hip: 186, sh: 130, hx: 6, hy: 124, as: 0.4, ls: 0.62 }, b: { fx: 28, hip: 190, sh: 134, hx: 6, hy: 124, as: 0.4, ls: 0.62 },
      front: function (q) { return ln([q.c, 40], [q.c, q.hy - 8], 7, C.kitSoft) + ln([q.c, q.hy + 8], [q.c, 228], 7, C.kitSoft); } },
    36: { hot: {}, a: withBase(PU, { sh: 196, hx: 22, as: 0.5, hd: 4 }), b: withBase(PU, { sh: 200, hx: 22, as: 0.5, hd: 4 }),
      back: function (q) { return mat() + ln([q.c - 14, q.sh - 22], [q.c - 74, 218], 20, C.hot) + ln([q.c + 14, q.sh - 22], [q.c + 74, 218], 20, C.hot) + '<ellipse cx="' + q.c + '" cy="' + n1(q.sh - 24) + '" rx="26" ry="15" fill="' + C.far + '"/>'; } },
    34: { hot: {}, a: withBase(PU, { sh: 206, hx: 14, hy: 226, as: 0.32, hd: 8, sw: 22 }), b: withBase(PU, { sh: 208, hx: 14, hy: 226, as: 0.32, hd: 8, sw: 22 }),
      back: function (q) { return mat() + ln([q.c - 14, q.sh - 16], [q.c - 54, 218], 20, C.far) + ln([q.c + 14, q.sh - 16], [q.c + 54, 218], 20, C.far) + '<ellipse cx="' + q.c + '" cy="' + n1(q.sh - 20) + '" rx="26" ry="15" fill="' + C.hot + '"/>'; } },
    33: { hot: { thigh: 1 }, back: mat, a: { sh: 202, sw: 20, hip: 206, hx: 44, hy: 146, as: 0.9, fx: 44, fy: 142, ls: 0.75, hd: -4, torso: 0 }, b: { sh: 202, sw: 20, hip: 206, hx: 52, hy: 150, as: 0.9, fx: 52, fy: 146, ls: 0.75, hd: -4, torso: 0 } },
    14: { view: 'Above', hot: { chest: 1, upper: 1 }, back: function (q) { return box(q.c - 24, 22, 48, 150, 10, C.kitSoft); }, front: fBells,
      a: { fx: 24, fy: 214, ls: 0.86, hx: 50, hy: 70, as: 0.8 }, b: { fx: 24, fy: 214, ls: 0.86, hx: 28, hy: 58, as: 0.3 } },
    60: { view: 'Above', hot: { chest: 1, upper: 1 }, back: function (q) { return box(q.c - 24, 22, 48, 150, 10, C.kitSoft); }, front: function (q) { return fBar(q, q.hy, 86, 18); },
      a: { fx: 24, fy: 214, ls: 0.86, hx: 46, hy: 70, as: 0.8 }, b: { fx: 24, fy: 214, ls: 0.86, hx: 42, hy: 60, as: 0.4 } },
    62: { hot: { chest: 1, upper: 1 }, back: function () { return box(134, 84, 52, 110, 8, C.kitSoft) + box(128, 192, 64, 12, 6, C.kitSoft); },
      front: function (q) { return ln([q.c - q.hx, q.hy - 10], [q.c - q.hx, q.hy + 10], 5, C.kit) + ln([q.c + q.hx, q.hy - 10], [q.c + q.hx, q.hy + 10], 5, C.kit); },
      a: { sh: 120, hip: 182, fx: 24, ls: 0.5, hx: 46, hy: 128, as: 0.8 }, b: { sh: 120, hip: 182, fx: 24, ls: 0.5, hx: 30, hy: 124, as: 0.35 } },
    66: { hot: { chest: 1 }, back: function () { return box(134, 60, 52, 134, 8, C.kitSoft) + box(128, 192, 64, 12, 6, C.kitSoft); },
      front: function (q) { return ln([q.c - q.hx, q.hy - 18], [q.c - q.hx, q.hy + 14], 9, C.kit) + ln([q.c + q.hx, q.hy - 18], [q.c + q.hx, q.hy + 14], 9, C.kit); },
      a: { sh: 120, hip: 182, fx: 24, ls: 0.5, hx: 70, hy: 112, as: 0.8 }, b: { sh: 120, hip: 182, fx: 24, ls: 0.5, hx: 8, hy: 118, as: 0.45 } },
    69: { hot: { chest: 1 }, back: function (q) { return ln([60, 16], [60, 228], 8, C.kitSoft) + ln([260, 16], [260, 228], 8, C.kitSoft) + cable([60, 30], [q.c - q.hx, q.hy]) + cable([260, 30], [q.c + q.hx, q.hy]); },
      a: { fx: 16, hx: 72, hy: 66, as: 0.8 }, b: { fx: 16, hx: 6, hy: 98, as: 0.5 } },
    58: { hot: { upper: 1 }, front: function (q) { return fBar(q, q.hy + 2, 80, 20); },
      a: { fx: 18, hip: 134, sh: 110, hx: 32, hy: 180, ls: 0.87 }, b: { fx: 18, hip: 134, sh: 110, hx: 32, hy: 140, ls: 0.87 } },
    5: { z: 0.82, hot: { shoulder: 1, upper: 1 }, a: { hx: 42, hy: 50 }, b: { hx: 28, hy: -10 }, front: fBells },
    57: { z: 0.82, hot: { shoulder: 1, upper: 1 }, a: { hx: 36, hy: 52 }, b: { hx: 34, hy: -10 }, front: function (q) { return fBar(q, q.hy - 2, 78, 20); } },
    73: { z: 0.82, arc: 10, hot: { shoulder: 1, calf: 1 }, a: { fx: 9, hx: 30, hy: 128 }, b: { fx: 46, hx: 30, hy: -14 } },
    74: { z: 0.82, hot: { thigh: 1, calf: 1 }, a: { fx: 24, hip: 174, sh: 122, hx: 30, hy: 166, fy: 224, ls: 0.72 }, b: { fx: 16, hip: 88, sh: 26, hx: 26, hy: -40, fy: 192, ls: 1 } },
    76: { hot: { calf: 1, shoulder: 1 }, a: { fx: 9, hx: 48, hy: 132, sh: 60, hip: 122, fy: 224, as: 0.8 }, b: { fx: 9, hx: 48, hy: 114, sh: 42, hip: 104, fy: 206, as: 0.8 },
      front: function (q) { var u = (224 - q.fy) / 18, cy = lerp(-52, 272, u); return '<path d="M' + n1(q.c - q.hx) + ' ' + n1(q.hy) + ' C' + n1(q.c - q.hx - 34) + ' ' + n1(cy) + ' ' + n1(q.c + q.hx + 34) + ' ' + n1(cy) + ' ' + n1(q.c + q.hx) + ' ' + n1(q.hy) + '" fill="none" stroke="' + C.kit + '" stroke-width="3.5" stroke-linecap="round"/>' + grip([q.c - q.hx - 2, q.hy]) + grip([q.c + q.hx + 2, q.hy]); } }
  };

  FR.arms = { z: 0.82, hot: { shoulder: 1 }, a: { hx: 28, hy: 128 }, b: { hx: 30, hy: -10 } };

  /* A figure with hair is shrunk a little when the hair would leave the top of the picture.
     One size for the whole movement, and the same for the side and the front view. */
  function fit(id, build, z0) {
    var z = z0 || 1; if (!(BUILDS[build] || [])[5]) return z;
    var top = 1e9, ex = EX[id], fx = FR[id];
    function headY(p) { var tx = p.sh[0] - p.hip[0], ty = p.sh[1] - p.hip[1], tn = Math.hypot(tx, ty) || 1; return p.sh[1] + ty / tn * 25 + (p.nod || 0) * (tx / tn); }
    var A = {}, k, i, t, q; if (fx) { for (k in F0) A[k] = F0[k]; for (k in fx.a) A[k] = fx.a[k]; }
    for (i = 0; i <= 10; i++) { t = i / 10;
      if (ex) top = Math.min(top, headY(lift(mix(ex.a, ex.b, t), ex.arc, t, ['hip', 'sh'])));
      if (fx) { q = lift(mix(A, fx.b, t), fx.arc, t, ['sh']); top = Math.min(top, q.sh + q.hd); } }
    return Math.round(Math.min(z, (GROUND - 3) / (GROUND - (top - HAIR_TOP))) * 1000) / 1000;
  }
  function svg(inner, label, bare) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + label + '">' + (bare ? '' : '<line x1="24" y1="' + GROUND + '" x2="' + (W - 24) + '" y2="' + GROUND + '" stroke="' + C.line + '" stroke-width="4" stroke-linecap="round"/><ellipse cx="160" cy="' + (GROUND + 3) + '" rx="78" ry="5" fill="#14302F" opacity="0.09"/>') + inner + '</svg>';
  }
  return {
    has: function (id) { return !!EX[id]; },
    ids: function () { return Object.keys(EX); },
    hasFront: function (id) { return !!FR[id]; },
    frontIds: function () { return Object.keys(FR); },
    builds: function () { return Object.keys(BUILDS); },
    front: function (id, t, label, build) {
      var fx = FR[id], A = {}, k; for (k in F0) A[k] = F0[k]; for (k in fx.a) A[k] = fx.a[k];
      if (build) A.build = build;
      var g = frontFigure(lift(mix(A, fx.b, t), fx.arc, t, ['sh', 'hip', 'hy', 'fy']), fx);
      var z = fit(id, build, fx.z);
      if (z !== 1) g = '<g transform="translate(160 ' + GROUND + ') scale(' + z + ') translate(-160 ' + (-GROUND) + ')">' + g + '</g>';
      return svg(g, label || '', fx.view === 'Above');
    },
    frontLabel: function (id) { return (FR[id] && FR[id].view) || 'Front'; },
    frame: function (id, t, label, build) {
      var ex = EX[id], g = figure(lift(mix(ex.a, ex.b, t), ex.arc, t, ['hip', 'sh', 'hand', 'foot', 'hand2', 'foot2']), ex, build), z = fit(id, build, ex.z);
      if (z !== 1) g = '<g transform="translate(160 ' + GROUND + ') scale(' + z + ') translate(-160 ' + (-GROUND) + ')">' + g + '</g>';
      return svg(g, label || '');
    },
    kit: { kettlebell: kettlebell, dumbbell: dumbbell, plate: plate, bench: bench, mat: mat }
  };
})();
if (typeof module !== 'undefined') module.exports = FIG;
