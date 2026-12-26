/* pleko Fit: mock-up page for the muscle map. Made-up numbers, nothing is saved or sent. */
(function () {
  'use strict';
  var NAMES = { chest: 'Chest', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', core: 'Abs', obliques: 'Sides', upperback: 'Upper back', lowerback: 'Lower back', glutes: 'Buttocks', quads: 'Front of thighs', hamstrings: 'Back of thighs', innerthighs: 'Inner thighs', calves: 'Calves' };
  /* sets in the last 7 days */
  var WEEKS = [
    ['A normal week', { chest: 9, shoulders: 5, triceps: 6, core: 7, obliques: 2, upperback: 12, glutes: 10, quads: 16, hamstrings: 4 }],
    ['Legs only', { glutes: 12, quads: 14, hamstrings: 9, innerthighs: 4, calves: 6, core: 2 }],
    ['Upper body', { chest: 12, shoulders: 9, biceps: 8, triceps: 8, forearms: 4, upperback: 14, core: 3 }],
    ['Nothing yet', {}]
  ];
  var SEX = [['man', 'Man'], ['woman', 'Woman']], BUILD = [['slim', 'Slim'], ['medium', 'Medium'], ['athletic', 'Athletic'], ['full', 'Fuller']];
  var keys = window.PlekoMuscles.keys, pick = 0, look = { sex: 'man', build: 'medium' }, fig = null;
  var list = document.getElementById('list');
  var q = /[?&]look=(\w+)-(\w+)/.exec(location.search), w = /[?&]week=(\d)/.exec(location.search);
  if (q) look = { sex: q[1], build: q[2] };
  if (w && WEEKS[+w[1]]) pick = +w[1];

  function loadOf(sets) { var top = 0, o = {}; keys.forEach(function (k) { top = Math.max(top, sets[k] || 0); }); keys.forEach(function (k) { o[k] = top ? (sets[k] || 0) / top : 0; }); return o; }
  function chips(id, rows, now, tap) {
    var box = document.getElementById(id);
    box.innerHTML = rows.map(function (r, i) { return '<button type="button" class="mm-chip" data-i="' + i + '" aria-pressed="' + (now() === i) + '">' + r + '</button>'; }).join('');
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tap(+b.getAttribute('data-i')); Array.prototype.forEach.call(box.children, function (c, i) { c.setAttribute('aria-pressed', now() === i); }); show(); });
  }
  function show() {
    var sets = WEEKS[pick][1], load = loadOf(sets);
    list.innerHTML = keys.slice().sort(function (a, b) { return (sets[b] || 0) - (sets[a] || 0); }).map(function (k) {
      var n = sets[k] || 0, t = n ? 1 + Math.round(load[k] * 4) : 0;
      return '<li' + (n ? '' : ' class="zero"') + '><i class="t' + t + '"></i>' + NAMES[k] + '<b>' + (n ? n + (n === 1 ? ' set' : ' sets') : 'not yet') + '</b></li>';
    }).join('');
    if (fig) fig.set({ look: look, load: load });
  }
  chips('sex', SEX.map(function (r) { return r[1]; }), function () { return look.sex === 'woman' ? 1 : 0; }, function (i) { look = { sex: SEX[i][0], build: look.build }; if (view === 0) build(); });
  chips('build', BUILD.map(function (r) { return r[1]; }), function () { return Math.max(0, BUILD.map(function (r) { return r[0]; }).indexOf(look.build)); }, function (i) { look = { sex: look.sex, build: BUILD[i][0] }; });
  chips('weeks', WEEKS.map(function (r) { return r[0]; }), function () { return pick; }, function (i) { pick = i; });
  var VIEW = ['3D', 'Turning cut-out', 'Front and back'], view = /[?&]view=flat/.test(location.search) ? 2 : /[?&]view=cut/.test(location.search) ? 1 : 0, stage = document.getElementById('stage');
  var HINT = 'Put a finger on it to stop it, then turn it yourself.';
  function build() {
    var load = loadOf(WEEKS[pick][1]), hint = document.getElementById('hint');
    if (fig) fig.destroy();
    fig = null; hint.hidden = view === 2; hint.textContent = HINT;
    if (view === 0) {
      fig = window.PlekoMuscles3D.mount(stage, { src: look.sex === 'woman' ? '../../muscle3d-woman.bin?v=1' : '../../muscle3d.bin?v=1', load: load, label: 'A body turning slowly. Muscles worked more in the last 7 days are a deeper orange. Drag or use the arrow keys to turn it.', onfail: function () { fig = null; view = 1; build(); hint.textContent = 'The 3D body could not load here, so this is the cut-out.'; } });
      if (fig) { document.body.classList.add('is-3d'); return; }
      view = 1; hint.textContent = 'This phone cannot draw the 3D body, so this is the cut-out.';
    }
    document.body.classList.remove('is-3d');
    fig = window.PlekoMuscles.mount(stage, { look: look, load: load, spin: view === 1, label: view === 2 ? 'A figure, front and back. Muscles worked more in the last 7 days are a deeper orange.' : 'A figure turning slowly. Muscles worked more in the last 7 days are a deeper orange. Drag or use the arrow keys to turn it.' });
  }
  chips('view', VIEW, function () { return view; }, function (i) { view = i; build(); });
  build(); show();
})();
