/* Mock-up page: today's drawing next to the human-like figure, both on one clock. Nothing is saved or sent. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, paused = reduce, sex = /[?&]sex=woman/.test(location.search) ? 'woman' : 'man', fixed = /[?&]t=([\d.]+)/.exec(location.search);
  var rows = document.getElementById('rows'), pp = document.getElementById('pp'), box = document.getElementById('sex'), list = window.PlekoHuman.list;
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  rows.innerHTML = list.map(function (e, i) {
    return '<section class="hm-row"><h2>' + e.name + '</h2><div class="hm-pair"><figure><div class="hm-fig hm-old" id="o' + i + '"></div><figcaption>Today</figcaption></figure><figure><div class="hm-fig hm-new" id="n' + i + '"></div><figcaption>Human-like, from ' + (e.view === 'b' ? 'behind' : 'the front') + '</figcaption></figure></div></section>';
  }).join('');
  box.innerHTML = [['man', 'Man'], ['woman', 'Woman']].map(function (r) { return '<button type="button" class="hm-chip" data-s="' + r[0] + '">' + r[1] + '</button>'; }).join('');
  function marks() { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === sex); }); pp.textContent = paused ? 'Play' : 'Pause'; }
  function draw(t) {
    list.forEach(function (e, i) {
      document.getElementById('o' + i).innerHTML = window.FIG.hasFront(e.id) ? window.FIG.front(e.id, t, e.name + ', today') : window.FIG.frame(e.id, t, e.name + ', today');
      document.getElementById('n' + i).innerHTML = window.PlekoHuman.frame(e, t, e.name + ', human-like figure', sex);
    });
  }
  var now = fixed ? Math.min(1, +fixed[1]) : 0;
  box.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; sex = b.getAttribute('data-s'); marks(); draw(now); });
  pp.addEventListener('click', function () { paused = !paused; marks(); });
  marks(); draw(now);
  if (fixed) return;
  var last = 0;
  (function tick(ms) {
    if (!paused && ms - last > 33) { last = ms; var c = (ms / 1000) % 4.4; now = c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3); draw(now); }
    requestAnimationFrame(tick);
  })(0);
})();
