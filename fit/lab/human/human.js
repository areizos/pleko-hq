/* pleko Fit: mock-up. The anatomical figure from the muscle map (fit/musclemap-data.js), bent at the shoulders, elbows, hips and knees
   so it can do an exercise. Front and back views only: the drawing has no side view. Nothing is saved or sent. */
(function (root) {
  'use strict';
  var C = { body: '#0A7A78', part: '#1D8C88', rest: '#2E9C97', line: '#006565', hair: '#004E4E', kit: '#8A9A98', hot: '#E0600A', help: '#F0A24A' };
  /* Where the joints sit in the drawing, as steps from the middle line: [sideways, down]. */
  var J = {
    m: { f: { sh: [104, 352], el: [164, 508], wr: [232, 690], hip: [62, 720], kn: [66, 985], an: [58, 1290] },
         b: { sh: [106, 352], el: [166, 510], wr: [236, 690], hip: [62, 730], kn: [64, 990], an: [56, 1290] } },
    f: { f: { sh: [92, 332], el: [152, 482], wr: [238, 652], hip: [56, 700], kn: [58, 1020], an: [48, 1385] },
         b: { sh: [92, 332], el: [152, 484], wr: [238, 650], hip: [56, 710], kn: [58, 1020], an: [48, 1385] } }
  };
  /* Half the width of the trunk at five heights (share of the body's height): beyond it is an arm. Same table as musclemap.js. */
  var TRUNK = [[0.17, 0.085], [0.24, 0.078], [0.37, 0.062], [0.47, 0.074], [0.60, 0.090]];
  function trunk(t) { if (t <= TRUNK[0][0]) return TRUNK[0][1]; for (var i = 0; i < 4; i++) if (t <= TRUNK[i + 1][0]) return TRUNK[i][1] + (TRUNK[i + 1][1] - TRUNK[i][1]) * (t - TRUNK[i][0]) / (TRUNK[i + 1][0] - TRUNK[i][0]); return TRUNK[4][1]; }
  /* The women's hair (a bob, Alex's pick), copied from musclemap.js. */
  var BOB = {
    f: ['M236 246C220 170 232 60 320 36C408 60 420 170 404 246C396 260 372 260 366 246L366 150L274 150L274 246C268 260 244 260 236 246Z', 'M244 160C236 95 262 40 320 38C378 40 404 95 396 160C392 128 380 104 352 98C330 110 290 118 262 112C252 124 247 140 244 160Z'],
    b: ['', 'M1052 246C1038 160 1060 44 1142 40C1224 44 1246 160 1232 246C1200 264 1084 264 1052 246Z']
  };
  var REST = { sh: 0, el: 0, hip: 0, kn: 0, ts: 1, ss: 1, up: 0 };
  function step(x, a, b) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function rot(p, o, deg) { var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }

  /* Moves one point of the drawing. Works on a mirrored copy, so both sides use the same sums. */
  function mover(j, P, top, H, narrow) {
    var ax = [j.wr[0] - j.sh[0], j.wr[1] - j.sh[1]], L = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1]); ax = [ax[0] / L, ax[1] / L];
    var Le = (j.el[0] - j.sh[0]) * ax[0] + (j.el[1] - j.sh[1]) * ax[1];
    function leg(p) {
      var wk = step(p[1], j.kn[1] - 45, j.kn[1] + 45), q = [p[0], p[1]];
      if (wk > 0) { q[1] = j.kn[1] + (q[1] - j.kn[1]) * (1 + (P.ss - 1) * wk); q = rot(q, j.kn, -P.kn * wk); }
      q[1] = j.hip[1] + (q[1] - j.hip[1]) * P.ts;
      return rot(q, j.hip, -P.hip);
    }
    var drop = j.an[1] - leg(j.an)[1];   /* feet stay on the floor: the body comes down by this much */
    /* kind: 'arm' (an arm muscle or a hand) or 'body' (trunk, head, legs) */
    var mv = function (x, y, kind) {
      var p = [x, y], u = (x - j.sh[0]) * ax[0] + (y - j.sh[1]) * ax[1], d = Math.abs((x - j.sh[0]) * ax[1] - (y - j.sh[1]) * ax[0]);
      var w = trunk((y - top) / H) * H * narrow, far = u > L - 40 && x > j.wr[0] - 50 ? 40 : 0;
      var arm = kind === 'body' ? 0 : 1;
      if (kind === 'cap') { p = rot(p, j.sh, -P.sh * 0.5 * step(u, -150, -40)); return [p[0], p[1] + drop - P.up]; }   /* the shoulder muscle goes half way with the arm */
      if (arm > 0) {
        var wa = step(u, -50, 50) * arm, wf = step(u, Le - 40, Le + 40) * arm;
        if (wf > 0) p = rot(p, j.el, -P.el * wf);
        p = rot(p, j.sh, -P.sh * wa);
      }
      if (arm < 1) {
        var wl = step(y, j.hip[1] - 60, j.hip[1] + 50);
        wl *= 1 - arm; if (wl > 0) { var q = leg([x, y]); p = [p[0] + (q[0] - x) * wl, p[1] + (q[1] - y) * wl]; }
      }
      return [p[0], p[1] + drop - P.up];
    };
    /* The line between trunk and arm, from above the shoulder down past the hand. The outline is drawn twice, once each side of it. */
    mv.split = function (y) { return Math.max(trunk((y - top) / H) * H * narrow + 8, j.sh[0] + (y - j.sh[1]) * ax[0] / ax[1] - 75); };
    mv.from = j.sh[1] - 40; mv.to = j.wr[1] + 170;
    return mv;
  }
  var seq = 0;
  /* The outline is one shape for the whole body, so it is only used for trunk, head and legs: this cuts the arms off it. */
  function clips(cx, mv, id) {
    var a = [], y, sh = mv(0, mv.from, 'body')[1] - mv.from;
    for (y = mv.from; y <= mv.to; y += 12) a.push([mv.split(y), y]);
    var body = [[-900, mv.from - 900], [900, mv.from - 900], [900, mv.from]].concat(a, [[900, mv.to], [900, mv.to + 900], [-900, mv.to + 900], [-900, mv.to]], a.slice().reverse().map(function (q) { return [-q[0], q[1]]; }), [[-900, mv.from]]);
    return '<clipPath id="' + id + '"><path d="M' + body.map(function (q) { return Math.round(cx + q[0]) + ' ' + Math.round(q[1] + sh); }).join('L') + 'Z"/></clipPath>';
  }
  var ARM = { shoulders: 1, biceps: 1, triceps: 1, forearms: 1 };
  function bend(d, cx, mv, key, j) {
    if (key) return turn(d, cx, mv, key === 'shoulders' ? 'cap' : ARM[key] ? 'arm' : 'body');
    /* no name (hands, knees, feet, neck): each closed shape is a hand if its middle is out by the wrist */
    return hands(d, cx, j).map(function (s) { return turn(s[0], cx, mv, s[1]); }).join('');
  }
  function hands(d, cx, j) {
    return d.split(/(?=M)/).map(function (s) { var n = s.match(/-?[\d.]+ -?[\d.]+/g) || [], x = 0, y = 0; n.forEach(function (q) { q = q.split(' '); x += Math.abs(+q[0] - cx); y += +q[1]; }); x /= n.length || 1; y /= n.length || 1;
      return [s, x > j.wr[0] - 70 && y > j.el[1] && y < j.wr[1] + 170 ? 'arm' : 'body']; });
  }
  function turn(d, cx, mv, kind) {
    return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, xs, ys) { var s = +xs < cx ? -1 : 1, p = mv(Math.abs(+xs - cx), +ys, kind); return Math.round((cx + s * p[0]) * 10) / 10 + ' ' + Math.round(p[1] * 10) / 10; });
  }
  function mix(a, b, t) { var o = {}; for (var k in REST) { var x = a[k] == null ? REST[k] : a[k], y = b[k] == null ? REST[k] : b[k]; o[k] = x + (y - x) * t; } return o; }

  /* One frame as SVG text. ex = { view: 'f' | 'b', hot: { quads: 1, ... }, a: pose, b: pose, kit: function }, t from 0 to 1. */
  function frame(ex, t, label, sex) {
    var s = sex === 'woman' ? 'f' : 'm', D = root.PlekoMuscleData[s][ex.view], j = J[s][ex.view], box = D.box, cx = (box[0] + box[2]) / 2, P = mix(ex.a, ex.b, t), top = j.sh[1] - 520, mv = mover(j, P, box[1], box[3] - box[1], s === 'f' ? 0.9 : 1), bob = s === 'f' ? BOB[ex.view] : ['', ''];
    function path(d, fill, key, kind) { return '<path d="' + (kind ? turn(d, cx, mv, kind) : bend(d, cx, mv, key, j)) + '"' + (kind ? ' clip-path="url(#' + id + ')"' : '') + ' fill="' + fill + '" stroke="' + C.line + '" stroke-width="1.6" stroke-linejoin="round"/>'; }
    var id = 'hm' + (++seq);
    /* the arms have no outline of their own: their muscles and hands, drawn fat in the body colour, stand in for it */
    function under(col, w) {
      return D.parts.map(function (p) {
        var d = ARM[p[0]] ? turn(p[1], cx, mv, p[0] === 'shoulders' ? 'cap' : 'arm') : p[0] ? '' : hands(p[1], cx, j).map(function (s) { return s[1] === 'arm' ? turn(s[0], cx, mv, 'arm') : ''; }).join('');
        return d ? '<path d="' + d + '" fill="' + col + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round"/>' : '';
      }).join('');
    }
    function at(name) { return mv(j[name][0], j[name][1], 'body'); }
    function grip() { return (function () { var e = rot(j.wr, j.el, -P.el), p = rot([j.wr[0] + 22 * 0.35, j.wr[1] + 52], j.el, -P.el); p = rot(p, j.sh, -P.sh); var w = mv(j.wr[0], j.wr[1], 'arm'); return [p[0], p[1] + (w[1] - rot(e, j.sh, -P.sh)[1])]; })(); }
    var hand = grip();
    if (ex.hang) { P.up = hand[1] - (top + ex.hang); hand = grip(); }   /* hanging from a bar: the hands stay, the body moves */
    var q = { cx: cx, hand: hand, sh: at('sh'), top: top, C: C }, kit = ex.kit ? ex.kit(q) : ['', ''];
    var h = '<svg viewBox="' + (cx - 420) + ' ' + (j.sh[1] - 520) + ' 840 ' + (j.an[1] + 80 - j.sh[1] + 520) + '" role="img" aria-label="' + label + '">' + '<defs>' + clips(cx, mv, id) + '</defs>' + kit[0] + path(D.edge, C.body, '', 'body') + under(C.line, 21) + under(C.body, 17) + (bob[0] ? path(bob[0], C.hair, 'hair') : '');
    D.parts.forEach(function (p) { var v = p[0] && ex.hot[p[0]]; h += path(p[1], p[0] === 'hair' ? C.hair : !p[0] ? C.part : v >= 1 ? C.hot : v ? C.help : C.rest, p[0]); });
    return h + (bob[1] ? path(bob[1], C.hair, 'hair') : '') + kit[1] + '</svg>';
  }
  function bar(q, y, half, plate) {
    var s = '<rect x="' + (q.cx - half) + '" y="' + (y - 7) + '" width="' + half * 2 + '" height="14" rx="7" fill="' + q.C.kit + '"/>';
    if (plate) [-1, 1].forEach(function (m) { s += '<rect x="' + (q.cx + m * (half - 34) - 13) + '" y="' + (y - plate) + '" width="26" height="' + plate * 2 + '" rx="8" fill="' + q.C.kit + '"/>'; });
    return s;
  }
  function bells(q) { return [-1, 1].map(function (m) { var x = q.cx + m * q.hand[0], y = q.hand[1]; return '<rect x="' + (x - 62) + '" y="' + (y - 9) + '" width="124" height="18" rx="9" fill="' + q.C.kit + '"/><rect x="' + (x - 70) + '" y="' + (y - 30) + '" width="30" height="60" rx="9" fill="' + q.C.kit + '"/><rect x="' + (x + 40) + '" y="' + (y - 30) + '" width="30" height="60" rx="9" fill="' + q.C.kit + '"/>'; }).join(''); }

  var EX = [
    { id: 73, name: 'Jumping jacks', view: 'f', hot: { shoulders: 1, calves: 1, quads: 0.5 }, a: {}, b: { sh: 128, hip: 15, up: 46 } },
    { id: 5, name: 'Dumbbell shoulder press', view: 'f', hot: { shoulders: 1, triceps: 0.5 }, a: { sh: 62, el: 96 }, b: { sh: 128, el: 22 }, kit: function (q) { return [bells(q), '']; } },
    { id: 56, name: 'Barbell back squat', view: 'f', hot: { quads: 1, innerthighs: 0.5 }, a: { sh: 30, el: 150, hip: 6 }, b: { sh: 30, el: 150, hip: 24, kn: -30, ts: 0.6, ss: 0.94 }, kit: function (q) { return [bar(q, q.sh[1] - 34, 380, 74), '']; } },
    { id: 24, name: 'Pull-up', view: 'b', hot: { upperback: 1, forearms: 0.5 }, hang: 150, a: { sh: 150, el: 6 }, b: { sh: 106, el: 84 }, kit: function (q) { return [bar(q, q.top + 150, 400, 0), '']; } }
  ];
  root.PlekoHuman = { frame: frame, list: EX };
})(window);
