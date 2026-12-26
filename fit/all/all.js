/* Overview page: every exercise on one long screen, one row each, all drawings moving on one clock. */
(function () {
  'use strict';
  var root = document.getElementById('all'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, paused = reduce, rows = [], now = 0;
  var LOOKS = [['', 'Today'], ['athletic', 'Man'], ['athleticw', 'Woman']], m = /[?&]b=(\w+)/.exec(location.search), look = m && FIG.builds().indexOf(m[1]) > -1 ? m[1] : '';   /* which figure does the exercises: today's, or the athletic man or woman */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  var two = 0, h = '<div class="all-top"><div><h1>Every drawing</h1><p id="count"></p></div><div class="all-looks" id="looks">' + LOOKS.map(function (l) { return '<button class="all-btn" type="button" data-b="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div><button class="all-btn" id="pp" type="button"></button></div>';
  FIT_ALL.forEach(function (e) {
    if (!FIG.has(e.id)) return;
    var f = FIG.hasFront(e.id); if (f) two++;
    h += '<section class="row" data-id="' + e.id + '"><div><h2>' + esc(e.n) + (f ? '<span class="tag">2 angles</span>' : '') + (e.noisy ? '<span class="tag">noisy</span>' : '') + '</h2><p class="meta">' + esc(e.g) + (e.h ? ' · hold ' + esc(e.h) + ' s' : '') + '</p><ul>' +
      e.t.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div><div class="figs' + (f ? '' : ' one') + '"><div class="ang" data-l="Side"></div>' + (f ? '<div class="ang" data-l="' + FIG.frontLabel(e.id) + '"></div>' : '') + '</div></section>';
  });
  root.innerHTML = h;
  document.getElementById('count').textContent = document.querySelectorAll('.row').length + ' exercises, ' + two + ' with a second angle.';
  var pp = document.getElementById('pp');
  function label() { pp.textContent = paused ? 'Play' : 'Pause'; }
  pp.addEventListener('click', function () { paused = !paused; label(); });
  label();
  var looks = document.getElementById('looks');
  function marks() { [].forEach.call(looks.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-b') === look); }); }
  looks.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; look = b.getAttribute('data-b'); marks(); rows.forEach(function (r) { draw(r, now); }); });
  marks();
  function draw(r, t) {
    var a = r.el.querySelectorAll('.ang');
    a[0].innerHTML = FIG.frame(r.id, t, r.name + ', from the side', look || undefined);
    if (a[1]) a[1].innerHTML = FIG.front(r.id, t, r.name + ', second angle', look || undefined);
  }
  [].forEach.call(document.querySelectorAll('.row'), function (el) {
    var r = { el: el, id: el.getAttribute('data-id'), name: el.querySelector('h2').firstChild.textContent, on: false };
    rows.push(r); draw(r, 0);
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { rows.forEach(function (r) { if (r.el === x.target) r.on = x.isIntersecting; }); }); }, { rootMargin: '100px' });
    rows.forEach(function (r) { io.observe(r.el); });
  } else rows.forEach(function (r) { r.on = true; });
  var last = 0;
  (function tick(ms) {
    if (!paused && ms - last > 33) {
      last = ms;
      var c = (ms / 1000) % 4.4, t = c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3);
      now = t; rows.forEach(function (r) { if (r.on) draw(r, t); });
    }
    requestAnimationFrame(tick);
  })(0);
})();
