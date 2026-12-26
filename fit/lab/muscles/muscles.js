/* pleko Fit: mock-up page for the spinning muscle map. Made-up numbers, nothing is saved or sent. */
(function () {
  'use strict';
  var NAMES = { chest: 'Chest', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', core: 'Abs', obliques: 'Sides', upperback: 'Upper back', lowerback: 'Lower back', glutes: 'Buttocks', quads: 'Front of thighs', hamstrings: 'Back of thighs', innerthighs: 'Inner thighs', calves: 'Calves' };
  /* sets in the last 7 days */
  var WEEKS = [
    ['A normal week', { chest: 9, shoulders: 6, biceps: 3, triceps: 6, forearms: 2, core: 8, obliques: 3, upperback: 12, lowerback: 4, glutes: 10, quads: 16, hamstrings: 7, innerthighs: 0, calves: 3 }],
    ['Legs only', { glutes: 12, quads: 14, hamstrings: 9, innerthighs: 4, calves: 6, core: 2 }],
    ['Upper body', { chest: 12, shoulders: 9, biceps: 8, triceps: 8, forearms: 4, upperback: 14, core: 3 }],
    ['Nothing yet', {}]
  ];
  var keys = window.PlekoBody.keys, pick = 0, fig = null;
  var spin = document.getElementById('spin'), list = document.getElementById('list'), weeks = document.getElementById('weeks');

  function loadOf(sets) { var top = 0, o = {}; keys.forEach(function (k) { top = Math.max(top, sets[k] || 0); }); keys.forEach(function (k) { o[k] = top ? (sets[k] || 0) / top : 0; }); return o; }
  function show() {
    var sets = WEEKS[pick][1], load = loadOf(sets);
    list.innerHTML = keys.slice().sort(function (a, b) { return (sets[b] || 0) - (sets[a] || 0); }).map(function (k) {
      var n = sets[k] || 0, t = n ? 1 + Math.round(load[k] * 4) : 0;
      return '<li' + (n ? '' : ' class="zero"') + '><i class="t' + t + '"></i>' + NAMES[k] + '<b>' + (n ? n + (n === 1 ? ' set' : ' sets') : 'not yet') + '</b></li>';
    }).join('');
    Array.prototype.forEach.call(weeks.children, function (b, i) { b.setAttribute('aria-pressed', i === pick); });
    if (fig) fig.set({ load: load });
  }
  function label(on) { spin.textContent = on ? 'Pause' : 'Spin'; spin.setAttribute('aria-pressed', on); }

  weeks.innerHTML = WEEKS.map(function (w, i) { return '<button type="button" class="mm-chip" data-i="' + i + '">' + w[0] + '</button>'; }).join('');
  weeks.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { pick = +b.getAttribute('data-i'); show(); } });

  var m = /[?&]look=(\w+)-(\w+)-(\w+)/.exec(location.search), start = /[?&]week=(\d)/.exec(location.search);
  if (start && WEEKS[+start[1]]) pick = +start[1];
  fig = window.PlekoBody.mount(document.getElementById('stage'), {
    look: m ? { sex: m[1], height: m[2], build: m[3] } : { sex: 'man', height: 'medium', build: 'medium' },
    label: 'A standing figure. Muscles worked more in the last 7 days are a deeper orange.',
    onspin: label
  });
  if (!fig) { document.getElementById('stage').hidden = true; spin.hidden = true; document.getElementById('none').hidden = false; }
  else { label(fig.spin()); spin.addEventListener('click', function () { fig.spin(!fig.spin()); }); }
  show();
})();
