/* pleko Fit: the screen. n8n and the Google Sheet stay the engine.
   The app fetches all its data once, then works out sessions, swaps and targets itself,
   so taps never wait for the server. Entries are saved in the background. */
(function () {
  'use strict';
  var BUILD = 11;
  var WHO = 'athletic'; // the figure every drawing uses (Alex's pick, 26 Dec 2026)
  var API = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/workout-api';
  var NEEDS = 'Needs (; = all, | = any of)';
  var app = document.getElementById('app');
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var KEY = new URLSearchParams(location.search).get('k');
  if (KEY) KEY = KEY.replace(/\s+/g, '');
  if (KEY) LS.set('fit-k', KEY); else KEY = (LS.get('fit-k') || '').replace(/\s+/g, '');
  /* Rows marked "Friends only" in the Sheet (the jump exercises) are for the friends' version, not this app. */
  function mine(d) { if (d && d.exercises) d.exercises = d.exercises.filter(function (e) { return !/^yes$/i.test(String(e['Friends only'] || '').trim()); }); return d; }
  var D = mine(LS.get('fit-data')), Q = LS.get('fit-q') || [], st = {}, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function call(o) { o.key = KEY; return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }); }
  function today() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }); }
  function on(sel, fn) { app.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { fn(b); }); }); }

  /* ---------- data ---------- */
  function logs() { return D.logs.concat(Q.map(function (q) { return [q.date, q.name, q.w, q.s, q.r]; })); }
  function setting(k) { var r = D.settings.find(function (x) { return x.k === k; }); return r ? r.v : ''; }
  function loadData() {
    return call({ action: 'data' }).then(function (r) {
      if (r && r.ok) { D = mine(r); LS.set('fit-data', D); return true; }
      return r && r.error ? r.error : 'No answer';
    });
  }

  /* ---------- the brain (same rules as the n8n one) ---------- */
  function num(v) { return Number(String(v).replace(',', '.')); }
  function totalOf(w, s, r) { return (w > 0 ? w : 1) * s * r; }
  function logsOf(name) { return logs().filter(function (l) { return l[1] === name; }); }
  function mondayOf(t) { var d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toLocaleDateString('sv-SE'); }
  function sessionsNow() {
    var mon = mondayOf(today()), per = {}, minEx = Number(setting('Minimum exercises for a session to count')) || 2;
    logs().forEach(function (l) { if (l[0] >= mon) { (per[l[0]] = per[l[0]] || {})[l[1]] = 1; } });
    return Object.keys(per).filter(function (d) { return Object.keys(per[d]).length >= minEx; }).length;
  }
  function target() { return Number(setting('Sessions per week')) || 3; }
  function lastOf(name) {
    var mine = logsOf(name); if (!mine.length) return null;
    var d = mine.map(function (l) { return l[0]; }).sort().pop();
    var l = mine.filter(function (x) { return x[0] === d; }).pop();
    return { date: d, w: l[2] || 0, s: l[3], r: l[4] };
  }
  function lastDate(name) { return logsOf(name).map(function (l) { return l[0]; }).sort().pop() || '0000-00-00'; }
  function r05(x) { return Math.round(x * 2) / 2; }
  function fmtT(w, s, r) { return (w > 0 ? w + ' kg · ' : '') + s + ' × ' + r; }
  function recentAvg(name) {
    var byDate = {}; logsOf(name).forEach(function (l) { byDate[l[0]] = l; });
    var ds = Object.keys(byDate).sort().slice(-3); if (!ds.length) return null;
    var m = function (i) { return ds.reduce(function (p, d) { return p + (byDate[d][i] || 0); }, 0) / ds.length; };
    return { w: r05(m(2)), s: Math.round(m(3)), r: Math.round(m(4)), n: ds.length };
  }
  function aimOf(av, secs) {
    var w = av.w, s = av.s, r = av.r;
    if (secs) r += 5; else if (w > 0 && r >= 12) { w = r05(w + 2); r = 8; } else r += 1;
    return { w: w, s: s, r: r };
  }
  function parseNums(txt) {
    var n = (String(txt).replace(/,/g, '.').match(/\d+(\.\d+)?/g) || []).map(Number);
    if (n.length >= 3) return { w: n[0], s: n[1], r: n[2] };
    if (n.length === 2) return { w: 0, s: n[0], r: n[1] };
    return null;
  }
  function needsOf(e) { return String(e[NEEDS] || '').split(/[;|]/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function eligibleAt(place) {
    var owns = {}; D.places.forEach(function (p) { if (p.p === place) owns[String(p.e).trim().toLowerCase()] = 1; });
    return function (ex) {
      var n = String(ex[NEEDS] || '').trim(); if (!n) return true;
      return n.split(';').map(function (s) { return s.trim(); }).filter(Boolean).every(function (g) { return g.split('|').some(function (i) { return owns[i.trim().toLowerCase()]; }); });
    };
  }
  function stretchSetOf(place) { return /^Stretches: whole/.test(place) ? 'Whole' : /^Stretches: pelvic/.test(place) ? 'Pelvic' : ''; }
  function regionWords(g) {
    var t = String(g || '').toLowerCase();
    t = t.replace(/back of (the )?thighs?/g, 'hamstrings').replace(/back of (the )?(upper )?arms?/g, 'triceps').replace(/front of (the )?thighs?/g, 'quads').replace(/front of (the )?(upper )?arms?/g, 'biceps')
      .replace(/thighs?/g, 'quads').replace(/buttocks|glutes/g, 'glutes').replace(/lats|middle back|upper back|rear shoulders/g, 'back').replace(/belly|sides of the core/g, 'core');
    return t.split(/[^a-z]+/).filter(function (w) { return w && ['and', 'of', 'the', 'in', 'front', 'sides', 'whole', 'body', 'grip', 'upper', 'lower', 'rear', 'hips'].indexOf(w) < 0; });
  }
  function card(e) {
    var S_ = e.Grade === 'S', sug = String(e['Starting suggestion'] || ''), secs = /seconds/.test(sug);
    var av = S_ ? null : recentAvg(e.Exercise), aim = av ? aimOf(av, secs) : null, st0 = !av && !S_ ? parseNums(sug) : null;
    return {
      id: String(e.ID), name: e.Exercise, group: e['Muscle group'], grade: e.Grade, img: String(e['Image URL'] || ''),
      lines: [e['Instruction 1'], e['Instruction 2'], e['Instruction 3']].filter(Boolean),
      last: lastOf(e.Exercise), secs: secs,
      avg: av ? fmtT(av.w, av.s, av.r) + (secs ? ' s' : '') : null, avgN: av ? av.n : 0,
      aim: aim || st0, aimText: aim ? fmtT(aim.w, aim.s, aim.r) + (secs ? ' s' : '') : (st0 ? sug : ''),
      hold: S_ ? (Number(e['Hold (seconds)']) || 45) : null,
      est: !av && !S_ && /^My estimate/.test(String(e['Suggestion basis'] || ''))
    };
  }
  // Least recently done first, then spread over different body regions, then keep to kit already in use.
  function pick(pool, count) {
    var sorted = pool.map(function (e) { return { e: e, d: lastDate(e.Exercise), r: Math.random() }; }).sort(function (x, y) { return x.d.localeCompare(y.d) || x.r - y.r; }).map(function (x) { return x.e; });
    var chosen = [], used = {}, regions = {};
    var take = function (e) { chosen.push(e); needsOf(e).forEach(function (x) { used[x] = 1; }); regionWords(e['Muscle group']).forEach(function (w) { regions[w] = (regions[w] || 0) + 1; }); };
    var overlap = function (e) { return regionWords(e['Muscle group']).reduce(function (p, w) { return p + (regions[w] || 0); }, 0); };
    var kit = function (e) { var n = needsOf(e); return n.length ? n.filter(function (x) { return used[x]; }).length / n.length : 0.5; };
    while (chosen.length < count && chosen.length < sorted.length) {
      var left = sorted.filter(function (e) { return chosen.indexOf(e) < 0; });
      if (!chosen.length) { take(left[0]); continue; }
      var minO = Math.min.apply(null, left.map(overlap)), cands = left.filter(function (e) { return overlap(e) === minO; }), best = cands[0];
      cands.forEach(function (e) { if (kit(e) > kit(best)) best = e; });
      take(best);
    }
    return chosen;
  }
  function groupByKit(list) {
    var keyOf = function (e) { return needsOf(e)[0] || ''; }, order = [];
    list.forEach(function (e) { var k = keyOf(e); if (order.indexOf(k) < 0) order.push(k); });
    order.sort(function (x, y) { return (x === '' ? -1 : 0) - (y === '' ? -1 : 0); });
    return list.slice().sort(function (x, y) { return order.indexOf(keyOf(x)) - order.indexOf(keyOf(y)); });
  }
  function buildSession(place, minutes) {
    var set = stretchSetOf(place), plan;
    if (set) {
      var pool = D.exercises.filter(function (e) { return e.Grade === 'S' && String(e['Stretch set'] || '').indexOf(set) >= 0 && needsOf(e).length === 0; });
      plan = pick(pool, Math.min(pool.length, Math.max(2, Math.round(minutes / 2.5))));
    } else {
      var n = Math.max(1, Math.round(minutes / (Number(setting('Minutes per exercise')) || 4)));
      plan = groupByKit(pick(D.exercises.filter(function (e) { return e.Grade !== 'S'; }).filter(eligibleAt(place)), n));
    }
    return plan.map(card);
  }
  function swapFor(place, id, planIds, exclude) {
    var ex = D.exercises.find(function (e) { return String(e.ID) === String(id); }); if (!ex) return null;
    var ban = {}; exclude.concat([id]).concat(planIds).forEach(function (x) { ban[String(x)] = 1; });
    var usedEq = {}, curEq = {}; needsOf(ex).forEach(function (x) { curEq[x] = 1; });
    D.exercises.forEach(function (e) { if (planIds.indexOf(String(e.ID)) >= 0) needsOf(e).forEach(function (x) { usedEq[x] = 1; }); });
    var set = stretchSetOf(place), isS = ex.Grade === 'S', elig = eligibleAt(place);
    var pool = D.exercises.filter(function (e) { return !ban[String(e.ID)] && (isS ? e.Grade === 'S' : e.Grade !== 'S'); });
    pool = set ? pool.filter(function (e) { return String(e['Stretch set'] || '').indexOf(set) >= 0 && needsOf(e).length === 0; }) : pool.filter(elig);
    var rw = regionWords(ex['Muscle group']);
    var scored = pool.map(function (e) {
      var nd = needsOf(e), ov = regionWords(e['Muscle group']).filter(function (w) { return rw.indexOf(w) >= 0; }).length;
      return { e: e, ov: ov, same: nd.length && nd.every(function (x) { return curEq[x]; }) ? 1 : 0, fit: nd.length ? nd.filter(function (x) { return usedEq[x]; }).length / nd.length : 0.5, d: lastDate(e.Exercise), r: Math.random() };
    }).filter(function (x) { return isS || x.ov > 0; });
    scored.sort(function (x, y) { return x.same - y.same || y.ov - x.ov || y.fit - x.fit || x.d.localeCompare(y.d) || x.r - y.r; });
    return scored.length ? card(scored[0].e) : null;
  }
  function compare(c, w, s, r) {
    if (c.grade === 'S') return { cmp: 'stretch' };
    var prev = logsOf(c.name); if (!prev.length) return { cmp: 'first' };
    var l = lastOf(c.name), lt = totalOf(l.w, l.s, l.r), nt = totalOf(w, s, r);
    var totals = prev.map(function (x) { return totalOf(x[2] || 0, x[3], x[4]); });
    return { cmp: nt > lt ? 'up' : nt < lt ? 'down' : 'same', pct: Math.round((nt - lt) / lt * 100), best: nt > Math.max.apply(null, totals) };
  }

  /* ---------- saving in the background ---------- */
  var flushing = false, flushTimer = null;
  function saveQ() { LS.set('fit-q', Q); syncNote(); }
  function flush() {
    if (flushing || !Q.length) return; flushing = true; syncNote();
    var q = Q[0];
    call({ action: 'log', id: q.id, w: q.w, s: q.s, r: q.r, place: q.place, mins: q.mins, date: q.date, retry: q.tries > 0 }).then(function (r) {
      flushing = false;
      if (r && (r.ok || r.error)) { Q.shift(); if (r.ok) { D.logs.push([q.date, q.name, q.w, q.s, q.r]); LS.set('fit-data', D); } saveQ(); flush(); }
      else retryLater(q);
    }).catch(function () { flushing = false; retryLater(q); });
  }
  function retryLater(q) { q.tries = (q.tries || 0) + 1; saveQ(); clearTimeout(flushTimer); flushTimer = setTimeout(flush, 20000); }
  function syncNote() {
    var el = document.getElementById('sync'); if (!el) return;
    el.textContent = !Q.length ? '' : flushing ? 'Saving ' + Q.length + '…' : Q.length + ' waiting for signal, they are safe on this phone';
  }
  window.addEventListener('online', flush);

  /* ---------- session memory ---------- */
  function save() { LS.set('fit-s', { plan: st.plan, i: st.i, place: st.place, mins: st.mins, stat: st.stat, res: st.res, draft: st.draft, excl: st.excl, t: Date.now() }); }
  function resume() {
    var s = LS.get('fit-s');
    if (s && s.plan && s.stat && Date.now() - s.t < 12 * 36e5 && s.plan.some(function (x, k) { return !s.stat[k]; })) {
      st = { plan: s.plan, i: s.i, place: s.place, mins: s.mins, stat: s.stat, res: s.res || {}, draft: s.draft || {}, excl: s.excl || [] };
      show(); return true;
    }
    return false;
  }

  /* ---------- sound, screen, figure ---------- */
  var AC = null, WL = null, TM = null, RAF = 0;
  function beep(f, d) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.connect(g); g.connect(AC.destination); var t = AC.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.05); } catch (x) {} }
  function keepAwake() { try { if (navigator.wakeLock && !WL) navigator.wakeLock.request('screen').then(function (l) { WL = l; l.addEventListener('release', function () { WL = null; }); }).catch(function () {}); } catch (x) {} }
  document.addEventListener('click', keepAwake);
  function stopT() { if (TM) { clearInterval(TM); TM = null; } }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function playFigure(el, id, name) {
    cancelAnimationFrame(RAF);
    var two = FIG.hasFront(id);
    function ang(l, svg) { return '<div class="ang" data-l="' + l + '">' + svg + '</div>'; }
    function draw(t, n) { return two ? ang('Side', FIG.frame(id, t, n + ', from the side', WHO)) + ang(FIG.frontLabel(id), FIG.front(id, t, n + ', from ' + (FIG.frontLabel(id) === 'Above' ? 'above' : 'the front'), WHO)) : FIG.frame(id, t, n, WHO); }
    if (two) el.classList.add('two');
    if (reduce) { el.classList.add('stills'); el.innerHTML = draw(0, name + ', start') + draw(1, name + ', end'); return; }
    var last = 0;
    (function tick(now) {
      if (!el.isConnected) return;
      if (now - last > 30) { last = now; var c = (now / 1000) % 4.4, t = c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3); el.innerHTML = draw(t, name); }
      RAF = requestAnimationFrame(tick);
    })(0);
  }

  /* ---------- screens ---------- */
  function shell(html) { cancelAnimationFrame(RAF); app.innerHTML = html + '<p class="sync" id="sync" role="status"></p>'; syncNote(); window.scrollTo(0, 0); }
  function home() {
    stopT(); st = {};
    var n = sessionsNow(), tg = target(), pips = '', places = [];
    for (var k = 0; k < Math.max(tg, n); k++) pips += '<i class="' + (k < n ? 'on' : '') + '"></i>';
    D.places.forEach(function (p) { if (places.indexOf(p.p) < 0) places.push(p.p); });
    shell('<header class="top"><span class="brand">pleko <em>Fit</em></span></header>' +
      '<section class="week" aria-label="This week"><div class="pips">' + pips + '</div><div class="mute">' + (n >= tg ? 'Week done: ' + n + ' of ' + tg + ' sessions' : n + ' of ' + tg + ' sessions this week') + '</div></section>' +
      '<h1>Where are you <em>training</em>?</h1><div class="grid">' +
      places.map(function (p) { return '<button class="tile" data-p="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') +
      '<button class="tile soft" data-p="Stretches: whole body">Stretches<small>whole body</small></button><button class="tile soft" data-p="Stretches: pelvic floor">Stretches<small>pelvic floor</small></button></div>');
    on('[data-p]', function (b) { time(b.dataset.p); });
  }
  function time(p) {
    shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>How long do you <em>have</em>?</h1><div class="mute">' + esc(p) + '</div><div class="grid">' +
      [5, 10, 15, 30].map(function (m) { return '<button class="tile" data-m="' + m + '">' + m + '<small>minutes</small></button>'; }).join('') + '</div>');
    on('#back', home);
    on('[data-m]', function (b) {
      var plan = buildSession(p, +b.dataset.m);
      if (!plan.length) { shell('<h1>Nothing fits yet</h1><p class="mute">Add equipment for ' + esc(p) + ' in the Places tab of the Sheet.</p><button class="btn" id="back">Back</button>'); on('#back', home); return; }
      st = { plan: plan, i: 0, place: p, mins: +b.dataset.m, stat: [], res: {}, draft: {}, excl: [] }; show();
    });
  }
  function go(j) { if (j < 0 || j >= st.plan.length || j === st.i) return; var dir = j > st.i ? 'l' : 'r'; st.i = j; show(dir); }
  function advance() { var n = st.plan.length; for (var k = 1; k <= n; k++) { var j = (st.i + k) % n; if (!st.stat[j]) { var dir = j > st.i ? 'l' : 'r'; st.i = j; show(dir); return; } } finish(); }
  function badge(r) { return r.cmp === 'up' ? '<span class="up">▲ +' + r.pct + '%' + (r.best ? ' · best yet' : '') + '</span>' : r.cmp === 'down' ? '<span class="down">▼ ' + r.pct + '%</span>' : r.cmp === 'same' ? 'same as last time' : r.cmp === 'stretch' ? 'done' : 'first time'; }
  function logIt(c, w, s, r, text) {
    var idx = st.i, cmp = compare(c, w, s, r);
    Q.push({ id: c.id, name: c.name, w: w, s: s, r: r, place: st.place, mins: st.mins, date: today(), tries: 0 }); saveQ(); flush();
    st.stat[idx] = 'done'; st.res[idx] = { cmp: cmp.cmp, pct: cmp.pct, best: cmp.best, text: text }; delete st.draft[idx];
    try { navigator.vibrate && navigator.vibrate(30); } catch (x) {}
    advance();
  }
  function show(dir) {
    stopT(); save();
    var c = st.plan[st.i], S = c.grade === 'S', n = st.plan.length, dots = '', Dn = st.stat[st.i] === 'done', r = st.res[st.i];
    for (var k = 0; k < n; k++) dots += '<button class="' + (st.stat[k] === 'done' ? 'd' : st.stat[k] === 'skip' ? 's' : '') + (k === st.i ? ' c' : '') + '" data-k="' + k + '" aria-label="Exercise ' + (k + 1) + '"></button>';
    var info = S ? '<div class="aim"><span>Hold for</span><b>' + c.hold + ' seconds</b><small>Last done: ' + (c.last ? esc(c.last.date) : 'never') + '</small></div>'
      : c.aimText ? '<div class="aim"><span>' + (c.avg ? 'Aim for' : 'Suggested start') + '</span><b>' + esc(c.aimText) + '</b><small>' + (c.avg ? 'Average of your last ' + (c.avgN > 1 ? c.avgN : 'time') + ': ' + esc(c.avg) : c.est ? 'An estimate. Start lighter if unsure.' : 'A typical beginner level.') + '</small></div>'
        : '<div class="aim"><span>No history yet</span><b>Start light</b><small>Pick a weight you can do 10 times with good form.</small></div>';
    var act;
    if (Dn) act = '<div class="logged">✓ Logged' + (r && r.text ? ': ' + esc(r.text) : '') + (r && !S ? '<br><small>' + badge(r) + '</small>' : '') + '</div><div class="row"><button class="btn ghost" id="redo">Change it</button><button class="btn" id="next">Next</button></div>';
    else if (S) act = '<div class="timer" id="tm">' + c.hold + '</div><button class="btn big" id="gobtn">Go</button><div class="row"><button class="btn ghost" id="swap">Swap</button><button class="btn ghost" id="next">Done ✓</button></div>';
    else act = (c.aim ? '<button class="btn big" id="one">Done: ' + esc(c.aimText) + '</button>' : '') +
      '<form id="f" class="inw"><input id="say" placeholder="' + (c.aim ? 'Did something else? e.g. 12 kilos, 3 sets of 10' : 'e.g. 12 kilos, 3 sets of 10') + '" autocomplete="off" enterkeyhint="done" aria-label="What you did"><button class="btn small" type="submit">Save</button></form>' +
      '<p class="err" id="err" role="alert"></p><div class="row"><button class="btn ghost" id="swap">Swap</button><button class="btn ghost" id="next">Skip for now</button></div>';
    shell('<article class="card' + (dir ? ' in' + dir : '') + '"><div class="prog"><button class="link" id="home">‹ Start</button><div class="dots">' + dots + '</div><span>' + (st.i + 1) + ' of ' + n + '</span></div>' +
      '<span class="grade">' + esc(c.grade) + '</span><h2>' + esc(c.name) + '</h2><div class="mute">' + esc(c.group) + '</div>' +
      (FIG.has(c.id) ? '<div class="fig" id="fig"></div>' : c.img ? '<img class="art" id="art" src="' + esc(c.img) + '" alt="">' : '') + info +
      '<ul>' + c.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul><div class="bottom">' + act + '</div></article>');
    var fig = document.getElementById('fig'); if (fig) playFigure(fig, c.id, c.name);
    var art = document.getElementById('art'); if (art) art.addEventListener('error', function () { art.remove(); });
    on('#home', function () { if (st.stat.some(Boolean) || true) { LS.del('fit-s'); home(); } });
    on('.dots button', function (b) { go(+b.dataset.k); });
    on('#swap', function () {
      var alt = swapFor(st.place, c.id, st.plan.map(function (x) { return x.id; }), st.excl);
      if (alt) { st.excl.push(c.id); st.plan[st.i] = alt; delete st.draft[st.i]; show('l'); }
      else { st.stat[st.i] = 'skip'; advance(); }
    });
    on('#redo', function () { st.stat[st.i] = ''; show(); });
    if (Dn) { on('#next', advance); return; }
    if (S) {
      var gb = document.getElementById('gobtn'), tm = document.getElementById('tm'), H = c.hold, end = 0;
      gb.addEventListener('click', function () {
        if (TM) { stopT(); tm.textContent = H; tm.classList.remove('run'); gb.textContent = 'Go'; return; }
        end = Date.now() + H * 1000; tm.classList.add('run'); gb.textContent = 'Stop'; beep(880, 0.25); var lastT = -1;
        TM = setInterval(function () {
          var left = Math.ceil((end - Date.now()) / 1000);
          if (left <= 0) { stopT(); tm.textContent = 0; beep(660, 0.8); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (x) {} logIt(c, 0, 1, 1, 'held ' + H + ' s'); }
          else { tm.textContent = left; if (left <= 3 && left !== lastT) { lastT = left; beep(520, 0.12); } }
        }, 250);
      });
      on('#next', function () { stopT(); logIt(c, 0, 1, 1, 'stretch done'); });
      return;
    }
    on('#one', function () { logIt(c, c.aim.w, c.aim.s, c.aim.r, fmtT(c.aim.w, c.aim.s, c.aim.r)); });
    var say = document.getElementById('say'); say.value = st.draft[st.i] || '';
    say.addEventListener('input', function () { st.draft[st.i] = say.value; save(); });
    document.getElementById('f').addEventListener('submit', function (ev) {
      ev.preventDefault(); var v = parseNums(say.value), err = document.getElementById('err');
      if (!v) { err.textContent = 'I need sets and reps, for example "12 kilos 3 sets of 10", or "3 x 10" with no weight.'; return; }
      if (v.w > 1000 || v.s < 1 || v.s > 50 || v.r < 1 || v.r > 500) { err.textContent = 'Those numbers look off. Kilos first, then sets, then reps.'; return; }
      logIt(c, v.w, v.s, v.r, fmtT(v.w, v.s, v.r));
    });
    on('#next', function () { st.stat[st.i] = 'skip'; advance(); });
  }
  function finish() {
    var nd = st.stat.filter(function (x) { return x === 'done'; }).length, rows = '', n = sessionsNow(), tg = target();
    st.plan.forEach(function (c, k) { var r = st.res[k]; rows += '<div><span>' + esc(c.name) + '</span><span>' + (r && st.stat[k] === 'done' ? badge(r) : '<span class="mute">skipped</span>') + '</span></div>'; });
    LS.del('fit-s');
    shell('<article class="card"><h1>' + (nd ? 'Session <em>done</em>' : 'Nothing logged') + '</h1><p class="mute">' + nd + ' exercise' + (nd === 1 ? '' : 's') + ' logged · this week ' + n + ' of ' + tg + '</p><div class="sum">' + rows + '</div><div class="bottom"><button class="btn big" id="back">Back to start</button></div></article>');
    on('#back', home);
  }

  /* ---------- swipe ---------- */
  var tx = 0, ty = 0;
  app.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  app.addEventListener('touchend', function (e) { if (!st.plan || !app.querySelector('.prog')) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(st.i + (dx < 0 ? 1 : -1)); }, { passive: true });

  /* ---------- self-refresh: a newer version loads itself, no reinstalling ---------- */
  function checkVersion() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var tried = 0; try { tried = Number(sessionStorage.getItem('fit-upd')) || 0; } catch (e) {}
      if (j && j.v > BUILD && j.v !== tried && !TM) {
        try { sessionStorage.setItem('fit-upd', j.v); } catch (e) {}
        var u = new URL(location.href); u.searchParams.set('v', j.v); location.replace(u.toString());
      }
    }).catch(function () {});
  }
  var lastSeen = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    keepAwake(); checkVersion(); flush();
    if (Date.now() - lastSeen > 30 * 60000 && D && !st.plan) loadData().then(function (ok) { if (ok === true && !st.plan) home(); });
    lastSeen = Date.now();
  });

  /* ---------- start ---------- */
  function msg(t, sub, retry) { shell('<header class="top"><span class="brand">pleko <em>Fit</em></span></header><h1>' + t + '</h1><p class="mute">' + sub + '</p>' + (retry ? '<button class="btn" id="again">Try again</button>' : '')); if (retry) on('#again', boot); }
  function boot() {
    if (!KEY) { msg('Open your own link', 'This app needs the link that includes your key. Open it once, then add it to your Home Screen.'); return; }
    checkVersion();
    if (D) { if (!resume()) home(); flush(); loadData().then(function (ok) { if (ok === true && !st.plan) home(); }); return; }
    msg('Getting things <em>ready</em>', 'First open takes a few seconds. After that it is instant.');
    loadData().then(function (ok) { if (ok === true) home(); else msg('That did not work', esc(ok) + '. Check that the link includes your key.', true); })
      .catch(function () { msg('No connection', 'I could not reach the server.', true); });
  }
  boot();
})();
