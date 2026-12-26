/* pleko Fit: the muscle map. A flat figure, front and back, with every muscle its own shape.
   Needs musclemap-data.js (the drawings) loaded first and musclemap.css for sizes.

   window.PlekoMuscles.mount(el, { look: { sex: 'man' | 'woman', build: 'slim' | 'medium' | 'athletic' | 'full' }, load, label })
   gives back { set({ look, load }), destroy() }, or null when the drawings are missing.
   load = { chest: 0.4, quads: 1, ... } from 0 (not touched) to 1 (worked most). Colour is set by code: no picture per combination.
   The look is the person's own choice and stays on the phone. Nothing here is saved or sent. */
(function (root) {
  'use strict';
  var KEYS = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'obliques', 'upperback', 'lowerback', 'glutes', 'quads', 'hamstrings', 'innerthighs', 'calves'];
  /* Look "C4", chosen by Alex on 26 Dec 2026: a dark teal figure, worked muscles from honey to orange. */
  var C = { body: '#0A7A78', part: '#1D8C88', rest: '#2E9C97', line: '#006565', hair: '#004E4E', ramp: ['#F3DFAC', '#F0A24A', '#E0600A'] };
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function tint(v) {
    if (!(v > 0)) return C.rest;
    var x = Math.min(1, v) * 2, i = x >= 1 ? 1 : 0, f = x - i, a = rgb(C.ramp[i]), b = rgb(C.ramp[i + 1] || C.ramp[i]);
    return '#' + [0, 1, 2].map(function (k) { return ('0' + Math.round(a[k] + (b[k] - a[k]) * f).toString(16)).slice(-2); }).join('');
  }

  /* Builds: how wide the body is at seven heights, 1 = as drawn: neck, shoulders, chest, waist, hips, thighs, calves. Then the arms. */
  var BUILDS = {
    slim: [[0.95, 0.92, 0.88, 0.84, 0.88, 0.86, 0.88], 0.96],
    medium: [[1, 1, 1, 1, 1, 1, 1], 1],
    athletic: [[1.08, 1.16, 1.14, 1.02, 1.03, 1.10, 1.08], 1.04],
    full: [[1.10, 1.08, 1.16, 1.34, 1.24, 1.18, 1.10], 1.04]
  };
  var BANDS = [0.11, 0.17, 0.25, 0.37, 0.46, 0.58, 0.80];                      /* where those seven sit, as a share of the height */
  var TRUNK = [[0.17, 0.085], [0.24, 0.078], [0.37, 0.062], [0.47, 0.074], [0.60, 0.090]];   /* half width of the trunk: beyond it is an arm */
  function widthAt(t, s) {
    if (t <= 0.07) return 1;
    if (t <= BANDS[0]) return 1 + (s[0] - 1) * (t - 0.07) / (BANDS[0] - 0.07);
    for (var i = 0; i < 6; i++) if (t <= BANDS[i + 1]) { var f = (t - BANDS[i]) / (BANDS[i + 1] - BANDS[i]); f = f * f * (3 - 2 * f); return s[i] + (s[i + 1] - s[i]) * f; }
    var e = Math.min(1, (t - 0.80) / 0.2); return s[6] + (1 + (s[6] - 1) * 0.4 - s[6]) * e;
  }
  function trunkAt(t) {
    if (t <= TRUNK[0][0] || t >= TRUNK[4][0]) return 9;
    for (var i = 0; i < 4; i++) if (t <= TRUNK[i + 1][0]) return TRUNK[i][1] + (TRUNK[i + 1][1] - TRUNK[i][1]) * (t - TRUNK[i][0]) / (TRUNK[i + 1][0] - TRUNK[i][0]);
    return 9;
  }
  /* Every shape is "M L C Q Z" steps with x y pairs, so reshaping is: move each x away from or towards the middle. */
  function reshape(d, box, build, narrow) {
    var cx = (box[0] + box[2]) / 2, H = box[3] - box[1], s = build[0], arm = build[1];
    return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, xs, ys) {
      var x = +xs, y = +ys, t = (y - box[1]) / H, k = widthAt(t, s), w = trunkAt(t) * H * narrow, dx = x - cx, a = dx < 0 ? -dx : dx;
      var nx = a <= w ? cx + dx * k : cx + (dx < 0 ? -1 : 1) * (w * k + (a - w) * arm);
      return Math.round(nx * 10) / 10 + ' ' + ys;
    });
  }
  /* The women's hair (a bob, chosen by Alex): under the head, over the forehead, and from behind. */
  var BOB = {
    under: 'M236 246C220 170 232 60 320 36C408 60 420 170 404 246C396 260 372 260 366 246L366 150L274 150L274 246C268 260 244 260 236 246Z',
    over: 'M244 160C236 95 262 40 320 38C378 40 404 95 396 160C392 128 380 104 352 98C330 110 290 118 262 112C252 124 247 140 244 160Z',
    back: 'M1052 246C1038 160 1060 44 1142 40C1224 44 1246 160 1232 246C1200 264 1084 264 1052 246Z'
  };
  var NS = 'http://www.w3.org/2000/svg';
  function node(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }

  function mount(el, opt) {
    var D = root.PlekoMuscleData;
    if (!el || !D || !document.createElementNS) return null;
    opt = opt || {};
    var wrap = document.createElement('div'), shapes = [], look = {}, load = {}, alive = true;
    wrap.className = 'mm-fig';
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', opt.label || 'A figure, front and back, showing which muscles were worked');
    el.appendChild(wrap);

    function side(sex, which, build, half, topY) {
      var S = D[sex][which], box = S.box, narrow = sex === 'f' ? 0.9 : 1, cx = (box[0] + box[2]) / 2;
      var svg = node('svg', { viewBox: (cx - half) + ' ' + topY + ' ' + half * 2 + ' ' + (box[3] + 12 - topY), 'aria-hidden': 'true', focusable: 'false' });
      function add(d, fill, key) { var p = node('path', { d: d, fill: fill, stroke: C.line, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }); svg.appendChild(p); if (key) shapes.push([p, key]); }
      add(reshape(S.edge, box, build, narrow), C.body);
      if (sex === 'f' && which === 'f') add(BOB.under, C.hair);
      S.parts.forEach(function (p) { add(reshape(p[1], box, build, narrow), p[0] === 'hair' ? C.hair : p[0] ? tint(load[p[0]]) : C.part, p[0] !== 'hair' && p[0]); });
      if (sex === 'f') add(which === 'f' ? BOB.over : BOB.back, C.hair);
      return svg;
    }
    function draw() {
      var sex = look.sex === 'woman' ? 'f' : 'm', build = BUILDS[look.build] || BUILDS.medium, f = D[sex].f.box, b = D[sex].b.box;
      /* both sides get the same frame, wide enough for the widest build, so front and back are the same size */
      var half = Math.max(f[2] - f[0], b[2] - b[0]) / 2 * 1.14, topY = sex === 'f' ? 22 : Math.min(f[1], b[1]) - 78;   /* room above the outline for the hair */
      shapes = [];
      while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
      wrap.appendChild(side(sex, 'f', build, half, topY));
      wrap.appendChild(side(sex, 'b', build, half, topY));
    }
    function paint() { shapes.forEach(function (s) { s[0].setAttribute('fill', tint(load[s[1]])); }); }
    function takeLoad(l) { load = {}; KEYS.forEach(function (k) { var v = l && +l[k]; load[k] = v > 0 ? Math.min(1, v) : 0; }); }

    look = { sex: opt.look && opt.look.sex, build: opt.look && opt.look.build };
    takeLoad(opt.load);
    draw();

    /* spin: one figure that turns slowly, the front and the back drawing swap as it passes side-on.
       A finger stops it and turns it. With reduce-motion it stands still until it is dragged. */
    var turn = null;
    if (opt.spin) turn = (function () {
      var still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var yaw = 0, vel = 0, auto = !still, held = false, raf = 0, last = 0, seen = true, pid = null, px = 0, pt = 0;
      wrap.classList.add('mm-turn'); wrap.tabIndex = 0;
      function pose() {
        var c = Math.cos(yaw), k = Math.max(0.03, Math.abs(c)), kids = wrap.children, i;
        for (i = 0; i < kids.length; i++) {
          var on = (i === 0) === (c >= 0);
          kids[i].style.visibility = on ? 'visible' : 'hidden';
          kids[i].style.transform = on ? 'scaleX(' + k.toFixed(4) + ')' : '';
          kids[i].style.opacity = on ? (0.72 + 0.28 * k).toFixed(3) : '';       /* a little darker side-on, like a turning body */
        }
      }
      function frame(now) {
        raf = 0; if (!alive) return;
        var dt = Math.min(0.05, (now - last) / 1000 || 0.016), moving = false; last = now;
        if (!held) {
          if (auto) { vel += (0.42 - vel) * Math.min(1, dt * 2.5); moving = true; }   /* about 15 seconds a turn */
          else if (Math.abs(vel) > 0.02) { vel *= Math.pow(0.04, dt); moving = true; } else vel = 0;
          yaw += vel * dt;
        }
        pose();
        if ((moving || held) && seen && !document.hidden) raf = root.requestAnimationFrame(frame);
      }
      function wake() { if (alive && !raf) { last = root.performance.now(); raf = root.requestAnimationFrame(frame); } }
      function said() { if (opt.onspin) opt.onspin(auto); }
      function down(e) { if (pid !== null) return; pid = e.pointerId; held = true; auto = false; vel = 0; px = e.clientX; pt = e.timeStamp; try { wrap.setPointerCapture(pid); } catch (x) {} said(); wake(); }
      function move(e) {
        if (e.pointerId !== pid) return;
        var dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt) / 1000, k = 5.2 / (wrap.clientWidth || 300);
        yaw += dx * k; vel = vel * 0.6 + (dx * k / dt) * 0.4; if (vel > 9) vel = 9; if (vel < -9) vel = -9;
        px = e.clientX; pt = e.timeStamp;
      }
      function up(e) { if (e.pointerId !== pid) return; pid = null; held = false; if (still || e.timeStamp - pt > 120) vel = 0; wake(); }
      function key(e) { var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); auto = false; vel = 0; yaw += d * 0.26; said(); pose(); }
      wrap.addEventListener('pointerdown', down); wrap.addEventListener('pointermove', move);
      wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up); wrap.addEventListener('keydown', key);
      document.addEventListener('visibilitychange', wake);
      var io = root.IntersectionObserver ? new root.IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) wake(); }) : null;
      if (io) io.observe(wrap);
      pose(); wake();
      return {
        pose: pose,
        go: function (on) { auto = !!on && !still; if (!auto) vel = 0; said(); wake(); },
        face: function (back) { auto = false; vel = 0; yaw = back ? Math.PI : 0; said(); pose(); },
        off: function () { if (raf) root.cancelAnimationFrame(raf); if (io) io.disconnect(); document.removeEventListener('visibilitychange', wake); }
      };
    })();

    return {
      spin: function (on) { if (turn) turn.go(on); },
      face: function (back) { if (turn) turn.face(back); },
      set: function (o) {
        if (!alive || !o) return;
        if (o.load) takeLoad(o.load);
        if (o.look && (o.look.sex !== look.sex || o.look.build !== look.build)) { look = { sex: o.look.sex, build: o.look.build }; draw(); if (turn) turn.pose(); }
        else if (o.load) paint();
      },
      destroy: function () { if (!alive) return; alive = false; if (turn) turn.off(); shapes = []; if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    };
  }
  root.PlekoMuscles = { mount: mount, keys: KEYS.slice(), builds: Object.keys(BUILDS), tint: tint };
})(window);
