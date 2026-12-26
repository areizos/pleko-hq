/* pleko Fit: the Progress screen. Muscles (last 7 days), personal bests, and a report per month.
   Everything is worked out on the phone from the logged workouts. Nothing here is sent.
   House rules: no streaks, no missed days, and a smaller number is never called worse. */
var PlekoProgress = (function () {
  'use strict';
  var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var NAMES = { chest: 'Chest', shoulders: 'Shoulders', biceps: 'Front of upper arms', triceps: 'Back of upper arms', forearms: 'Forearms', core: 'Belly', obliques: 'Sides of the belly', upperback: 'Upper back', lowerback: 'Lower back', glutes: 'Buttocks', quads: 'Front of thighs', hamstrings: 'Back of thighs', innerthighs: 'Inner thighs', calves: 'Calves' };
  var KEYS = Object.keys(NAMES), DAYS = 7, FULL = 6; // FULL: sets needed for the darkest orange, so one short session does not look like a full week
  function at(d) { return new Date(d + 'T12:00:00'); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(d, n) { var x = at(d); x.setDate(x.getDate() + n); return iso(x); }
  function monday(d) { return plus(d, -((at(d).getDay() + 6) % 7)); }
  function nice(d) { return Number(d.slice(8)) + ' ' + M[Number(d.slice(5, 7)) - 1].slice(0, 3); }
  function th(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','); }
  function many(n, w) { return th(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  /* ---------- which muscles an exercise works: 1 = main, 0.5 = helps ---------- */
  function words(text) {
    var t = ' ' + String(text || '').toLowerCase() + ' ', o = {};
    function hit(re, k) { if (re.test(t)) { k.split(' ').forEach(function (x) { o[x] = 1; }); t = t.replace(new RegExp(re.source, 'g'), ' '); } }
    hit(/(sides? of (the|your) )(core|belly)/, 'obliques'); hit(/(sides? of (the|your) back( \(lats\))?|lats)/, 'upperback');
    hit(/back of (the |your |standing )*thighs?/, 'hamstrings'); hit(/(front of (the |your )*thighs?|front thigh)/, 'quads'); hit(/(inner thighs?|groin)/, 'innerthighs');
    hit(/back of (the |your |upper )*arms?/, 'triceps'); hit(/front of (the |your |upper )*arms?/, 'biceps'); hit(/(back|front|tops?) of (the |your )*shoulders?|rear shoulders/, 'shoulders');
    hit(/biceps/, 'biceps'); hit(/triceps/, 'triceps'); hit(/forearms?|grip/, 'forearms'); hit(/shoulder blades/, 'upperback'); hit(/shoulders?/, 'shoulders');
    hit(/lower back|spine/, 'lowerback'); hit(/(middle|upper) (of your )?back|middle of your back/, 'upperback'); hit(/ back[ ,;.]/, 'upperback');
    hit(/buttocks?|glutes?|outer hips?/, 'glutes'); hit(/calf|calves/, 'calves'); hit(/chest/, 'chest'); hit(/core|belly/, 'core');
    if (/thighs?/.test(t)) { o.quads = 1; o.hamstrings = 0.5; }
    if (/arms?[ ,;.]/.test(t)) { if (o.chest) o.triceps = 1; else if (o.upperback) o.biceps = 1; else o.biceps = o.triceps = 1; }
    return o;
  }
  function musclesOf(e) {
    var o = {}, g = String(e['Muscle group'] || '');
    if (e.Grade === 'S') return o;
    if (/whole body/i.test(g)) ['shoulders', 'core', 'glutes', 'quads'].forEach(function (k) { o[k] = 0.5; });
    else o = words(g);
    if (/bird dog/i.test(e.Exercise)) { delete o.upperback; o.lowerback = 1; }
    var cue = [1, 2, 3].map(function (i) { return (String(e['Instruction ' + i] || '').split(/Feel it in: /)[1] || '').replace(/, (no|not) .*$/, '').replace(/, lower back stays.*$/, '').replace(/\. .*$/, ''); }).join(' '), h = words(cue + ' ');
    Object.keys(h).forEach(function (k) { if (!o[k]) o[k] = 0.5; });
    return o;
  }
  function load(logs, ex, today, days) {
    var from = plus(today, 1 - (days || DAYS)), sets = {}, out = { sets: sets, level: {} }, top = FULL;
    logs.forEach(function (l) { var e = ex[l[1]]; if (!e || l[0] < from || l[0] > today) return; var m = musclesOf(e); Object.keys(m).forEach(function (k) { sets[k] = (sets[k] || 0) + m[k] * (Number(l[3]) || 1); }); });
    KEYS.forEach(function (k) { if (sets[k] > top) top = sets[k]; });
    KEYS.forEach(function (k) { out.level[k] = sets[k] ? Math.round(sets[k] / top * 100) / 100 : 0; });
    return out;
  }
  // The figure's own colours (fit/musclemap.js), so the list and the picture always agree.
  function colour(v) { return window.PlekoMuscles ? PlekoMuscles.tint(v) : v ? '#E0600A' : '#2E9C97'; }
  var SEX = [['man', 'Man'], ['woman', 'Woman']];

  /* ---------- personal bests: more kilos, or more reps with the same kilos ---------- */
  function beats(w, r, b) { return w > b.w || (w === b.w && r > b.r); }
  function byDay(logs) { return logs.map(function (l, i) { return [l, i]; }).sort(function (a, b) { return a[0][0] < b[0][0] ? -1 : a[0][0] > b[0][0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  function bests(logs, ex) {
    var o = {};
    byDay(logs).forEach(function (l) {
      var e = ex[l[1]], w = Number(l[2]) || 0, r = Number(l[4]) || 0; if (!e || e.Grade === 'S' || !r) return;
      var b = o[l[1]] = o[l[1]] || { id: String(l[1]), name: e.Exercise, w: w, r: r, day: l[0], n: 0, wins: [], runs: [] };
      if (b.n && beats(w, r, b)) { b.w = w; b.r = r; b.day = l[0]; b.wins.push(l[0]); }
      b.n++; b.runs.push([l[0], w, r]);
    });
    return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return (b.wins.length ? 1 : 0) - (a.wins.length ? 1 : 0) || (a.day < b.day ? 1 : a.day > b.day ? -1 : b.n - a.n); });
  }

  /* ---------- a month ---------- */
  function sessions(logs, min) { var per = {}; logs.forEach(function (l) { (per[l[0]] = per[l[0]] || {})[l[1]] = 1; }); return Object.keys(per).filter(function (d) { return Object.keys(per[d]).length >= min; }).length; }
  function month(logs, ex, ym, min) {
    var mine = logs.filter(function (l) { return l[0].slice(0, 7) === ym; }), o = { ym: ym, sessions: sessions(mine, min), exercises: mine.length, reps: 0, kg: 0 };
    mine.forEach(function (l) { o.reps += l[3] * l[4]; o.kg += (l[2] || 0) * l[3] * l[4]; });
    o.bests = bests(logs.filter(function (l) { return l[0].slice(0, 7) <= ym; }), ex).filter(function (b) { return b.wins.some(function (d) { return d.slice(0, 7) === ym; }); });
    var s = load(mine, ex, ym + '-31', 31).sets;
    o.top = Object.keys(s).sort(function (a, b) { return s[b] - s[a]; }).slice(0, 2).map(function (k) { return NAMES[k].toLowerCase(); });
    return o;
  }
  function step(ym, n) { var d = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1 + n, 1, 12); return iso(d).slice(0, 7); }
  function mname(ym) { return M[Number(ym.slice(5)) - 1]; }

  /* ---------- the screen ---------- */
  function open(o) {
    var esc = o.esc, ex = {}, tab = o.tab || 'muscles', all = false, body = null, today = o.today, logs = o.logs, ym = today.slice(0, 7), sel = 11, look = { sex: o.look && o.look.sex === 'woman' ? 'woman' : 'man' }, picking = !o.look;
    o.exercises.forEach(function (e) { ex[e.ID] = e; });
    var known = logs.filter(function (l) { return ex[l[1]]; }), first = known.length ? byDay(known)[0][0].slice(0, 7) : ym;
    function val(b) { var u = o.secs(ex[b.id]) ? ' s' : ''; return b.w ? b.w + ' kg <small>× ' + b.r + u + '</small>' : b.r + (u || (b.r === 1 ? ' rep' : ' reps')); }

    // The look is the person's own choice. It stays on this phone and is never sent.
    function picker() {
      if (!window.PlekoMuscles3D && !window.PlekoMuscles) return '';
      function row(name, key, rows) { return '<div class="chips" role="group" aria-label="' + name + '">' + rows.map(function (r) { return '<button class="chip" data-look="' + key + '" data-v="' + r[0] + '" aria-pressed="' + (look[key] === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div>'; }
      return '<div class="p-look">' + (picking ? '<p>Pick the figure you like. It stays on this phone.</p>' + row('Figure', 'sex', SEX) : '<button class="link" id="p-look">Change the figure</button>') + '</div>';
    }
    function muscles() {
      var L = load(known, ex, today), on = KEYS.filter(function (k) { return L.sets[k]; }).sort(function (a, b) { return L.sets[b] - L.sets[a]; }), offs = KEYS.filter(function (k) { return !L.sets[k]; });
      return '<h2>The last 7 days</h2><p class="mute">The deeper the orange, the more sets that muscle did. Teal means not in these 7 days.</p><div class="p-body" id="p-body"></div><p class="mute" id="p-hint" hidden>Put a finger on it to stop it, then turn it yourself.</p>' + picker() +
        (on.length ? '<div class="p-list">' + on.map(function (k) { var n = Math.round(L.sets[k]) || 1; return '<div><span>' + NAMES[k] + '</span><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="' + Math.max(4, L.level[k] * 100) + '" height="8" fill="' + colour(L.level[k]) + '"/></svg><b>' + many(n, 'set') + '</b></div>'; }).join('') + '</div>' +
          (offs.length ? '<p class="p-off"><i aria-hidden="true"></i><span>Not in these 7 days: ' + list(offs.map(function (k) { return NAMES[k].toLowerCase(); })) + '.</span></p>' : '') + '<p class="mute">A muscle that only helps counts half. Stretches are not counted.</p>'
          : '<p>Log an exercise and it shows up here.</p>');
    }
    function line(b) {
      var kg = b.runs.some(function (r) { return r[1] > 0; }), v = b.runs.map(function (r) { return kg ? r[1] : r[2]; }); if (v.length < 2) return '<span></span>';
      var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), n = v.length - 1, y = function (x) { return hi === lo ? 16 : 26 - (x - lo) / (hi - lo) * 20; }, top = v.lastIndexOf(hi);
      return '<svg viewBox="0 0 96 32" aria-hidden="true"><path class="line" d="M' + v.map(function (x, i) { return (6 + i / n * 84).toFixed(1) + ' ' + y(x).toFixed(1); }).join('L') + '"/><circle class="peak" cx="' + (6 + top / n * 84).toFixed(1) + '" cy="' + y(hi).toFixed(1) + '" r="4"/></svg>';
    }
    function best() {
      var a = bests(known, ex), show = all ? a : a.slice(0, 6);
      return '<h2>Your best so far</h2><p class="mute">The most kilos, or the most reps where there is no weight.</p>' + (a.length ? '<div class="p-best">' + show.map(function (b) {
        var fresh = b.wins.length && b.day >= plus(today, -13);
        return '<div><div><b>' + esc(b.name) + '</b><span class="mute">' + nice(b.day) + (fresh ? ' · <em>new</em>' : b.n === 1 ? ' · first time' : '') + '</span></div>' + line(b) + '<strong>' + val(b) + '</strong></div>';
      }).join('') + '</div>' + (a.length > 6 ? '<button class="btn ghost p-all" id="p-all">' + (all ? 'Show fewer' : 'Show all ' + a.length) + '</button>' : '') : '<p>Log an exercise and your first best is set.</p>');
    }
    // Ahead of the month before? Say so. Otherwise only its number, with no judgement.
    function versus(n, p, pn) { return !p ? '' : n > p ? th(n - p) + ' more than ' + pn : n === p ? 'same as ' + pn : pn + ': ' + th(p); }
    function report() {
      var m = month(known, ex, ym, o.minEx), p = month(known, ex, step(ym, -1), o.minEx), pn = mname(p.ym), now = ym === today.slice(0, 7);
      function fact(n, t, q) { var v = versus(n, q, pn); return '<div><b>' + th(n) + '</b><span>' + t + '</span>' + (v ? '<small>' + v + '</small>' : '') + '</div>'; }
      var nav = '<div class="p-nav"><button class="btn ghost" id="p-prev" aria-label="Month before"' + (ym <= first ? ' disabled' : '') + '>‹</button><h2 aria-live="polite">' + mname(ym) + (ym.slice(0, 4) !== today.slice(0, 4) ? ' ' + ym.slice(0, 4) : '') + (now ? ' so far' : '') + '</h2><button class="btn ghost" id="p-next" aria-label="Month after"' + (now ? ' disabled' : '') + '>›</button></div>';
      return nav + (m.exercises ? '<div class="facts p-facts">' + fact(m.sessions, m.sessions === 1 ? 'session' : 'sessions', p.sessions) + fact(m.exercises, m.exercises === 1 ? 'exercise' : 'exercises', p.exercises) + fact(m.reps, 'reps', p.reps) + fact(m.kg, 'kg moved', p.kg) + '</div>' +
        (m.top.length ? '<p class="p-line">Most worked: <b>' + list(m.top) + '</b>.</p>' : '') +
        (m.bests.length ? '<p class="p-line p-new"><i aria-hidden="true"></i><span><b>' + many(m.bests.length, 'new best') + ':</b> ' + list(m.bests.slice(0, 3).map(function (b) { return esc(b.name); }).concat(m.bests.length > 3 ? [(m.bests.length - 3) + ' more'] : [])) + '.</span></p>' : '')
        : '<p class="p-line">Nothing logged in ' + mname(ym) + '.</p>');
    }
    function weeks() { var a = []; for (var k = 11; k >= 0; k--) { var f = plus(monday(today), -7 * k), t = plus(f, 6), w = known.filter(function (l) { return l[0] >= f && l[0] <= t; }); a.push({ from: f, exercises: w.length, sessions: sessions(w, o.minEx) }); } return a; }
    function rhythm() {
      var ws = weeks(), top = Math.max.apply(null, ws.map(function (w) { return w.sessions; }).concat(3)), H = top * 20, g = '', last = '', lx = -99;
      ws.forEach(function (w, i) { var x = 14 + i * 300 / 11, m = M[Number(w.from.slice(5, 7)) - 1].slice(0, 3); for (var k = 0; k < w.sessions; k++) g += '<circle class="p-dot" cx="' + x.toFixed(1) + '" cy="' + (H - 8 - k * 20) + '" r="8"/>'; if (m !== last && x - lx > 40) { g += '<text x="' + x.toFixed(1) + '" y="' + (H + 20) + '" text-anchor="middle">' + m + '</text>'; lx = x; } last = m; });
      var w = ws[sel];
      return '<section class="box"><h2>Sessions per week</h2><p class="mute">Each dot is one session. Last 12 weeks.</p><svg viewBox="0 0 328 ' + (H + 28) + '" role="img" aria-label="Sessions per week, oldest first: ' + ws.map(function (x) { return x.sessions; }).join(', ') + '">' + g + '</svg>' +
        '<h2 class="next">Exercises per week</h2><p class="mute">Tap a bar.</p>' + o.bars(ws, 'exercises', sel, 'exercises') + '<p class="mute" aria-live="polite">' + (sel === 11 ? 'This week' : 'Week of ' + nice(w.from)) + ': ' + many(w.exercises, 'exercise') + '</p></section>';
    }

    /* The turning 3D body where the phone can draw it and its file loads. Otherwise the flat front and back figure, otherwise only the list. */
    function figure(el) {
      var lv = load(known, ex, today).level, hint = document.getElementById('p-hint');
      function flat() {
        if (hint) hint.hidden = true;
        body = window.PlekoMuscles ? PlekoMuscles.mount(el, { look: { sex: look.sex, build: 'medium' }, load: lv, label: 'A figure, front and back, showing which muscles you trained in the last 7 days' }) : null;
        el.hidden = !body;
      }
      el.hidden = false;
      body = window.PlekoMuscles3D ? PlekoMuscles3D.mount(el, { src: (o.base || '../') + (look.sex === 'woman' ? 'muscle3d-woman.bin' : 'muscle3d.bin') + '?v=1', load: lv,
        label: 'A body turning slowly, showing which muscles you trained in the last 7 days. Drag or use the arrow keys to turn it.', onfail: function () { body = null; if (document.getElementById('p-body') === el) flat(); } }) : null;
      if (body) { if (hint) hint.hidden = false; } else flat();
    }
    function draw(focus) {
      if (body) { body.destroy(); body = null; }
      var y = focus ? window.scrollY : 0, T = [['muscles', 'Muscles'], ['bests', 'Bests'], ['months', 'Months']];
      o.shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>Your <em>progress</em></h1><div class="p-tabs">' + T.map(function (t) { return '<button data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<section class="box">' + (tab === 'muscles' ? muscles() : tab === 'bests' ? best() : report()) + '</section>' + (tab === 'months' ? rhythm() : ''));
      var el = document.getElementById('p-body');
      if (el) figure(el);
      o.on('#back', function () { if (body) { body.destroy(); body = null; } o.back(); });
      o.on('[data-t]', function (b) { tab = b.dataset.t; draw('[data-t=' + tab + ']'); });
      o.on('#p-look', function () { picking = true; draw('[data-look]'); });
      o.on('[data-look]', function (b) {
        if (look.sex === b.dataset.v) return;
        look = { sex: b.dataset.v }; o.saveLook(look); if (body) { body.destroy(); body = null; } figure(document.getElementById('p-body'));
        document.querySelectorAll('[data-look]').forEach(function (x) { x.setAttribute('aria-pressed', look[x.dataset.look] === x.dataset.v); });
      });
      o.on('#p-all', function () { all = !all; draw('#p-all'); });
      o.on('#p-prev', function () { ym = step(ym, -1); draw('#p-prev'); }); o.on('#p-next', function () { ym = step(ym, 1); draw('#p-next'); });
      document.querySelectorAll('.hit').forEach(function (b) { function go() { sel = Number(b.dataset.i); draw('.hit.on'); } b.addEventListener('click', go); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
      if (focus) { window.scrollTo(0, y); var f = document.querySelector(focus); if (f && !f.disabled) f.focus({ preventScroll: true }); else { f = document.querySelector('.p-nav button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); } }
    }
    draw();
  }
  return { open: open, musclesOf: musclesOf, load: load, bests: bests, beats: beats, month: month, colour: colour, KEYS: KEYS, NAMES: NAMES };
})();
if (typeof module !== 'undefined') module.exports = PlekoProgress;
