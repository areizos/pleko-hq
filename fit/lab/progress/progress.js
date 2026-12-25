/* Mock-up of the Progress screen, with made-up workouts. The sums are the ones the app would use on real entries. */
(function () {
  'use strict';
  var app = document.getElementById('app'), MIN_EX = 2, M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var NAMES = { 1: 'Goblet squat', 4: 'One-arm dumbbell row', 2: 'Push-up', 5: 'Dumbbell shoulder press', 3: 'Glute bridge' }, TODAY = '2026-12-25';
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function at(day) { return new Date(day + 'T12:00:00'); }
  function plus(day, n) { var d = at(day); d.setDate(d.getDate() + n); return iso(d); }
  function monday(day) { return plus(day, -((at(day).getDay() + 6) % 7)); }
  function nice(day) { var d = at(day); return d.getDate() + ' ' + M[d.getMonth()]; }
  function th(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','); }

  // Sample entries: [day, exercise, kg, sets, reps]. Sessions per week, oldest first.
  var perWeek = [1, 2, 3, 2, 0, 2, 3, 3, 2, 1, 3, 2], logs = [], n = 0, first = plus(monday(TODAY), -77);
  var kg = { 1: [8, 8, 10, 10, 10, 12, 12, 12, 14, 14], 4: [10, 10, 12, 12, 12, 12, 14, 12, 14, 14], 5: [6, 6, 8, 8, 8, 8, 8, 8, 8, 8] }, rp = { 2: [6, 7, 8, 8, 10, 9, 11, 12, 12, 13], 3: [12, 12, 14, 12, 15, 15, 12, 12, 14, 12] };
  perWeek.forEach(function (c, w) {
    for (var s = 0; s < c; s++, n++) {
      var day = plus(first, w * 7 + s * 2), k = Math.min(9, Math.floor(n / 2.5));
      [1, 2, 4, 5, 3].slice(0, 3 + (n * 2) % 3).forEach(function (id) { logs.push([day, id, kg[id] ? kg[id][k] : 0, 3, rp[id] ? rp[id][k] : 10]); });
    }
  });

  function sessions(from, to) { var per = {}; logs.forEach(function (l) { if (l[0] >= from && l[0] <= to) (per[l[0]] = per[l[0]] || {})[l[1]] = 1; }); return Object.keys(per).filter(function (d) { return Object.keys(per[d]).length >= MIN_EX; }).length; }
  function sums(from, to) { var o = { ex: 0, reps: 0, kg: 0 }; logs.forEach(function (l) { if (l[0] < from || l[0] > to) return; o.ex++; o.reps += l[3] * l[4]; o.kg += l[2] * l[3] * l[4]; }); return o; }
  function periods(mode) {
    var out = [], k;
    if (mode === 'week') for (k = 11; k >= 0; k--) { var a = plus(monday(TODAY), -7 * k); out.push({ from: a, to: plus(a, 6), name: k ? 'Week of ' + nice(a) : 'This week' }); }
    else for (k = 5; k >= 0; k--) { var d = at(TODAY), s = new Date(d.getFullYear(), d.getMonth() - k, 1, 12), e = new Date(d.getFullYear(), d.getMonth() - k + 1, 0, 12); out.push({ from: iso(s), to: iso(e), short: M[s.getMonth()], name: k ? M[s.getMonth()] : 'This month' }); }
    return out;
  }
  // A month name under the first week that starts in that month, unless it would touch the one before.
  function monthMarks(ps, x) { var last = '', lastX = -99, h = ''; ps.forEach(function (p, i) { var m = M[at(p.from).getMonth()]; if (m !== last && x(i) - lastX > 40) { h += '<text x="' + x(i) + '" y="BOTTOM" text-anchor="middle">' + m + '</text>'; lastX = x(i); } last = m; }); return h; }

  function often() {
    var ps = periods('week'), c = ps.map(function (p) { return sessions(p.from, p.to); }), avg = c.reduce(function (a, b) { return a + b; }, 0) / 12, top = Math.max.apply(null, c.concat(3)), H = top * 20;
    var x = function (i) { return 14 + i * (300 / 11); }, g = '';
    c.forEach(function (v, i) { if (!v) g += '<circle class="none" cx="' + x(i) + '" cy="' + (H - 8) + '" r="4"/>'; for (var k = 0; k < v; k++) g += '<circle class="dot" cx="' + x(i) + '" cy="' + (H - 8 - k * 20) + '" r="8"/>'; });
    return '<section class="box"><h2>How often</h2><p class="big">' + avg.toFixed(1) + '<small>sessions a week on average</small></p>' +
      '<svg viewBox="0 0 328 ' + (H + 28) + '" role="img" aria-label="Sessions per week over the last 12 weeks: ' + c.join(', ') + '">' + g + monthMarks(ps, x).replace(/BOTTOM/g, H + 22) + '</svg><p class="mute">Each dot is one session. Last 12 weeks.</p></section>';
  }

  var mode = 'week', sel = null;
  function much() {
    var ps = periods(mode), v = ps.map(function (p) { return sums(p.from, p.to); }), top = Math.max.apply(null, v.map(function (o) { return o.ex; })) || 1, H = 120, W = 328 / ps.length, bw = Math.min(24, W - 6);
    if (sel === null) sel = ps.length - 1;
    var x = function (i) { return W * i + W / 2; }, g = '';
    v.forEach(function (o, i) {
      var h = o.ex / top * (H - 20), y = H - h, r = Math.min(4, h);
      g += '<g class="hit' + (i === sel ? ' on' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + ps[i].name + ': ' + o.ex + ' exercises"><rect class="area" x="' + W * i + '" y="0" width="' + W + '" height="' + (H + 24) + '"/>' +
        (h ? '<path class="bar" d="M' + (x(i) - bw / 2) + ' ' + H + 'V' + (y + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + H + 'z"/>' : '') +
        (i === sel ? '<text class="v" x="' + x(i) + '" y="' + (y - 6) + '" text-anchor="middle">' + o.ex + '</text>' : '') + '</g>';
    });
    g += '<line class="base" x1="0" x2="328" y1="' + H + '" y2="' + H + '"/>' + (mode === 'week' ? monthMarks(ps, x).replace(/BOTTOM/g, H + 20) : ps.map(function (p, i) { return '<text x="' + x(i) + '" y="' + (H + 20) + '" text-anchor="middle">' + p.short + '</text>'; }).join(''));
    var o = v[sel];
    return '<div class="head"><h2>How much</h2><div class="seg"><button data-m="week" aria-pressed="' + (mode === 'week') + '">Week</button><button data-m="month" aria-pressed="' + (mode === 'month') + '">Month</button></div></div>' +
      '<p class="mute">Exercises done. Tap a bar.</p><svg viewBox="0 0 328 ' + (H + 28) + '">' + g + '</svg>' +
      '<p class="mute" aria-live="polite">' + ps[sel].name + ': ' + o.ex + ' exercises</p><div class="two"><div><b>' + th(o.reps) + '</b><span>reps in total</span></div><div><b>' + th(o.kg) + ' kg</b><span>moved in total</span></div></div>' +
      '<details><summary>See it as a table</summary><table><tr><th>When</th><th>Exercises</th><th>Reps</th><th>kg</th></tr>' + v.map(function (q, i) { return '<tr><td>' + ps[i].name + '</td><td>' + q.ex + '</td><td>' + th(q.reps) + '</td><td>' + th(q.kg) + '</td></tr>'; }).reverse().join('') + '</table></details>';
  }
  function drawMuch() {
    var el = document.getElementById('much'), open = el.querySelector('details') && el.querySelector('details').open; el.innerHTML = much(); if (open) el.querySelector('details').open = true;
    el.querySelectorAll('[data-m]').forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.m; sel = null; drawMuch(); el.querySelector('[data-m=' + mode + ']').focus(); }); });
    el.querySelectorAll('.hit').forEach(function (b) {
      function go() { sel = +b.dataset.i; drawMuch(); el.querySelector('.hit.on').focus(); }
      b.addEventListener('click', go); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  function byExercise() {
    return '<section class="box"><h2>Exercise by exercise</h2><p class="mute">Weight over time. Reps when there is no weight.</p>' + Object.keys(NAMES).map(function (id) {
      var mine = logs.filter(function (l) { return String(l[1]) === id; }), w = mine.some(function (l) { return l[2] > 0; }), val = mine.map(function (l) { return w ? l[2] : l[4]; }), u = w ? ' kg' : ' reps';
      if (mine.length < 2) return '';
      var t0 = at(mine[0][0]), t1 = at(mine[mine.length - 1][0]), lo = Math.min.apply(null, val), hi = Math.max.apply(null, val), pad = Math.max(1, (hi - lo) * 0.1);
      var X = function (l) { return 8 + (at(l[0]) - t0) / (t1 - t0) * 144; }, Y = function (v) { return hi === lo ? 24 : 40 - (v - lo + pad) / (hi - lo + 2 * pad) * 32; };
      var pts = mine.map(function (l, i) { return X(l).toFixed(1) + ' ' + Y(val[i]).toFixed(1); });
      return '<div class="ex"><b>' + NAMES[id] + '</b><div class="ln"><div>' + val[0] + u + '<small>' + nice(mine[0][0]) + '</small></div><svg viewBox="0 0 160 48" role="img" aria-label="' + NAMES[id] + ': first ' + val[0] + u + ', latest ' + val[val.length - 1] + u + '"><path class="line" d="M' + pts.join('L') + '"/><circle class="first" cx="8" cy="' + Y(val[0]) + '" r="4"/><circle class="latest" cx="152" cy="' + Y(val[val.length - 1]) + '" r="6"/></svg><div>' + val[val.length - 1] + u + '<small>' + nice(mine[mine.length - 1][0]) + '</small></div></div></div>';
    }).join('') + '</section>';
  }
  app.innerHTML = '<header class="top"><span class="brand">pleko <em>Fit</em></span><span class="mute">Mock-up</span></header><h1>Your <em>progress</em></h1><p class="sample">Made-up numbers, so you can judge the look. The real screen would use your own workouts.</p>' + often() + '<section class="box" id="much"></section>' + byExercise();
  drawMuch();
})();
