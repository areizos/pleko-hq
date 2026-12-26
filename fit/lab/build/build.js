/* Mock-up page: the simple front figure in six body types. Nothing is saved or sent. */
(function () {
  'use strict';
  var NAMES = { now: 'Today', slimmer: 'Slimmer', slim: 'Slim', athletic: 'Athletic man', athleticw: 'Athletic woman', fuller: 'Fuller' };
  var LIST = [[73, 'Jumping jacks'], [5, 'Dumbbell shoulder press'], [56, 'Barbell back squat'], [24, 'Pull-up'], [1, 'Goblet squat'], [76, 'Skipping rope'], [2, 'Push-up']];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, paused = reduce, q = /[?&]b=(\w+)/.exec(location.search), fixed = /[?&]t=([\d.]+)/.exec(location.search);
  var builds = window.FIG.builds(), pick = q && NAMES[q[1]] ? q[1] : 'athleticw', now = fixed ? Math.min(1, +fixed[1]) : 0;
  var line = document.getElementById('line'), rows = document.getElementById('rows'), pp = document.getElementById('pp');
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  line.innerHTML = builds.map(function (b) { return '<button type="button" class="bd-pick" data-b="' + b + '"><span class="bd-crop">' + window.FIG.front(73, 0, NAMES[b], b) + '</span>' + NAMES[b] + '</button>'; }).join('');
  rows.innerHTML = LIST.map(function (e, i) { return '<section class="bd-row"><h2>' + e[1] + '</h2><div class="bd-pair"><figure><div class="bd-fig" id="o' + i + '"></div><figcaption class="bd-left"></figcaption></figure><figure><div class="bd-fig" id="n' + i + '"></div><figcaption class="bd-name"></figcaption></figure></div></section>'; }).join('');
  function left() { return pick === 'athleticw' ? 'athletic' : 'now'; }   /* the woman is compared with the man, the others with today's figure */
  function marks() {
    Array.prototype.forEach.call(line.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-b') === pick); });
    Array.prototype.forEach.call(document.querySelectorAll('.bd-name'), function (c) { c.textContent = NAMES[pick]; });
    Array.prototype.forEach.call(document.querySelectorAll('.bd-left'), function (c) { c.textContent = NAMES[left()]; });
    document.getElementById('picked').textContent = 'Showing: ' + NAMES[pick];
    pp.textContent = paused ? 'Play' : 'Pause';
  }
  function draw(t) { LIST.forEach(function (e, i) { document.getElementById('o' + i).innerHTML = window.FIG.front(e[0], t, e[1] + ', ' + NAMES[left()], left()); document.getElementById('n' + i).innerHTML = window.FIG.front(e[0], t, e[1] + ', ' + NAMES[pick], pick); }); }
  line.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; pick = b.getAttribute('data-b'); marks(); draw(now); });
  pp.addEventListener('click', function () { paused = !paused; marks(); });
  marks(); draw(now);
  if (fixed) return;
  var last = 0;
  (function tick(ms) {
    if (!paused && ms - last > 33) { last = ms; var c = (ms / 1000) % 4.4; now = c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3); draw(now); }
    requestAnimationFrame(tick);
  })(0);
})();
