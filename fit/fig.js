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
  function mix(A, B, t) {
    var o = {};
    for (var k in A) {
      var a = A[k], b = B[k] === undefined ? a : B[k];
      o[k] = Array.isArray(a) ? a.map(function (v, i) { return lerp(v, b[i], t); }) : (typeof a === 'number' ? lerp(a, b, t) : a);
    }
    return o;
  }
  function n1(v) { return v.toFixed(1); }
  function ln(p, q, w, c) { return '<line x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function dot(p, r, c) { return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + r + '" fill="' + c + '"/>'; }
  function box(x, y, w, h, r, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>'; }
  function along(p, q, t) { return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }
  function off(p, q, d) { var dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; return [-dy / n * d, dx / n * d]; }
  function strip(p, q, t0, t1, d, w, c) { var o = off(p, q, d), a = along(p, q, t0), b = along(p, q, t1); return ln([a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], w, c); }

  /* pose: hip, sh (shoulder), hand, foot, toe [dx,dy], kb / eb = which way knee / elbow bends (1 or -1).
     Optional second limbs: hand2, foot2 (drawn lighter, behind). */
  function figure(p, ex) {
    var hot = ex.hot || {}, s = '';
    var knee = ik(p.hip, p.foot, L.thigh, L.shin, p.kb), elbow = ik(p.sh, p.hand, L.upper, L.fore, p.eb);
    var tx = p.sh[0] - p.hip[0], ty = p.sh[1] - p.hip[1], tn = Math.hypot(tx, ty) || 1;
    var head = [p.sh[0] + tx / tn * 25 + (p.nod || 0) * (-ty / tn), p.sh[1] + ty / tn * 25 + (p.nod || 0) * (tx / tn)];
    var toe = [p.foot[0] + p.toe[0], p.foot[1] + p.toe[1]];
    var J = { knee: knee, elbow: elbow, head: head, toe: toe };
    if (ex.back) s += ex.back(p, J);
    if (p.foot2) { var k2 = ik(p.hip, p.foot2, L.thigh, L.shin, p.kb2 || p.kb), t2 = p.toe2 || p.toe; s += ln(p.hip, k2, 21, C.far) + ln(k2, p.foot2, 15, C.far) + ln(p.foot2, [p.foot2[0] + t2[0], p.foot2[1] + t2[1]], 10, C.far); }
    if (p.hand2) { var e2 = ik(p.sh, p.hand2, L.upper, L.fore, p.eb2 || p.eb); s += ln(p.sh, e2, 14, C.far) + ln(e2, p.hand2, 11, C.far) + dot(p.hand2, 6.5, C.far); }
    s += ln(p.hip, knee, 23, hot.thigh ? C.hot : C.body) + ln(knee, p.foot, 16, hot.calf ? C.hot : C.body) + ln(p.foot, toe, 11, C.body);
    if (hot.ham) s += strip(p.hip, knee, 0.12, 0.9, p.kb * -5, 12, C.hot);
    s += ln(p.hip, p.sh, 30, C.body);
    if (hot.glute) s += dot(p.hip, 14, C.hot);
    if (hot.lats) s += strip(p.hip, p.sh, 0.42, 0.9, -7 * (p.face || 1), 14, C.hot);
    if (hot.lowback) s += strip(p.hip, p.sh, 0.08, 0.45, -8 * (p.face || 1), 12, C.hot);
    if (hot.chest) s += strip(p.hip, p.sh, 0.62, 0.92, 7 * (p.face || 1), 14, C.hot);
    if (hot.core) s += strip(p.hip, p.sh, 0.1, 0.55, 7 * (p.face || 1), 14, C.hot);
    s += dot(head, L.head, C.body);
    if (ex.mid) s += ex.mid(p, J);
    s += ln(p.sh, elbow, 15, hot.upper ? C.hot : C.body) + ln(elbow, p.hand, 12, hot.fore ? C.hot : C.body) + dot(p.hand, 7, C.body);
    if (hot.shoulder) s += dot(p.sh, 10, C.hot);
    if (ex.front) s += ex.front(p, J);
    return s;
  }

  // Equipment
  function kettlebell(c) { return '<path d="M' + n1(c[0] - 7) + ' ' + n1(c[1] - 9) + 'a7 8 0 0 1 14 0" fill="none" stroke="' + C.kit + '" stroke-width="5" stroke-linecap="round"/>' + dot([c[0], c[1] + 3], 13, C.kit); }
  function dumbbell(c) { return ln([c[0] - 9, c[1]], [c[0] + 9, c[1]], 5, C.kit) + box(n1(c[0] - 14), n1(c[1] - 9), 7, 18, 2.5, C.kit) + box(n1(c[0] + 7), n1(c[1] - 9), 7, 18, 2.5, C.kit); }
  function plate(c, r) { return dot(c, r || 20, C.kit) + dot(c, 4, C.kitSoft); }
  function bench(x, y, w) { return box(x, y, w, 12, 6, C.kitSoft) + ln([x + 12, y + 12], [x + 12, GROUND - 4], 8, C.kitSoft) + ln([x + w - 12, y + 12], [x + w - 12, GROUND - 4], 8, C.kitSoft); }
  function mat() { return box(40, GROUND - 6, 240, 6, 3, C.kitSoft); }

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
      a: { hip: [150, 120], sh: [152, 58], hand: [160, 126], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
      b: { hip: [150, 120], sh: [152, 58], hand: [176, 66], foot: [150, 224], toe: T, kb: -1, eb: -1, nod: 3 },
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

  function svg(inner, label) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + label + '"><line x1="24" y1="' + GROUND + '" x2="' + (W - 24) + '" y2="' + GROUND + '" stroke="' + C.line + '" stroke-width="4" stroke-linecap="round"/>' + inner + '</svg>';
  }
  return {
    has: function (id) { return !!EX[id]; },
    ids: function () { return Object.keys(EX); },
    frame: function (id, t, label) {
      var ex = EX[id], g = figure(mix(ex.a, ex.b, t), ex);
      if (ex.z) g = '<g transform="translate(160 ' + GROUND + ') scale(' + ex.z + ') translate(-160 ' + (-GROUND) + ')">' + g + '</g>';
      return svg(g, label || '');
    },
    kit: { kettlebell: kettlebell, dumbbell: dumbbell, plate: plate, bench: bench, mat: mat }
  };
})();
if (typeof module !== 'undefined') module.exports = FIG;
