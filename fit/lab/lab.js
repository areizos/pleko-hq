/* Lab page: the same two exercises drawn in the current style and five more detailed ones. */
(function () {
  'use strict';
  var root = document.getElementById('all'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, paused = reduce;
  var STYLES = [
    ['Now', 'The flat style that is live in the app.'],
    ['A · Joints', 'Flat, plus a pale dot on every joint so you see where each part hinges.'],
    ['B · Soft light', 'A highlight along each limb and a shadow on the floor.'],
    ['C · Outlined', 'Tapered limbs with a dark outline, so overlapping parts stay separate.'],
    ['D · Sculpted', 'Tapered limbs with light and shade, and a ring at each joint.'],
    ['E · Bone and muscle', 'Pale limbs with the muscle drawn inside and thin lines to the joints it attaches to.']
  ];
  var EXS = [[1, 'Goblet squat'], [2, 'Push-up']], figs = STYLES.map(function (_, i) { return makeFIG(i); }), cells = [];
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  var h = '<div class="all-top"><div><h1>Drawing styles</h1><p>Two exercises, the style in the app now and five with more detail. Tell me the letter you like.</p></div><button class="all-btn" id="pp" type="button"></button></div>';
  EXS.forEach(function (e) {
    h += '<h2 class="lab-h">' + e[1] + '</h2><div class="lab-grid">';
    STYLES.forEach(function (s, i) { h += '<div class="lab-card"><h3>' + s[0] + '</h3><p>' + s[1] + '</p><div class="figs" data-ex="' + e[0] + '" data-s="' + i + '"><div class="ang" data-l="Side"></div><div class="ang" data-l="Front"></div></div></div>'; });
    h += '</div>';
  });
  root.innerHTML = h;
  [].forEach.call(document.querySelectorAll('.figs'), function (el) { cells.push({ a: el.children[0], b: el.children[1], id: +el.getAttribute('data-ex'), f: figs[+el.getAttribute('data-s')] }); });
  function draw(t) { cells.forEach(function (c) { c.a.innerHTML = c.f.frame(c.id, t, 'Side view'); c.b.innerHTML = c.f.front(c.id, t, 'Front view'); }); }
  var pp = document.getElementById('pp');
  function label() { pp.textContent = paused ? 'Play' : 'Pause'; }
  pp.addEventListener('click', function () { paused = !paused; label(); });
  label(); draw(reduce ? 0.8 : 0);
  var last = 0;
  (function tick(now) {
    if (!paused && now - last > 33) { last = now; var c = (now / 1000) % 4.4; draw(c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3)); }
    requestAnimationFrame(tick);
  })(0);
})();
