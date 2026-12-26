/* pleko Fit with sign-in. n8n checks who is asking; the phone does the thinking.
   All data is fetched once, sessions, swaps and targets are worked out here, entries are saved in the background. */
(function () {
  'use strict';
  var BUILD = 11;
  var SRV = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/';
  // Google sign-in. The client ID is public by design (the secret lives in n8n only). Empty = no Google button.
  var GOOGLE = '', GBACK = 'https://360.pleko.es/fit/beta/';
  var NEEDS = 'Needs (; = all, | = any of)', MIN_EX = 2, MIN_PER_EX = 4;
  var app = document.getElementById('app');
  var LS = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('fit2-' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('fit2-' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('fit2-' + k); } catch (e) {} },
    wipe: function () { ['pass', 'data', 'q', 's', 'rest', 'body', 'look', 'warm', 'who', 'draft', 'inv'].forEach(LS.del); }
  };
  var INVITE = (/^[a-f0-9]{16}$/.exec(String(new URLSearchParams(location.search).get('i') || '').trim().toLowerCase()) || [''])[0];
  // Android's saved app opens without the invite in its link but shares this memory, so the invite waits here until it is used.
  if (INVITE) LS.set('inv', INVITE); else INVITE = LS.get('inv') || '';
  var PASS = LS.get('pass'), D = mine(LS.get('data')), Q = LS.get('q') || [], st = {}, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Rows marked "Friends only" in the Sheet (the jumps) stay out of the owner's own sessions.
  function mine(d) { if (d && d.me && d.me.owner && d.exercises) d.exercises = d.exercises.filter(function (e) { return !/^yes$/i.test(String(e['Friends only'] || '').trim()); }); return d; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }); }
  function on(sel, fn) { app.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { fn(b); }); }); }
  function rid() { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function prof() { return (D && D.me && D.me.profile) || {}; }

  /* ---------- talking to the server ---------- */
  // Every answer comes back as { s: status, b: body }. The pass goes in a header, never in the link.
  function post(path, body, pass) {
    var h = { 'Content-Type': 'application/json' }; if (pass) h.Authorization = 'Bearer ' + pass;
    return fetch(SRV + path, { method: 'POST', headers: h, body: JSON.stringify(body), referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { s: r.status, b: b }; }); });
  }
  function call(body) {
    var used = PASS;
    return post('fit-api', body, used).then(function (r) { if (r.s === 401 && used && used === PASS) signedOut(); return r; });
  }
  // The server no longer accepts this pass. Unsent workouts stay on the phone until the same person signs in again.
  function signedOut() { if (window.PlekoFeedback) PlekoFeedback.close(); PASS = null; LS.del('pass'); if (st.plan) save(); st = {}; signIn('You were signed out. Sign in again to carry on.'); }

  /* ---------- Google sign-in ---------- */
  // The phone keeps a secret and Google only sees its scrambled copy, so the slip Google sends back is useless to anybody else.
  function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function toGoogle() {
    var g = { v: rid() + rid() + rid(), s: rid(), t: Date.now() };
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(g.v)).then(function (h) {
      LS.set('g', g);
      location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GOOGLE, redirect_uri: GBACK, response_type: 'code', scope: 'openid email', state: g.s, code_challenge: b64u(h), code_challenge_method: 'S256', prompt: 'select_account' }));
    });
  }
  // Back from Google? Take the slip and clean the address bar straight away.
  var SLIP = (function () {
    var q = new URLSearchParams(location.search), s = q.get('state');
    if (!s || !(q.get('code') || q.get('error'))) return null;
    history.replaceState(null, '', location.pathname);
    return { s: s, code: q.get('code') || '' };
  })();
  function fromGoogle() {
    var g = LS.get('g'), slip = SLIP; SLIP = null; LS.del('g');
    if (!slip.code) { inTab = true; signIn('Google sign-in was stopped. Try again, or use an email code.'); return; }
    if (!g || g.s !== slip.s || Date.now() - g.t > 600000) {
      shell('<header class="top">' + BRAND + '</header><h1>Almost <em>there</em></h1><p class="lead">This window can\'t finish the sign-in. Go back to pleko Fit on your Home Screen and use an email code there.</p><div class="stack"><button class="btn ghost" id="here">Sign in here instead</button></div>');
      on('#here', function () { inTab = true; signIn(); }); return;
    }
    shell('<header class="top">' + BRAND + '</header><h1>Signing you <em>in</em></h1><p class="lead">One moment.</p>');
    function back(t, em) { inTab = true; signIn(t, em); }
    post('fit-google', { code: slip.code, verifier: g.v, invite: INVITE }).then(function (r) {
      if (r.s === 200 && r.b.pass && r.b.email) { signedIn(r.b.email, r.b.pass); return; }
      back(r.s === 403 ? 'That Google account has no pleko Fit yet, and there is no fresh invite. Use the email you joined with, or ask Alex for an invite.'
        : r.s === 409 ? 'One more step for this address: get a code by email.' : 'Google sign-in did not work this time. Try again, or use an email code.', r.s === 409 && r.b.email);
    }).catch(function () { back('No connection. Try again in a moment.'); });
  }

  /* ---------- data ---------- */
  var saved = 0;
  // One log is [day, exercise, kg, sets, reps, entry, how it felt]. An entry sent again (a change, or how it felt) replaces its older copy.
  function logs() {
    var newest = {}; Q.forEach(function (q, i) { newest[q.entry] = i; });
    return D.logs.filter(function (l) { return !l[5] || newest[l[5]] === undefined; })
      .concat(Q.filter(function (q, i) { return newest[q.entry] === i; }).map(function (q) { return [q.date, q.id, q.w, q.s, q.r, q.entry, q.feel || '']; }));
  }
  function loadData() {
    var before = saved;
    return call({ action: 'data' }).then(function (r) {
      if (r.s === 200 && r.b.ok) { if (D && before !== saved) return true; D = mine(r.b); LS.set('data', D); return true; }
      return false;
    });
  }

  /* ---------- the brain (same rules as the n8n one) ---------- */
  function num(v) { return Number(String(v).replace(',', '.')); }
  function totalOf(w, s, r) { return (w > 0 ? w : 1) * s * r; }
  function logsOf(id) { id = String(id); return logs().filter(function (l) { return String(l[1]) === id; }); }
  function mondayOf(t) { var d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toLocaleDateString('sv-SE'); }
  function sessionsNow() {
    var mon = mondayOf(today()), per = {}, minEx = MIN_EX;
    logs().forEach(function (l) { if (l[0] >= mon) { (per[l[0]] = per[l[0]] || {})[l[1]] = 1; } });
    return Object.keys(per).filter(function (d) { return Object.keys(per[d]).length >= minEx; }).length;
  }
  function target() { return Number(prof().target) || 3; }
  function lastOf(name) {
    var mine = logsOf(name); if (!mine.length) return null;
    var d = mine.map(function (l) { return l[0]; }).sort().pop();
    var l = mine.filter(function (x) { return x[0] === d; }).pop();
    return { date: d, w: l[2] || 0, s: l[3], r: l[4], feel: l[6] || '' };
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
  // The goal moves the rep range: when to add weight, and where to start again after adding it.
  var RANGE = { strong: { top: 8, from: 5 }, muscle: { top: 12, from: 8 }, active: { top: 15, from: 10 } };
  // Three sizes of step. 0: same as last time. 1: average of the last days plus a little. 2: last time plus more.
  // How it felt picks the size, and "easier" or "harder" today moves it by one.
  function stepOf(last) { return Math.max(0, Math.min(2, (last.feel === 'easy' ? 2 : last.feel === 'hard' ? 0 : 1) + AD.level)); }
  function aimOf(av, last, secs, sameKilos) {
    var k = stepOf(last), base = k === 1 ? av : last, w = base.w, s = Math.max(base.s, av.s), r = base.r, g = RANGE[prof().goal] || RANGE.muscle;
    if (secs) r += 5 * k;
    else if (k && w > 0 && r >= g.top && !sameKilos) { r = g.from + (k === 2 ? 2 : 0); w = r05(w + (k === 2 ? Math.max(2, w * 0.1) : 2)); }
    else if (w > 0) r = Math.max(r, Math.min(g.top, r + [0, 1, 3][k]));
    else r += [0, 1, 3][k];
    if (AD.level < 0) s = Math.max(1, s - 1);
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
    var owns = {}; (prof()[place.toLowerCase()] || []).concat(['Wall']).forEach(function (x) { owns[String(x).trim().toLowerCase()] = 1; });
    return function (ex) {
      var n = String(ex[NEEDS] || '').trim(); if (!n) return true;
      return n.split(';').map(function (s) { return s.trim(); }).filter(Boolean).every(function (g) { return g.split('|').some(function (i) { return owns[i.trim().toLowerCase()]; }); });
    };
  }
  // The server says which stretch tiles this person has: Stretching for friends.
  function stretchOf(place) { return (D.stretch || []).find(function (x) { return x.label === place; }); }
  function visible() { var h = {}; (prof().hidden || []).forEach(function (x) { h[String(x)] = 1; }); return D.exercises.filter(function (e) { return !h[String(e.ID)]; }); }
  function regionWords(g) {
    var t = String(g || '').toLowerCase();
    t = t.replace(/back of (the )?thighs?/g, 'hamstrings').replace(/back of (the )?(upper )?arms?/g, 'triceps').replace(/front of (the )?thighs?/g, 'quads').replace(/front of (the )?(upper )?arms?/g, 'biceps')
      .replace(/thighs?/g, 'quads').replace(/buttocks|glutes/g, 'glutes').replace(/lats|middle back|upper back|rear shoulders/g, 'back').replace(/belly|sides of the core/g, 'core');
    return t.split(/[^a-z]+/).filter(function (w) { return w && ['and', 'of', 'the', 'in', 'front', 'sides', 'whole', 'body', 'grip', 'upper', 'lower', 'rear', 'hips'].indexOf(w) < 0; });
  }
  /* ---------- body areas, kinds of equipment, and today's changes ---------- */
  var AREAS = ['Legs', 'Buttocks', 'Back', 'Chest', 'Shoulders', 'Arms', 'Core'];
  function areasIn(text) {
    var t = String(text || '').toLowerCase().replace(/(back|front|sides?|tops?) of (the |your )?(standing |upper )?(?=thigh|arm|shoulder|core|belly)/g, '').replace(/(back|front) leg/g, 'leg'), a = [];
    if (/whole body/.test(t)) return AREAS.slice();
    if (/thigh|leg|calf|calves|groin/.test(t)) a.push('Legs');
    if (/buttock|glute/.test(t)) a.push('Buttocks');
    if (/back|lats|spine|shoulder blades/.test(t)) a.push('Back');
    if (/chest/.test(t)) a.push('Chest');
    if (/shoulder(?! blades)/.test(t)) a.push('Shoulders');
    if (/arm|biceps|triceps|grip/.test(t)) a.push('Arms');
    if (/core|belly/.test(t)) a.push('Core');
    return a;
  }
  // Working on an area looks at the main muscles only. Going easy also reads the "Feel it in" cue, so helpers count too.
  function mainAreas(e) { return /whole body/i.test(e['Muscle group']) ? [] : areasIn(e['Muscle group']); }
  function allAreas(e) {
    var a = areasIn([e['Muscle group']].concat([e['Instruction 1'], e['Instruction 2'], e['Instruction 3']].map(function (x) { return (String(x || '').split(/Feel it in: /)[1] || '').replace(/, (no|not) .*$/, '').replace(/lower back stays.*$/, ''); })).join('; ')), n = String(e.Exercise);
    // What the cue does not mention: hinges and loaded squats lean on the lower back, presses and planks on the shoulders.
    if (/deadlift|swing|pull-through|back squat|goblet|barbell row/i.test(n)) a.push('Back');
    if (/press|push-up|fly|pec deck|plank/i.test(n) && !/leg press/i.test(n)) a.push('Shoulders');
    if (/push-up|chest press/i.test(n)) a.push('Arms');
    return a;
  }
  function hits(list, areas) { return areas.some(function (a) { return list.indexOf(a) >= 0; }); }
  function kindOf(e) {
    var n = String(e[NEEDS] || '');
    return /machine|pulley|pulldown|pec deck/i.test(n) ? 'machine' : /dumbbell|kettlebell|barbell/i.test(n) ? 'free' : 'body';
  }
  function liked(e) { var k = prof().kind; return (k === 'machine' && kindOf(e) === 'machine') || ((k === 'free' || k === 'learn') && kindOf(e) === 'free') ? 1 : 0; }
  // Somebody learning free weights starts with the simple ones. Barbells, swings and get-ups wait until they switch to "Free weights".
  function suits(e) { return prof().kind !== 'learn' || kindOf(e) !== 'free' || e.Grade === 'A' || (e.Grade === 'B' && /dumbbell/i.test(e[NEEDS])); }
  // Today's changes live on this phone for one session. They are never sent, and nobody is asked why.
  function asUsual() { return { level: 0, easy: [], quiet: false }; }
  var AD = asUsual();
  function noisy(e) { return /^y/i.test(String(e.Noisy || '')); }
  function fitsToday(e) { return suits(e) && !(AD.quiet && noisy(e)) && !hits(AD.easy, allAreas(e)); }
  function card(e) {
    var S_ = e.Grade === 'S', sug = String(e['Starting suggestion'] || ''), secs = /seconds/.test(sug), last = lastOf(e.ID), av = S_ ? null : recentAvg(e.ID);
    var learn = prof().kind === 'learn' && kindOf(e) === 'free' && (!av || av.n < 3);
    var aim = av ? aimOf(av, last, secs, learn) : null, st0 = !av && !S_ && !learn ? parseNums(sug) : null;
    if (st0 && AD.level < 0) { st0.s = Math.max(1, st0.s - 1); sug = fmtT(st0.w, st0.s, st0.r) + (secs ? ' s' : ''); }
    var k = av ? stepOf(last) : 1;
    return {
      learn: learn, why: AD.level < 0 ? 'Easier today: one set fewer.' : !av ? '' : k === 2 ? (last.feel === 'easy' ? 'Last time felt easy, so a bigger step.' : 'Harder today: a bigger step.') : k === 0 ? 'Last time felt hard, so the same again.' : '',
      id: String(e.ID), name: e.Exercise, group: e['Muscle group'], grade: e.Grade, 
      lines: [e['Instruction 1'], e['Instruction 2'], e['Instruction 3']].filter(Boolean),
      last: last, secs: secs,
      avg: av ? fmtT(av.w, av.s, av.r) + (secs ? ' s' : '') : null, avgN: av ? av.n : 0,
      aim: aim || st0, aimText: aim ? fmtT(aim.w, aim.s, aim.r) + (secs ? ' s' : '') : (st0 ? sug : ''),
      hold: S_ ? (Number(e['Hold (seconds)']) || 45) : null,
      est: !av && !S_ && /^My estimate/.test(String(e['Suggestion basis'] || ''))
    };
  }
  // Least recently done first, then spread over different body regions, then keep to kit already in use.
  // Areas they want to work on may come up twice, or fill a third of a long session, and the kind of equipment they like wins a tie.
  function pick(pool, count) {
    var focus = prof().focus || [], areas = {};
    var sorted = pool.map(function (e) { return { e: e, d: lastDate(e.ID), r: Math.random() }; }).sort(function (x, y) { return x.d.localeCompare(y.d) || x.r - y.r; }).map(function (x) { return x.e; });
    var chosen = [], used = {}, regions = {};
    var take = function (e) { chosen.push(e); needsOf(e).forEach(function (x) { used[x] = 1; }); regionWords(e['Muscle group']).forEach(function (w) { regions[w] = (regions[w] || 0) + 1; }); mainAreas(e).forEach(function (a) { areas[a] = (areas[a] || 0) + 1; }); };
    var extra = function (e) { return mainAreas(e).some(function (a) { return focus.indexOf(a) >= 0 && (areas[a] || 0) < Math.max(count > 3 ? 2 : 1, Math.ceil(count / 3)); }) ? 1 : 0; };
    var overlap = function (e) { return -extra(e) + regionWords(e['Muscle group']).reduce(function (p, w) { return p + (regions[w] || 0); }, 0); };
    var kit = function (e) { var n = needsOf(e); return n.length ? n.filter(function (x) { return used[x]; }).length / n.length : 0.5; };
    var score = function (e) { return extra(e) + liked(e) + kit(e) / 2; };
    while (chosen.length < count && chosen.length < sorted.length) {
      var left = sorted.filter(function (e) { return chosen.indexOf(e) < 0; });
      var minO = Math.min.apply(null, left.map(overlap)), cands = left.filter(function (e) { return overlap(e) === minO; }), best = cands[0];
      if (chosen.length || focus.length) cands.forEach(function (e) { if (score(e) > score(best)) best = e; });
      else best = cands.filter(liked)[0] || best;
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
  function stretches(set) { return visible().filter(function (e) { return e.Grade === 'S' && String(e['Stretch set'] || '').indexOf(set.set) >= 0 && needsOf(e).length === 0; }); }
  function buildSession(place, minutes) {
    var set = stretchOf(place), plan;
    if (set) {
      var pool = stretches(set);
      plan = pick(pool, Math.min(pool.length, Math.max(2, Math.round(minutes / 2.5))));
    } else {
      var n = Math.max(1, Math.round(minutes / MIN_PER_EX));
      // "Move better" ends each session of ten minutes or more with a stretch, two in a long one.
      var end = prof().goal === 'move' && n > 2 && D.stretch && D.stretch[0] ? pick(stretches(D.stretch[0]).filter(fitsToday), n > 6 ? 2 : 1) : [];
      plan = groupByKit(pick(visible().filter(function (e) { return e.Grade !== 'S' && fitsToday(e); }).filter(eligibleAt(place)), n - end.length)).concat(end);
    }
    return plan.map(card);
  }
  function swapFor(place, id, planIds, exclude) {
    var ex = D.exercises.find(function (e) { return String(e.ID) === String(id); }); if (!ex) return null;
    var ban = {}; exclude.concat([id]).concat(planIds).forEach(function (x) { ban[String(x)] = 1; });
    var usedEq = {}, curEq = {}; needsOf(ex).forEach(function (x) { curEq[x] = 1; });
    D.exercises.forEach(function (e) { if (planIds.indexOf(String(e.ID)) >= 0) needsOf(e).forEach(function (x) { usedEq[x] = 1; }); });
    var isS = ex.Grade === 'S', set = stretchOf(place) || (isS && D.stretch && D.stretch[0]), elig = eligibleAt(place);
    var pool = visible().filter(function (e) { return !ban[String(e.ID)] && (isS ? e.Grade === 'S' : e.Grade !== 'S') && fitsToday(e); });
    pool = set ? pool.filter(function (e) { return String(e['Stretch set'] || '').indexOf(set.set) >= 0 && needsOf(e).length === 0; }) : pool.filter(elig);
    var rw = regionWords(ex['Muscle group']);
    var scored = pool.map(function (e) {
      var nd = needsOf(e), ov = regionWords(e['Muscle group']).filter(function (w) { return rw.indexOf(w) >= 0; }).length;
      return { e: e, ov: ov, same: nd.length && nd.every(function (x) { return curEq[x]; }) ? 1 : 0, fit: nd.length ? nd.filter(function (x) { return usedEq[x]; }).length / nd.length : 0.5, d: lastDate(e.ID), r: Math.random() };
    }).filter(function (x) { return isS || x.ov > 0; });
    scored.sort(function (x, y) { return x.same - y.same || y.ov - x.ov || liked(y.e) - liked(x.e) || y.fit - x.fit || x.d.localeCompare(y.d) || x.r - y.r; });
    return scored.length ? card(scored[0].e) : null;
  }
  function compare(c, w, s, r) {
    if (c.grade === 'S') return { cmp: 'stretch' };
    var prev = logsOf(c.id); if (!prev.length) return { cmp: 'first' };
    var own = st.res && st.res[st.i] && st.res[st.i].entry;
    var l = lastOf(c.id), lt = totalOf(l.w, l.s, l.r), nt = totalOf(w, s, r);
    // A best is the same thing here and on the Progress screen: more kilos, or more reps with the same kilos.
    return { cmp: nt > lt ? 'up' : nt < lt ? 'down' : 'same', pct: Math.round((nt - lt) / lt * 100), best: prev.filter(function (x) { return !own || x[5] !== own; }).every(function (x) { return PlekoProgress.beats(Number(w) || 0, r, { w: Number(x[2]) || 0, r: Number(x[4]) || 0 }); }) };
  }

  /* ---------- saving in the background ---------- */
  var flushing = false, flushTimer = null;
  function saveQ() { LS.set('q', Q); syncNote(); }
  function flush() {
    if (flushing || !Q.length || !PASS || !D) return; flushing = true; syncNote();
    var q = Q[0];
    call({ action: 'log', entry: q.entry, id: q.id, w: q.w, s: q.s, r: q.r, place: q.place, mins: q.mins, date: q.date, feel: q.feel || '', retry: q.tries > 0 }).then(function (r) {
      flushing = false;
      if (Q[0] !== q) return;
      if (r.s === 200) {
        Q.shift(); saved++;
        D.logs = D.logs.filter(function (l) { return l[5] !== q.entry; });
        D.logs.push([q.date, q.id, q.w, q.s, q.r, q.entry, q.feel || '']); LS.set('data', D); saveQ(); flush();
      } else if (r.s === 400 || r.s === 429) { Q.shift(); saveQ(); flush(); }
      else if (r.s !== 401) retryLater(q);
    }).catch(function () { flushing = false; if (Q[0] === q) retryLater(q); });
  }
  function retryLater(q) { q.tries = (q.tries || 0) + 1; saveQ(); clearTimeout(flushTimer); flushTimer = setTimeout(flush, 20000); }
  function syncNote() {
    var el = document.getElementById('sync'); if (!el) return;
    el.textContent = !Q.length || !PASS ? '' : flushing ? 'Saving ' + Q.length + '…' : Q.length + ' waiting for signal, they are safe on this phone';
  }
  window.addEventListener('online', flush);

  /* ---------- session memory ---------- */
  function save() { LS.set('s', { plan: st.plan, i: st.i, place: st.place, mins: st.mins, stat: st.stat, res: st.res, draft: st.draft, excl: st.excl, ask: st.ask, rest: st.rest, adapt: AD, t: Date.now() }); }
  function resume() {
    var s = LS.get('s');
    if (s && s.plan && s.stat && Date.now() - s.t < 12 * 36e5 && s.plan.some(function (x, k) { return !s.stat[k]; })) {
      st = { plan: s.plan, i: s.i, place: s.place, mins: s.mins, stat: s.stat, res: s.res || {}, draft: s.draft || {}, excl: s.excl || [], ask: s.ask, rest: s.rest };
      AD = s.adapt || asUsual(); show(); return true;
    }
    return false;
  }

  /* ---------- sound, screen, figure ---------- */
  var AC = null, WL = null, TM = null, RAF = 0;
  function beep(f, d) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.connect(g); g.connect(AC.destination); var t = AC.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d + 0.05); } catch (x) {} }
  function keepAwake() { try { if (navigator.wakeLock && !WL) navigator.wakeLock.request('screen').then(function (l) { WL = l; l.addEventListener('release', function () { WL = null; }); }).catch(function () {}); } catch (x) {} }
  document.addEventListener('click', function () { if (st.plan) keepAwake(); });
  function stopT() { if (TM) { clearInterval(TM); TM = null; } }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function figBuild() { var l = LS.get('look'); return l && l.sex === 'woman' ? 'athleticw' : l && l.sex === 'man' ? 'athletic' : undefined; }
  function playFigure(el, id, name) {
    cancelAnimationFrame(RAF);
    var two = FIG.hasFront(id);
    function ang(l, svg) { return '<div class="ang" data-l="' + l + '">' + svg + '</div>'; }
    var who = figBuild();
    function draw(t, n) { return two ? ang('Side', FIG.frame(id, t, n + ', from the side', who)) + ang(FIG.frontLabel(id), FIG.front(id, t, n + ', from ' + (FIG.frontLabel(id) === 'Above' ? 'above' : 'the front'), who)) : FIG.frame(id, t, n, who); }
    if (two) el.classList.add('two');
    if (reduce) { el.classList.add('stills'); el.innerHTML = draw(0, name + ', start') + draw(1, name + ', end'); return; }
    var last = 0;
    (function tick(now) {
      if (!el.isConnected) return;
      if (now - last > 30) { last = now; var c = (now / 1000) % 4.4, t = c < 0.9 ? 0 : c < 2.2 ? ease((c - 0.9) / 1.3) : c < 3.1 ? 1 : 1 - ease((c - 3.1) / 1.3); el.innerHTML = draw(t, name); }
      RAF = requestAnimationFrame(tick);
    })(0);
  }

  /* ---------- browser tab or saved app? ---------- */
  // An iPhone gives the saved app its own memory, so a sign-in done in Safari does not count there. Save first, then sign in once.
  // iPads call themselves a Mac, but no Mac has a touch screen. No manifest on iPhone or iPad: it would drop the invite from the saved link.
  var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), DROID = /Android/.test(UA);
  var SAVED = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var installer = null, inTab = false;
  if (!IOS) { var mf = document.createElement('link'); mf.rel = 'manifest'; mf.href = 'app.webmanifest?v=1'; document.head.appendChild(mf); }
  window.addEventListener('beforeinstallprompt', function (e) { if (!DROID) return; e.preventDefault(); installer = e; var b = document.getElementById('inst'); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', function () { installer = null; if (document.getElementById('inst')) shell('<header class="top">' + BRAND + '</header><h1>Saved, now <em>open it</em></h1><p class="lead">Go to your Home Screen, tap pleko Fit and sign in there. You can close this tab.</p>'); });

  /* ---------- screens: signing in ---------- */
  var BRAND = '<span class="brand">pleko <em>Fit</em></span>';
  // The link goes through pleko.es/v/, so visits from the app can be counted there. Nothing about the person travels with it.
  function made(link) { return '<p class="made">' + (link ? '<a href="https://pleko.es/v/en/fit/" target="_blank" rel="noopener">Made by pleko</a>' : 'Made by pleko') + ' · Free for friends forever</p>'; }
  function shell(html) { cancelAnimationFrame(RAF); app.innerHTML = html + '<p class="sync" id="sync" role="status"></p>'; syncNote(); window.scrollTo(0, 0); }
  function form(id, fn) { document.getElementById(id).addEventListener('submit', function (ev) { ev.preventDefault(); fn(); }); }
  function say(t) { var e = document.getElementById('err'); if (e) e.textContent = t; }
  function busy(id, yes, text) { var b = document.getElementById(id); if (b) { b.disabled = yes; b.textContent = text; } }
  var STORED = '<p><b>What is kept:</b> your email, first name, equipment, the exercises you hide, your goal, the areas you want to work on, machines or free weights, the workouts you log, how each exercise felt (easy, about right or hard), and any idea or problem report you send.</p>' +
    '<p><b>What stays on your phone:</b> what you change under Adapt today, for that session only. Your age, height, weight and how much you train, if you fill them in for the healthy range. None of this is ever sent, and signing out clears it.</p>' +
    '<p><b>Why:</b> to sign you in, to choose your next session and to set your next aim.</p>' +
    '<p><b>Where:</b> on pleko\'s server in France. Sign-in emails are sent through Brevo, also in France.</p>' +
    (GOOGLE ? '<p><b>If you use Google:</b> Google tells the app your email address. pleko never sees your Google password and keeps nothing else from Google.</p>' : '') +
    '<p><b>Who can see it:</b> you, and Alex, who runs the app. It is never sold or used for marketing.</p>' +
    '<p><b>Counting:</b> Alex also sees totals, such as how many people trained this week and how many exercises were logged.</p>' +
    '<p><b>Ideas and problem reports:</b> they go to Alex with your first name. If you record a voice note, an AI service (OpenAI, a US company) turns it into text and the recording is not kept.</p>' +
    '<p><b>Leaving:</b> Settings, then Delete my data. It goes straight away. Copies in server backups can last a little longer. Ideas and problem reports you already sent stay with Alex under your first name: ask, and they go too.</p>' +
    '<p>Questions: <a href="mailto:hello@pleko.es">hello@pleko.es</a>. Full policy: <a href="https://pleko.es/en/privacy/" target="_blank" rel="noopener">pleko.es/en/privacy</a>.</p>';
  var GLOGO = '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" height="20" viewBox="0 0 24 24" width="20"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/><path d="M1 1h22v22H1z" fill="none"/></svg>';
  function hello(notice) {
    return INVITE && !notice ? '<h1>Thank you for <em>coming along</em></h1><p class="lead">pleko Fit is free for friends forever. Tell it where you are and how long you have, and it picks your exercises.</p>'
      : '<h1>Welcome <em>back</em></h1><p class="lead">' + esc(notice || 'Free for friends forever, by invite.') + '</p>';
  }
  function saveFirst(notice) {
    var steps = IOS ? ['Tap <b>Share</b>, the square with an arrow. If you can\'t see it, tap the three dots first.', 'Scroll down and tap <b>Add to Home Screen</b>.', 'If you see <b>Open as Web App</b>, leave it on. Tap <b>Add</b>.', 'Open <b>pleko Fit</b> from your Home Screen and sign in there.']
      : ['Open your browser\'s menu, usually <b>three dots</b> in a corner.', 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Open <b>pleko Fit</b> from your Home Screen and sign in there.'];
    shell('<header class="top">' + BRAND + '</header>' + hello(notice) +
      '<h2>First, save it to your Home Screen</h2><p>Then you only need to sign in once on this phone.</p>' +
      '<button class="btn big" id="inst"' + (installer ? '' : ' hidden') + '>Save pleko Fit</button>' +
      '<ol class="how">' + steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
      '<div class="stack"><button class="btn ghost" id="cp">No such option? Copy the link</button></div><p class="mute" id="cpnote" role="status"></p>' +
      '<p><button class="link" id="tab">Sign in here in the browser instead</button></p>');
    on('#inst', function () { if (!installer) return; var e = installer; installer = null; document.getElementById('inst').hidden = true; e.prompt(); });
    on('#cp', function () {
      var link = location.origin + location.pathname + (INVITE ? '?i=' + INVITE : ''), where = IOS ? 'Safari' : 'Chrome', n = document.getElementById('cpnote');
      navigator.clipboard.writeText(link).then(function () { n.textContent = 'Copied. Open ' + where + ', paste it in the address bar and follow the steps there.'; }).catch(function () { n.textContent = 'I could not copy it. Go back to the message with your link and open it in ' + where + '.'; });
    });
    on('#tab', function () { inTab = true; signIn(notice); });
  }
  /* ---------- ideas and problem reports (the shared pleko feedback screen, /kit/feedback/) ---------- */
  function feedback(where) {
    if (!window.PlekoFeedback || !PASS) return;
    var used = PASS;
    PlekoFeedback.open({
      context: { where: where, version: BUILD },
      send: function (p) {
        return post('fit-feedback', p, used).then(function (r) {
          if (r.s === 401) { PlekoFeedback.close(); if (used === PASS) signedOut(); }
          return { ok: r.s === 200 && r.b.ok === true, error: r.b && r.b.error };
        });
      }
    });
  }
  function signIn(notice, em) {
    stopT();
    if ((IOS || DROID) && !SAVED && !inTab) { saveFirst(notice); return; }
    shell('<header class="top">' + BRAND + '</header>' +
      hello(notice) +
      (GOOGLE ? '<div class="stack"><button class="btn google" id="goog">' + GLOGO + 'Continue with Google</button></div><p class="or">or</p>' : '') +
      '<form id="f" novalidate><label for="email">Your email</label><input class="field" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254">' +
      '<p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big" id="send" type="submit">Email me a code</button></div></form>' +
      '<details><summary>What pleko Fit keeps about you</summary>' + STORED + '</details>');
    on('#goog', function (b) { b.disabled = true; toGoogle().catch(function () { b.disabled = false; say('Google sign-in does not work in this browser. Use an email code.'); }); });
    var el = document.getElementById('email'); el.value = em || LS.get('who') || '';
    form('f', function () {
      var em = el.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(em)) { say('That does not look like an email address.'); el.focus(); return; }
      busy('send', true, 'Sending…');
      askCode(em).then(function (ok) { if (ok) codeScreen(em); else { busy('send', false, 'Email me a code'); say('I could not reach the server. Try again in a moment.'); } });
    });
  }
  function askCode(em) { return post('fit-code', { email: em, invite: INVITE }).then(function (r) { return r.s === 200; }).catch(function () { return false; }); }
  function codeScreen(em) {
    shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>Check your <em>email</em></h1>' +
      '<p class="lead">If ' + esc(em) + ' has an account or a fresh invite, a 6-digit code is on its way. It works for 5 minutes.</p>' +
      '<form id="f" novalidate><label for="code">Your code</label><input class="field code" id="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7">' +
      '<p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big" id="ok" type="submit">Sign in</button><button class="btn ghost" id="again" type="button">Send a new code</button></div></form>' +
      '<p class="mute">Nothing after a minute? Look in spam.</p>');
    on('#back', function () { signIn(); });
    var el = document.getElementById('code'), going = false; el.focus();
    function go6() {
      var c = el.value.replace(/\D/g, ''); if (going) return;
      if (c.length !== 6) { say('The code has 6 digits.'); return; }
      going = true; busy('ok', true, 'Checking…'); say('');
      post('fit-verify', { email: em, code: c }).then(function (r) {
        going = false; busy('ok', false, 'Sign in');
        if (r.s === 200 && r.b.pass) { signedIn(em, r.b.pass); return; }
        el.value = '';
        say(r.s === 429 ? 'Too many tries. Ask for a new code.' : r.s === 403 ? 'This invite has already been used. Ask Alex for a new one.' : r.s === 401 ? 'That code is wrong or too old. Try again, or ask for a new one.' : 'Something went wrong. Try again in a moment.');
      }).catch(function () { going = false; busy('ok', false, 'Sign in'); say('No connection. Try again in a moment.'); });
    }
    el.addEventListener('input', function () { if (el.value.replace(/\D/g, '').length === 6) go6(); });
    form('f', go6);
    on('#again', function (b) { b.disabled = true; askCode(em).then(function (ok) { say(ok ? 'A new code is on its way. Only the newest one works.' : 'I could not reach the server.'); setTimeout(function () { b.disabled = false; }, 20000); }); });
  }
  function signedIn(em, pass) {
    // Somebody else's data never stays behind on a shared phone.
    if (LS.get('who') !== em) { LS.wipe(); D = null; Q = []; }
    PASS = pass; INVITE = ''; LS.del('inv'); LS.set('pass', pass); LS.set('who', em); start();
  }

  /* ---------- screens: first set-up ---------- */
  function kitList() {
    var seen = {}, out = [];
    D.exercises.forEach(function (e) { (String(e[NEEDS] || '') + ';' + String(e['Optional equipment'] || '')).split(/[;|,]/).forEach(function (x) { x = x.trim(); if (x && x !== 'Wall' && !seen[x]) { seen[x] = 1; out.push(x); } }); });
    var first = ['Dumbbells', 'Kettlebell', 'Bench', 'Pull-up bar', 'Suspension trainer', 'Foam roller', 'Barbell', 'Plates'];
    return first.filter(function (x) { return seen[x]; }).concat(out.filter(function (x) { return first.indexOf(x) < 0; }).sort());
  }
  function chipsHtml(have) { return '<div class="chips">' + kitList().map(function (x) { return '<button type="button" class="chip" data-x="' + esc(x) + '" aria-pressed="' + (have.indexOf(x) >= 0) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; }
  // Anything ticked earlier that is not on this list (such as a wall) is kept.
  function readChips(have) { var list = kitList(), keep = (have || []).filter(function (x) { return list.indexOf(x) < 0; }); return Array.prototype.map.call(app.querySelectorAll('.chip[data-x][aria-pressed=true]'), function (b) { return b.dataset.x; }).concat(keep); }
  function toggles(sel) { on(sel, function (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }); }
  /* Goal, areas to work on, machines or free weights: asked in set-up and in Settings. Each one changes what the app picks. */
  var ASK = {
    goal: ['What would you <em>like</em> most?', 'It changes your reps and how sessions end. You can switch any time.'],
    focus: ['Any area to work on <em>more</em>?', 'Pick up to two and they come up more often. None is fine too.'],
    kind: ['Machines or <em>free weights</em>?', 'Free weights are dumbbells, kettlebells and barbells.']
  };
  var GOALS = [['strong', 'Get stronger', 'Heavier, 5 to 8 reps'], ['muscle', 'Build muscle', '8 to 12 reps'], ['active', 'Stay active', 'Lighter, 10 to 15 reps'], ['move', 'Move better', 'Sessions end with a stretch'], ['none', 'No particular goal', '8 to 12 reps']];
  var KINDS = [['machine', 'Machines', 'They come first at the gym'], ['free', 'Free weights', 'They come first'], ['any', 'I don\'t mind', 'A mix'], ['learn', 'I\'d like to learn free weights', 'Simple ones with dumbbells or a kettlebell, very light, how-to first']];
  function nameOf(list, v, none) { return (list.filter(function (x) { return x[0] === v; })[0] || ['', none])[1]; }
  function optsHtml(list, v) { return '<div class="opts">' + list.map(function (x) { return '<button type="button" class="opt" data-o="' + x[0] + '" aria-pressed="' + (x[0] === v) + '">' + x[1] + '<small>' + x[2] + '</small></button>'; }).join('') + '</div>'; }
  function areaChips(have) { return '<div class="chips">' + AREAS.map(function (a) { return '<button type="button" class="chip" data-area="' + a + '" aria-pressed="' + (have.indexOf(a) >= 0) + '">' + a + '</button>'; }).join('') + '</div>'; }
  function readAreas() { return Array.prototype.map.call(app.querySelectorAll('[data-area][aria-pressed=true]'), function (b) { return b.dataset.area; }); }
  // A third tap does nothing until one of the two is switched off, so the other chips fade.
  function upToTwo(sel, then) {
    function fade() { var full = readAreas().length >= 2; app.querySelectorAll('[data-area]').forEach(function (b) { b.disabled = full && b.getAttribute('aria-pressed') !== 'true'; }); }
    on(sel + '[data-area]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); fade(); if (then) then(); }); fade();
  }
  function numsHtml(n) { var h = ''; for (var k = 1; k <= 7; k++) h += '<button type="button" class="chip" data-n="' + k + '" aria-pressed="' + (k === n) + '">' + k + '</button>'; return '<div class="nums">' + h + '</div>'; }
  function hideHtml(p) {
    var h = {}, can = [], mine = prof(); (p.hidden || []).forEach(function (x) { h[String(x)] = 1; });
    D.me.profile = p; var atHome = p.home ? eligibleAt('Home') : null, atGym = p.gym ? eligibleAt('Gym') : null, bare = eligibleAt('Anywhere'); D.me.profile = mine;
    D.exercises.forEach(function (e) { if (h[String(e.ID)] || (e.Grade === 'S' ? !needsOf(e).length : (atHome && atHome(e)) || (atGym && atGym(e)) || (!p.home && !p.gym && bare(e)))) can.push(e); });
    function rows(list) { return list.map(function (e) { return '<button type="button" class="pick" data-id="' + esc(e.ID) + '" aria-pressed="' + !h[String(e.ID)] + '"><span>' + esc(e.Exercise) + '<small>' + esc(e['Muscle group']) + '</small></span></button>'; }).join(''); }
    return '<p class="group">Exercises</p>' + rows(can.filter(function (e) { return e.Grade !== 'S'; })) + '<p class="group">Stretching</p>' + rows(can.filter(function (e) { return e.Grade === 'S'; }));
  }
  function readHidden() { return Array.prototype.map.call(app.querySelectorAll('.pick[aria-pressed=false]'), function (b) { return Number(b.dataset.id); }); }
  function saveProfile(name, p) {
    return call({ action: 'profile', name: name, profile: p }).then(function (r) {
      if (r.s !== 200) return false;
      D.me.name = name; D.me.setup = true; D.me.profile = p; LS.set('data', D); return true;
    }).catch(function () { return false; });
  }
  function setup() {
    var d = LS.get('draft') || { step: 'name', name: D.me.name || '', p: { home: null, gym: null, hidden: [], target: 3 } }, p = d.p;
    var ORDER = ['name', 'home', 'homekit', 'gym', 'gymkit', 'goal', 'focus', 'kind', 'often', 'hide'];
    function step(s) { d.step = s; LS.set('draft', d); draw(); }
    function back() {
      var i = ORDER.indexOf(d.step) - 1;
      while (i > 0 && ((ORDER[i] === 'homekit' && !p.home) || ((ORDER[i] === 'gymkit' || ORDER[i] === 'kind') && !p.gym))) i--;
      step(ORDER[Math.max(0, i)]);
    }
    function page(h1, lead, body) {
      var i = ORDER.indexOf(d.step), dots = ORDER.map(function (x, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
      shell('<header class="top">' + (i ? '<button class="link" id="back">‹ Back</button>' : BRAND) + '<div class="steps" aria-hidden="true">' + dots + '</div></header><h1>' + h1 + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + body);
      on('#back', back);
    }
    function yesNo(key, kitStep, next, all) {
      on('[data-a]', function (b) {
        if (b.dataset.a === 'yes') { p[key] = p[key] || (all ? kitList().filter(function (x) { return x !== 'Push-up bars'; }) : []); step(kitStep); } else { p[key] = null; step(next); }
      });
    }
    var YN = '<div class="grid"><button class="tile" data-a="yes">Yes</button><button class="tile" data-a="no">No</button></div>';
    function draw() {
      if (d.step === 'name') {
        page('You\'re <em>in</em>, thank you', 'A few quick questions and your first session is ready. You can change every answer later.', '<form id="f" novalidate><label for="nm">What should I call you?</label><input class="field" id="nm" autocomplete="given-name" maxlength="40"><p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big" type="submit">Next</button></div></form>');
        var nm = document.getElementById('nm'); nm.value = d.name;
        form('f', function () { var v = nm.value.replace(/[<>&"{}]/g, '').trim(); if (!v) { say('A first name is enough.'); return; } d.name = v; step('home'); });
      } else if (d.step === 'home') { page('Do you ever work out at <em>home</em>?', '', YN); yesNo('home', 'homekit', 'gym', false); }
      else if (d.step === 'homekit') {
        page('What do you have at <em>home</em>?', 'Tap what you have. Nothing at all is fine too.', chipsHtml(p.home) + '<div class="stick"><button class="btn big" id="ok">Next</button></div>');
        toggles('.chip'); on('#ok', function () { p.home = readChips(p.home); step('gym'); });
      } else if (d.step === 'gym') { page('Do you work out at a <em>gym</em>?', '', YN); yesNo('gym', 'gymkit', 'goal', true); }
      else if (d.step === 'gymkit') {
        page('What does your <em>gym</em> have?', 'I ticked what most gyms have. Tap to remove what yours is missing.', chipsHtml(p.gym) + '<div class="stick"><button class="btn big" id="ok">Next</button></div>');
        toggles('.chip'); on('#ok', function () { p.gym = readChips(p.gym); step('goal'); });
      } else if (d.step === 'goal') {
        page(ASK.goal[0], ASK.goal[1], optsHtml(GOALS, p.goal)); on('[data-o]', function (b) { p.goal = b.dataset.o; step('focus'); });
      } else if (d.step === 'focus') {
        page(ASK.focus[0], ASK.focus[1], areaChips(p.focus || []) + '<div class="stick"><button class="btn big" id="ok">Next</button></div>');
        upToTwo('.chip'); on('#ok', function () { p.focus = readAreas(); step(p.gym ? 'kind' : 'often'); });
      } else if (d.step === 'kind') {
        page(ASK.kind[0], ASK.kind[1], optsHtml(KINDS, p.kind)); on('[data-o]', function (b) { p.kind = b.dataset.o; step('often'); });
      } else if (d.step === 'often') {
        page('How many sessions a week would you <em>like</em>?', 'Two or more exercises on one day count as a session.', numsHtml(p.target) + '<div class="stick"><button class="btn big" id="ok">Next</button></div>');
        on('[data-n]', function (b) { p.target = +b.dataset.n; app.querySelectorAll('[data-n]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); });
        on('#ok', function () { step('hide'); });
      } else {
        page('Anything you\'d rather <em>skip</em>?', 'Tap an exercise to hide it. I don\'t ask why, and nothing about why is stored.', hideHtml(p) + '<div class="note">This app is not medical advice. If something hurts, stop. If you have an injury or a condition, ask your doctor first.</div><div class="stick"><p class="err" id="err" role="alert"></p><button class="btn big" id="ok">Next</button></div>');
        toggles('.pick');
        on('#ok', function () {
          p.hidden = readHidden(); LS.set('draft', d); busy('ok', true, 'Saving…');
          saveProfile(d.name, p).then(function (ok) { if (!PASS) return; if (ok) { LS.del('draft'); figAsk(function () { bodyIntro(home); }); } else { busy('ok', false, 'Next'); say('I could not save that. Try again in a moment.'); } });
        });
      }
    }
    draw();
  }

  /* ---------- screens: healthy weight range ----------
     Shown after the first set-up and under Settings. The answers live in fit2-body on this phone.
     They must never go into prof(), a log, a report or any other call to the server. */
  var BODY = [
    ['age', 'How old are you?', 'The healthy range is the same for adults of every age. Your age only changes the note that goes with it.', 'years', 10, 100, 'Type an age between 10 and 100, or skip.'],
    ['cm', 'How tall are you?', 'Height is what the healthy range is worked out from.', 'cm', 120, 220, 'Type a height between 120 and 220 cm, or skip.'],
    ['kg', 'What do you weigh?', 'A rough number is fine. It only places you on the range.', 'kg', 30, 250, 'Type a weight between 30 and 250 kg, or skip.']
  ];
  var TRAIN = [['new', 'I am just starting', 'Or coming back after a long break'], ['some', 'Now and then', 'Once or twice a week'], ['lot', 'A lot', 'Three or more times a week, with weights']];
  function onPhone(text) { return '<p class="w-lock"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5"/><path d="M4.5 6V4.2a2.5 2.5 0 0 1 5 0V6"/></svg><span>' + text + '</span></p>'; }
  function bodyTop(done, k) {
    var dots = k === undefined ? '' : '<div class="steps" aria-hidden="true">' + [0, 1, 2, 3].map(function (x) { return '<i class="' + (x <= k ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    return '<header class="top">' + (k !== undefined ? '<button class="link" id="back">‹ Back</button>' : done === settings ? '<button class="link" id="back">‹ Settings</button>' : BRAND) + dots + '</header>';
  }
  /* Man or woman: which figure the app draws for this person. Their own pick, kept on this phone, never sent. */
  var FIGS = [['man', 'Man'], ['woman', 'Woman']];
  function figAsk(done, back) {
    var now = (LS.get('look') || {}).sex;
    shell('<header class="top">' + (back ? '<button class="link" id="back">‹ Back</button>' : BRAND) + '</header><h1>Your <em>figure</em></h1><p class="lead">The app draws the exercises and your muscles on a figure. Which one should it use for you?</p>' +
      '<div class="opts">' + FIGS.map(function (x) { return '<button type="button" class="opt" data-o="' + x[0] + '" aria-pressed="' + (x[0] === now) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      onPhone('This stays on this phone. You can change it in Settings.'));
    on('#back', back); on('[data-o]', function (b) { LS.set('look', { sex: b.dataset.o }); done(); });
  }
  function bodyIntro(done) {
    shell(bodyTop(done) + '<h1>Four quick <em>questions</em></h1><p class="lead">With your height the app can show a healthy weight range. You can skip any question, or all of them.</p>' +
      onPhone('Your answers stay on this phone. They are never sent to pleko and nobody else can see them.') +
      '<div class="stack"><button class="btn big" id="ok">Start</button><button class="btn ghost" id="skip">Skip all</button></div>');
    on('#back', settings); on('#ok', function () { bodyAsk(0, done); }); on('#skip', function () { bodyResult(done); });
  }
  function bodyAsk(k, done) {
    var a = LS.get('body') || {}, q = BODY[k];
    function keep(key, v) { if (v === null) delete a[key]; else a[key] = v; if (Object.keys(a).length) LS.set('body', a); else LS.del('body'); if (k < 3) bodyAsk(k + 1, done); else bodyResult(done); }
    if (!q) {
      shell(bodyTop(done, k) + '<h1>How much do you train?</h1><p class="lead">Muscle weighs more than fat, so this changes how to read the range.</p>' + optsHtml(TRAIN, a.train) + '<div class="stack"><button class="btn ghost" id="skip">Skip</button></div>');
      on('[data-o]', function (b) { keep('train', b.dataset.o); }); on('#skip', function () { keep('train', null); });
    } else {
      shell(bodyTop(done, k) + '<h1>' + q[1] + '</h1><p class="lead" id="why">' + q[2] + '</p><form id="f" novalidate><div class="w-field"><input class="field" id="num" inputmode="decimal" autocomplete="off" maxlength="6" aria-label="' + q[1] + '" aria-describedby="why err"><span>' + q[3] + '</span></div>' +
        '<p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big" type="submit">Next</button><button class="btn ghost" id="skip" type="button">Skip</button></div></form>');
      var el = document.getElementById('num'); el.value = a[q[0]] === undefined ? '' : a[q[0]]; el.focus();
      form('f', function () { var t = el.value.trim(), x = num(t); if (!t) { keep(q[0], null); return; } if (!(x >= q[4] && x <= q[5])) { say(q[6]); el.focus(); return; } keep(q[0], Math.round(x * 10) / 10); });
      on('#skip', function () { keep(q[0], null); });
    }
    on('#back', function () { if (k) bodyAsk(k - 1, done); else if (done === settings) settings(); else bodyIntro(done); });
  }
  // Healthy range: BMI 18.5 to 24.9 (WHO, adults of any age, men and women). BMI is kg / m², so kg is BMI × m².
  function bodyBar(m2, lo, hi, kg) {
    function x(k) { return Math.max(6, Math.min(294, (k / m2 - 15) / 20 * 300)); }
    var a = x(18.5 * m2), b = x(24.9 * m2), p = kg && x(kg);
    return '<svg class="w-bar" viewBox="0 0 300 56" role="img" aria-label="Healthy range ' + lo + ' to ' + hi + ' kg' + (kg ? ', you ' + esc(kg) + ' kg' : '') + '"><rect y="22" width="300" height="12" rx="6" fill="#E8E1D8"/>' +
      '<rect x="' + a + '" y="22" width="' + (b - a) + '" height="12" rx="6" fill="#14787A"/><text x="' + a + '" y="50" font-size="12" fill="#5B6F6C" text-anchor="middle">' + lo + '</text><text x="' + b + '" y="50" font-size="12" fill="#5B6F6C" text-anchor="middle">' + hi + ' kg</text>' +
      (kg ? '<circle cx="' + p + '" cy="28" r="8" fill="#fff"/><circle cx="' + p + '" cy="28" r="5.5" fill="#CC5500"/><text x="' + p + '" y="13" font-size="12" font-weight="600" fill="#14302F" text-anchor="' + (p < 40 ? 'start' : p > 260 ? 'end' : 'middle') + '">You: ' + esc(kg) + ' kg</text>' : '') + '</svg>';
  }
  function bodyResult(done) {
    var a = LS.get('body') || {}, h, m2 = a.cm * a.cm / 1e4, lo = Math.round(18.5 * m2), hi = Math.round(24.9 * m2);
    function note(t, x) { return '<div class="w-note"><b>' + t + '</b>' + x + '</div>'; }
    if (!a.cm) h = '<h1>No range <em>for now</em></h1><p class="lead">The healthy range is worked out from your height. Add it any time in Settings.</p>';
    else if (a.age < 18) h = '<h1>This range is <em>for adults</em></h1><p class="lead">Under 18 the body is still growing, so doctors use growth charts instead. The app shows no range until you are 18.</p>';
    else h = '<h1>Your healthy <em>range</em></h1><div class="w-card"><span class="mute">For a height of ' + esc(a.cm) + ' cm</span><p class="w-big">about ' + lo + ' to ' + hi + ' kg</p>' + bodyBar(m2, lo, hi, a.kg) + '<p class="mute">The same range applies to men and women, at every adult age.</p></div>' +
      (a.train === 'lot' ? note('You train a lot', 'Muscle weighs more than fat, so this range can read too low for you. The waist check below tells you more.') : '') +
      (a.age >= 65 ? note('At 65 and over', 'Doctors read this range with care. A little above it is often fine, and the low end matters more.') : '') +
      note('A second check: your waist', 'Keep it under half your height. For you that is under ' + Math.floor(a.cm / 2) + ' cm, measured halfway between your lowest rib and your hip bone.') +
      '<p class="w-src">Range: <a href="https://www.who.int/data/nutrition/nlis/info/malnutrition-in-women" rel="noopener noreferrer" target="_blank">World Health Organization</a>. Waist check and notes: <a href="https://www.nice.org.uk/guidance/NG246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity" rel="noopener noreferrer" target="_blank">NICE (UK health guideline)</a>. A guide, not medical advice.</p>';
    shell(bodyTop(done) + h + onPhone('Worked out on this phone. Nothing was sent.') + '<div class="stack"><button class="btn big" id="ok">Done</button><button class="btn ghost" id="again">Change my answers</button></div>');
    on('#back', settings); on('#ok', done); on('#again', function () { bodyAsk(0, done); });
  }

  /* ---------- screens: home and settings ---------- */
  function home() {
    stopT(); st = {}; AD = asUsual();
    var n = sessionsNow(), tg = target(), pips = '', p = prof(), places = [];
    for (var k = 0; k < Math.max(tg, n); k++) pips += '<i class="' + (k < n ? 'on' : '') + '"></i>';
    if (p.home) places.push('Home'); if (p.gym) places.push('Gym'); if (!places.length) places.push('Anywhere');
    shell('<header class="top">' + BRAND + '<button class="link" id="settings">Settings</button></header>' +
      '<section class="week" aria-label="This week"><div class="pips">' + pips + '</div><div class="mute">' + (n >= tg ? 'Week done: ' + n + ' of ' + tg + ' sessions' : n + ' of ' + tg + ' sessions this week') + '</div><button class="link" id="prog">See your progress ›</button></section>' +
      '<h1>Where are you <em>training</em>?</h1><div class="grid">' +
      places.map(function (x) { return '<button class="tile" data-p="' + x + '">' + x + (x === 'Anywhere' ? '<small>no equipment</small>' : '') + '</button>'; }).join('') +
      (D.stretch || []).map(function (x) { var a = x.label.split(': '); return '<button class="tile soft" data-p="' + esc(x.label) + '">' + esc(a[0]) + (a[1] ? '<small>' + esc(a[1]) + '</small>' : '') + '</button>'; }).join('') + '</div>' + made(true));
    on('[data-p]', function (b) { time(b.dataset.p); }); on('#settings', settings); on('#prog', function () { progress(); });
  }
  function isSecs(e) { return /seconds/.test(String(e['Starting suggestion'] || '')) || /plank/i.test(e.Exercise); }
  function progress() { if (!LS.get('look')) return figAsk(progress, home); PlekoProgress.open({ shell: shell, on: on, esc: esc, back: home, bars: bars, secs: isSecs, logs: logs(), exercises: D.exercises, today: today(), minEx: MIN_EX, look: LS.get('look') }); }
  function time(p) {
    // Quiet only shows where it would leave something out.
    var stretch = !!stretchOf(p), loud = !stretch && visible().filter(eligibleAt(p)).some(noisy), LV = [[-1, 'Easier'], [0, 'As usual'], [1, 'Harder']];
    function adaptHtml() {
      return '<details class="adapt"><summary>Adapt today<small id="adsum"></small></summary>' +
        '<p class="group">How hard?</p><div class="three">' + LV.map(function (x) { return '<button type="button" class="chip" data-lv="' + x[0] + '" aria-pressed="' + (AD.level === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<p class="group">Go easy on</p><p class="mute">Up to two. I leave out the exercises that work them.</p>' + areaChips(AD.easy) +
        (loud ? '<p class="group">Noise</p><div class="chips"><button type="button" class="chip" id="quiet" aria-pressed="' + AD.quiet + '">Train quietly</button></div>' : '') +
        '<p class="mute">Only for this session. It stays on this phone, and I don\'t ask why.</p><p class="mute">Not made for pain or injury. If something hurts, stop and ask a doctor.</p></details>';
    }
    function sum() { var a = []; if (AD.level) a.push(AD.level < 0 ? 'easier' : 'harder'); if (AD.easy.length) a.push('easy on ' + AD.easy.join(' and ').toLowerCase()); if (AD.quiet) a.push('quiet'); document.getElementById('adsum').textContent = a.join(', ') || 'as usual'; }
    shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>How long do you <em>have</em>?</h1><div class="mute">' + esc(p) + '</div>' + (stretch ? '' : adaptHtml()) + '<div class="grid">' +
      [5, 10, 15, 30].map(function (m) { return '<button class="tile" data-m="' + m + '">' + m + '<small>minutes</small></button>'; }).join('') + '</div>');
    on('#back', home);
    if (!stretch) {
      sum(); upToTwo('.chip', function () { AD.easy = readAreas(); sum(); });
      on('[data-lv]', function (b) { AD.level = +b.dataset.lv; app.querySelectorAll('[data-lv]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); sum(); });
      on('#quiet', function (b) { AD.quiet = !AD.quiet; b.setAttribute('aria-pressed', AD.quiet); sum(); });
    }
    on('[data-m]', function (b) {
      var plan = buildSession(p, +b.dataset.m), changed = AD.easy.length || AD.quiet;
      if (!plan.length) {
        shell('<h1>Nothing fits <em>' + (changed ? 'today' : 'yet') + '</em></h1><p class="lead">' + (changed ? 'Today\'s changes leave no exercises here. Go back and switch one off.' : 'Add equipment or show some hidden exercises in Settings.') + '</p><button class="btn" id="back">' + (changed ? 'Go back' : 'Open Settings') + '</button>');
        on('#back', changed ? function () { time(p); } : settings); return;
      }
      st = { plan: plan, i: 0, place: p, mins: +b.dataset.m, stat: [], res: {}, draft: {}, excl: [] };
      if (stretch || !warmOn()) show(); else { save(); warmUp(+b.dataset.m); }
    });
  }
  function settings() {
    var p = prof(), kit = function (a) { return a ? a.filter(function (x) { return x !== 'Wall'; }).length + ' ticked' : 'not used'; };
    function row(id, t, v, c) { return '<button class="set ' + (c || '') + '" id="' + id + '"><span>' + t + '</span><small>' + v + '</small></button>'; }
    shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>Your <em>settings</em></h1>' +
      row('s-name', 'First name', esc(D.me.name)) + row('s-often', 'Sessions per week', target()) + row('s-home', 'Equipment at home', kit(p.home)) + row('s-gym', 'Equipment at the gym', kit(p.gym)) + row('s-hide', 'Exercises', (p.hidden || []).length + ' hidden') +
      row('s-goal', 'Goal', nameOf(GOALS, p.goal, 'not set')) + row('s-focus', 'Work on more', (p.focus || []).join(', ') || 'no area') + row('s-kind', 'Machines or free weights', p.kind === 'learn' ? 'Learning free weights' : nameOf(KINDS, p.kind, 'not set')) + row('s-rest', 'Rest between exercises', restSecs() ? restSecs() + ' seconds' : 'off') + row('s-warm', 'Warm-up and cool-down', warmOn() ? 'on' : 'off') + row('s-look', 'Figure', nameOf(FIGS, (LS.get('look') || {}).sex, 'not set')) + row('s-body', 'Healthy weight range', 'only on this phone') +
      (D.me.owner ? row('s-inv', 'Invite a friend', '') + row('s-use', 'Usage', 'totals') : '') + (window.PlekoFeedback ? row('s-fb', 'Idea or problem?', 'tell Alex') : '') + row('s-out', 'Sign out', '') + (D.me.owner ? '' : row('s-del', 'Delete my data', '', 'danger')) +
      '<details><summary>What pleko Fit keeps about you</summary>' + STORED + '</details>');
    on('#back', home);
    function edit(title, lead, body, wire, read) {
      shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>' + title + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + body + '<div class="stick"><p class="err" id="err" role="alert"></p><button class="btn big" id="ok">Save</button></div>');
      on('#back', settings); wire();
      on('#ok', function () {
        var np = JSON.parse(JSON.stringify(prof())), nm = D.me.name, r = read(np); if (r === false) return; if (typeof r === 'string') nm = r;
        busy('ok', true, 'Saving…'); saveProfile(nm, np).then(function (ok) { if (!PASS) return; if (ok) settings(); else { busy('ok', false, 'Save'); say('I could not save that. Try again in a moment.'); } });
      });
    }
    on('#s-name', function () { edit('Your first <em>name</em>', '', '<input class="field" id="nm" aria-label="First name" autocomplete="given-name" maxlength="40">', function () { document.getElementById('nm').value = D.me.name; }, function () { var v = document.getElementById('nm').value.replace(/[<>&"{}]/g, '').trim(); if (!v) { say('A first name is enough.'); return false; } return v; }); });
    on('#s-often', function () { edit('Sessions per <em>week</em>', '', numsHtml(target()), function () { on('[data-n]', function (b) { app.querySelectorAll('[data-n]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }); }, function (np) { np.target = +app.querySelector('[data-n][aria-pressed=true]').dataset.n; }); });
    function kitEdit(key, title) {
      var have = prof()[key];
      edit(title, '', '<div class="chips"><button type="button" class="chip" id="use" aria-pressed="' + !!have + '">I work out here</button></div><p class="group">What is there</p>' + chipsHtml(have || []), function () { toggles('.chip'); }, function (np) { np[key] = document.getElementById('use').getAttribute('aria-pressed') === 'true' ? readChips(have) : null; });
    }
    on('#s-home', function () { kitEdit('home', 'Equipment at <em>home</em>'); });
    on('#s-gym', function () { kitEdit('gym', 'Equipment at the <em>gym</em>'); });
    on('#s-hide', function () { edit('Exercises you <em>want</em>', 'Tap an exercise to hide it or bring it back.', hideHtml(prof()), function () { toggles('.pick'); }, function (np) { var shown = {}; app.querySelectorAll('.pick').forEach(function (b) { shown[b.dataset.id] = 1; }); np.hidden = readHidden().concat((np.hidden || []).filter(function (x) { return !shown[String(x)]; })); }); });
    function chooseOne(key, list) { edit(ASK[key][0], ASK[key][1], optsHtml(list, prof()[key]), function () { on('[data-o]', function (b) { app.querySelectorAll('[data-o]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }); }, function (np) { var b = app.querySelector('[data-o][aria-pressed=true]'); if (b) np[key] = b.dataset.o; }); }
    on('#s-goal', function () { chooseOne('goal', GOALS); }); on('#s-kind', function () { chooseOne('kind', KINDS); });
    on('#s-focus', function () { edit(ASK.focus[0], ASK.focus[1], areaChips(prof().focus || []), function () { upToTwo('.chip'); }, function (np) { np.focus = readAreas(); }); });
    on('#s-rest', function () {
      shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Rest between <em>exercises</em></h1><p class="lead">The timer starts by itself when you log an exercise. This stays on this phone.</p><div class="opts">' +
        [0, 30, 60, 90, 120].map(function (n) { return '<button type="button" class="opt" data-r="' + n + '" aria-pressed="' + (n === restSecs()) + '">' + (n ? n + ' seconds' : 'Off') + '</button>'; }).join('') + '</div>');
      on('#back', settings); on('[data-r]', function (b) { LS.set('rest', +b.dataset.r); settings(); });
    });
    on('#s-warm', function () { LS.set('warm', !warmOn()); var y = window.scrollY; settings(); window.scrollTo(0, y); document.getElementById('s-warm').focus({ preventScroll: true }); });
    on('#s-look', function () { figAsk(settings, settings); });
    on('#s-body', function () { if (LS.get('body')) bodyResult(settings); else bodyIntro(settings); });
    on('#s-inv', invite); on('#s-use', usage); on('#s-fb', function () { feedback('Settings'); }); on('#s-out', signOut); on('#s-del', deleteMe);
  }
  function invite() {
    shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Invite a <em>friend</em></h1><p class="lead">Each link lets one person join, once, within 14 days.</p><p class="err" id="err" role="alert"></p><div id="box"></div><div class="stack"><button class="btn big" id="mk">Make an invite link</button></div>');
    on('#back', settings);
    on('#mk', function () {
      busy('mk', true, 'Making it…'); say('');
      call({ action: 'invite' }).then(function (r) {
        busy('mk', false, 'Make another'); if (r.s !== 200 || !/^[a-f0-9]{16}$/.test(r.b.invite || '')) { say('That did not work. Try again.'); return; }
        var link = location.origin + location.pathname + '?i=' + r.b.invite;
        document.getElementById('box').innerHTML = '<div class="linkbox">' + esc(link) + '</div><div class="stack"><button class="btn ghost" id="cp">Copy the link</button></div><p class="mute">Send it now: this link is not shown again.</p>';
        on('#cp', function (b) { navigator.clipboard.writeText(link).then(function () { b.textContent = 'Copied ✓'; }).catch(function () { b.textContent = 'Press and hold the link to copy it'; }); });
      }).catch(function () { busy('mk', false, 'Make an invite link'); say('No connection.'); });
    });
  }
  /* ---------- screen: usage, for the owner only (the server refuses everybody else) ---------- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayName(d) { return Number(d.slice(8)) + ' ' + MON[Number(d.slice(5, 7)) - 1]; }
  function bars(ws, key, sel, word, tone) {
    var H = 96, W = 328 / ws.length, bw = 20, top = Math.max.apply(null, ws.map(function (w) { return w[key]; })) || 1, g = '', last = '', lastX = -99;
    ws.forEach(function (w, i) {
      var v = w[key], h = v / top * (H - 20), y = H - h, r = Math.min(4, h), x = W * i + W / 2, m = MON[Number(w.from.slice(5, 7)) - 1];
      g += '<g class="hit' + (i === sel ? ' on' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-label="Week of ' + dayName(w.from) + ': ' + v + ' ' + word + '"><rect class="area" x="' + W * i + '" y="0" width="' + W + '" height="' + (H + 24) + '"/>' +
        (h ? '<path class="bar" d="M' + (x - bw / 2) + ' ' + H + 'V' + (y + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + H + 'z"/>' : '') +
        (i === sel ? '<text class="v" x="' + x + '" y="' + (y - 6) + '" text-anchor="middle">' + v + '</text>' : '') + '</g>';
      if (m !== last && x - lastX > 40) { g += '<text x="' + x + '" y="' + (H + 20) + '" text-anchor="middle">' + m + '</text>'; lastX = x; }
      last = m;
    });
    return '<svg class="' + (tone || '') + '" viewBox="0 0 328 ' + (H + 28) + '">' + g + '<line class="base" x1="0" x2="328" y1="' + H + '" y2="' + H + '"/></svg>';
  }
  function usage() {
    var HEAD = '<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Is it being <em>used</em>?</h1>';
    shell(HEAD + '<p class="lead">Counting…</p>'); on('#back', settings);
    call({ action: 'usage' }).then(function (r) {
      if (!PASS || !document.getElementById('back') || !/Counting/.test(app.textContent)) return;
      if (r.s !== 200 || !r.b.ok) throw new Error('usage');
      var u = r.b, ws = u.weeks, sel = ws.length - 1;
      function fact(n, t) { return '<div><b>' + n + '</b><span>' + t + '</span></div>'; }
      // One dot per friend, filled if they trained this week. One block per exercise, the last one cut to size.
      function dots() { var h = ''; for (var i = 0; i < u.joined; i++) h += '<i' + (i < u.trained7 ? ' class="on"' : '') + '></i>'; return '<div class="who" aria-hidden="true">' + h + '</div>'; }
      function blocks(n) { var g = '', x = 0, w; n = Math.min(Number(n) || 0, 12); while (n > 0.05) { w = Math.min(n, 1) * 20; g += '<rect x="' + x + '" width="' + w.toFixed(1) + '" height="20" rx="' + Math.min(4, w / 2).toFixed(1) + '"/>'; x += 24; n -= 1; } return g ? '<svg class="blocks" viewBox="0 0 328 20" aria-hidden="true">' + g + '</svg>' : ''; }
      if (!u.joined) { shell(HEAD + '<p class="lead">Nobody has joined yet. Your own workouts are not counted here.</p>'); on('#back', settings); return; }
      function draw(focus) {
        var w = ws[sel], open = !!app.querySelector('.box details[open]'), when = sel === ws.length - 1 ? 'This week' : 'Week of ' + dayName(w.from);
        shell(HEAD + '<p class="mute">Friends only. Your own workouts are not counted.</p>' +
          '<section class="box"><h2 class="k orange">People</h2><p class="bignum">' + u.trained7 + ' of ' + u.joined + '<small>trained in the last 7 days</small></p>' + dots() + '<div class="facts">' +
          fact(u.trained30, 'trained in the last 30 days') + fact(u.never, 'joined, never logged') + fact(u.opened7, 'opened the app in 7 days') + fact(u.opened30, 'opened the app in 30 days') + '</div></section>' +
          '<section class="box"><h2 class="k teal">How often</h2><p class="mute">Sessions per week. Tap a bar.</p>' + bars(ws, 'sessions', sel, 'sessions') + '<h2 class="next k plum">How much</h2><p class="mute">Exercises logged per week.</p>' + bars(ws, 'exercises', sel, 'exercises', 'plum') +
          '<p class="mute" aria-live="polite">' + when + ': ' + w.people + (w.people === 1 ? ' person, ' : ' people, ') + w.sessions + (w.sessions === 1 ? ' session, ' : ' sessions, ') + w.exercises + (w.exercises === 1 ? ' exercise' : ' exercises') + '</p>' +
          '<details' + (open ? ' open' : '') + '><summary>See it as a table</summary><table><tr><th>Week of</th><th>People</th><th>Sessions</th><th>Exercises</th></tr>' + ws.slice().reverse().map(function (x) { return '<tr><td>' + dayName(x.from) + '</td><td>' + x.people + '</td><td>' + x.sessions + '</td><td>' + x.exercises + '</td></tr>'; }).join('') + '</table></details></section>' +
          '<section class="box"><h2 class="k honey">A typical session</h2>' + blocks(u.perSession) + '<div class="facts">' + fact(u.perSession, 'exercises') + fact(u.mins ? u.mins + ' min' : 'none yet', 'the length they picked, not timed') + '</div></section>');
        on('#back', settings);
        app.querySelectorAll('.hit').forEach(function (b) {
          function pickIt() { var y = window.scrollY, k = b.closest('svg') === app.querySelectorAll('svg')[0] ? 0 : 1; sel = +b.dataset.i; draw(k); window.scrollTo(0, y); }
          b.addEventListener('click', pickIt); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickIt(); } });
        });
        if (focus !== undefined) app.querySelectorAll('svg')[focus].querySelector('.hit.on').focus({ preventScroll: true });
      }
      draw();
    }).catch(function () { if (PASS && /Counting/.test(app.textContent)) { shell(HEAD + '<p class="lead">I could not get the numbers. Try again in a moment.</p>'); on('#back', settings); } });
  }
  function signOut() {
    shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Sign <em>out</em>?</h1><p class="lead">' + (Q.length ? Q.length + ' logged exercise' + (Q.length === 1 ? ' has' : 's have') + ' not been saved yet. Wait for signal, or they are lost.' : 'Your workouts stay safe. Sign in again with a new code any time.') + '</p><p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big" id="yes">Sign out</button></div>');
    on('#back', settings);
    on('#yes', function () {
      busy('yes', true, 'Signing out…');
      post('fit-api', { action: 'logout' }, PASS).then(function (r) { return r.s === 200 || r.s === 401; }).catch(function () { return false; }).then(function (ok) {
        if (!ok) { busy('yes', false, 'Sign out'); say('No connection. Try again, so the server can cancel this phone\'s pass too.'); return; }
        clearAll(); signIn('You are signed out.');
      });
    });
  }
  function clearAll() { PASS = null; D = null; Q = []; st = {}; LS.wipe(); }
  function deleteMe() {
    shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Delete <em>everything</em>?</h1><p class="lead">This removes your email, name, settings and all your workouts. It cannot be undone, and you would need a new invite to come back.</p><p class="err" id="err" role="alert"></p><div class="stack"><button class="btn big danger" id="yes">Yes, delete my data</button><button class="btn ghost" id="no">Keep it</button></div>');
    on('#back', settings); on('#no', settings);
    on('#yes', function () {
      busy('yes', true, 'Deleting…');
      post('fit-api', { action: 'delete', sure: 'delete my data' }, PASS).then(function (r) { return r.s === 200; }).catch(function () { return false; }).then(function (ok) {
        if (!ok) { busy('yes', false, 'Yes, delete my data'); say('That did not work, and nothing is confirmed as deleted. Try again in a moment.'); return; }
        clearAll(); INVITE = '';
        shell('<header class="top">' + BRAND + '</header><h1>All <em>gone</em></h1><p class="lead">Your data has been deleted. Thank you for trying pleko Fit.</p>');
      });
    });
  }
  function go(j) { if (j < 0 || j >= st.plan.length || j === st.i) return; var dir = j > st.i ? 'l' : 'r'; st.i = j; show(dir); }
  function advance() { var n = st.plan.length; for (var k = 1; k <= n; k++) { var j = (st.i + k) % n; if (!st.stat[j]) { var dir = j > st.i ? 'l' : 'r'; st.i = j; show(dir); return; } } finish(); }
  function badge(r) { return r.cmp === 'up' ? '<span class="up">▲ +' + r.pct + '%' + (r.best ? ' · best yet' : '') + '</span>' : r.best ? '<span class="up">Best yet</span>' : r.cmp === 'down' ? '<span class="down">▼ ' + r.pct + '%</span>' : r.cmp === 'same' ? 'same as last time' : r.cmp === 'stretch' ? 'done' : 'first time'; }
  function logIt(c, w, s, r, text) {
    var idx = st.i, cmp = compare(c, w, s, r);
    var entry = (st.res[idx] && st.res[idx].entry) || rid();
    Q.push({ entry: entry, id: c.id, w: w, s: s, r: r, place: st.place, mins: st.mins, date: today(), feel: (st.res[idx] && st.res[idx].feel) || '', tries: 0 }); saveQ(); flush();
    st.stat[idx] = 'done'; st.res[idx] = { cmp: cmp.cmp, pct: cmp.pct, best: cmp.best, text: text, entry: entry, w: w, s: s, r: r, date: today(), feel: (st.res[idx] && st.res[idx].feel) || '' }; delete st.draft[idx];
    var left = st.plan.some(function (x, k) { return !st.stat[k]; }), len = restSecs();
    st.ask = c.grade === 'S' ? null : idx; st.rest = c.grade !== 'S' && left && len ? { end: Date.now() + len * 1000, len: len } : null;
    try { navigator.vibrate && navigator.vibrate(30); } catch (x) {}
    advance();
  }
  /* ---------- rest timer and "how did that feel?" ---------- */
  var RT = null;
  function restSecs() { var v = LS.get('rest'); return v === null ? (prof().goal === 'strong' ? 90 : 60) : v; }
  function stopR() { if (RT) { clearInterval(RT); RT = null; } }
  var FEELS = [['easy', 'Easy', 'Noted. A bigger step next time.'], ['right', 'About right', 'Noted. A small step next time.'], ['hard', 'Hard', 'Noted. The same again next time.']];
  function feelHtml(idx, name) {
    var f = st.res[idx].feel;
    return '<div class="feel" data-idx="' + idx + '"><p>How did ' + (name ? '<b>' + esc(name) + '</b>' : 'it') + ' feel?</p><div class="three">' + FEELS.map(function (x) { return '<button type="button" class="chip" data-feel="' + x[0] + '" aria-pressed="' + (x[0] === f) + '">' + x[1] + '</button>'; }).join('') + '</div><p class="mute" role="status">' + (f ? FEELS.filter(function (x) { return x[0] === f; })[0][2] : '') + '</p></div>';
  }
  function wireFeel(box) {
    box.querySelectorAll('[data-feel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var w = b.closest('.feel'); setFeel(+w.dataset.idx, b.dataset.feel);
        w.querySelectorAll('[data-feel]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        w.querySelector('[role=status]').textContent = FEELS.filter(function (x) { return x[0] === b.dataset.feel; })[0][2];
      });
    });
  }
  // The exercise is already saved. How it felt goes along if it is still waiting, or follows under the same entry, which replaces it.
  function setFeel(idx, f) {
    var r = st.res[idx], c = st.plan[idx]; if (!r || r.feel === f) return; r.feel = f;
    var i = Q.map(function (q) { return q.entry; }).lastIndexOf(r.entry);
    if (i > 0 || (i === 0 && !flushing)) Q[i].feel = f;
    else Q.push({ entry: r.entry, id: c.id, w: r.w, s: r.s, r: r.r, place: st.place, mins: st.mins, date: r.date, feel: f, tries: 0 });
    saveQ(); if (app.querySelector('.prog')) save(); flush();
  }
  function clock(ms) { var n = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }
  // The strip above the exercise. It redraws alone, so nothing being typed below is lost.
  function strip() {
    stopR(); var el = document.getElementById('strip'); if (!el) return;
    var ask = st.ask != null && st.ask !== st.i && st.res[st.ask] && st.stat[st.ask] === 'done', r = st.rest;
    if (r && !r.over && Date.now() >= r.end) r.over = true;
    el.hidden = !ask && !r;
    el.innerHTML = (!r ? '' : r.over ? '<p class="over" role="status">Rest over. Ready when you are.</p>'
      : '<div class="rest"><div><span>Rest</span><b id="rs" role="timer"></b></div><button type="button" class="btn ghost" id="r-less" aria-label="15 seconds less">−15 s</button><button type="button" class="btn ghost" id="r-more" aria-label="15 seconds more">+15 s</button><button type="button" class="btn ghost" id="r-skip" aria-label="Skip the rest">Skip</button></div><div class="rbar" aria-hidden="true"><i id="rb"></i></div>') +
      (ask ? feelHtml(st.ask, st.plan[st.ask].name) : '');
    wireFeel(el);
    if (!r || r.over) return;
    function more(n) { r.end += n * 1000; r.len = Math.max(15, r.len + n); if (Date.now() >= r.end) st.rest = null; save(); strip(); }
    on('#r-less', function () { more(-15); }); on('#r-more', function () { more(15); }); on('#r-skip', function () { st.rest = null; save(); strip(); });
    function tick() {
      var n = document.getElementById('rs'), left = r.end - Date.now(); if (!n || st.rest !== r) { stopR(); return; }
      n.textContent = clock(left); document.getElementById('rb').style.width = Math.max(0, Math.min(100, left / r.len / 10)) + '%';
      if (left > 0) return;
      // Coming back to the phone long after the rest ended? Then no sound.
      if (left > -3000) { beep(660, 0.25); setTimeout(function () { beep(880, 0.5); }, 280); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (x) {} }
      r.over = true; save(); strip();
    }
    tick(); RT = setInterval(tick, 250);
  }
  function show(dir) {
    stopT(); save();
    var c = st.plan[st.i], S = c.grade === 'S', n = st.plan.length, dots = '', Dn = st.stat[st.i] === 'done', r = st.res[st.i];
    for (var k = 0; k < n; k++) dots += '<button class="' + (st.stat[k] === 'done' ? 'd' : st.stat[k] === 'skip' ? 's' : '') + (k === st.i ? ' c' : '') + '" data-k="' + k + '" aria-label="Exercise ' + (k + 1) + '"></button>';
    var info = S ? '<div class="aim"><span>Hold for</span><b>' + c.hold + ' seconds</b><small>Last done: ' + (c.last ? esc(c.last.date) : 'never') + '</small></div>'
      : c.aimText ? '<div class="aim"><span>' + (c.avg ? 'Aim for' : 'Suggested start') + '</span><b>' + esc(c.aimText) + '</b><small>' + (c.why ? esc(c.why) : c.learn ? 'Learning: the weight stays the same for your first three days.' : c.avg ? 'Average of your last ' + (c.avgN > 1 ? c.avgN : 'time') + ': ' + esc(c.avg) : c.est ? 'An estimate. Start lighter if unsure.' : 'A typical beginner level.') + '</small></div>'
        : c.learn ? '<div class="aim"><span>Learning this one</span><b>Start very light</b><small>Pick a weight that feels almost too easy. Get the movement right first.</small></div>'
          : '<div class="aim"><span>No history yet</span><b>Start light</b><small>' + (kindOf(D.exercises.filter(function (e) { return String(e.ID) === c.id; })[0] || {}) === 'body' ? 'Stop while you could still do two or three more.' : 'Pick a weight you can do 10 times with good form.') + '</small></div>';
    var how = '<ul>' + c.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    var act;
    if (Dn) act = '<div class="logged">✓ Logged' + (r && r.text ? ': ' + esc(r.text) : '') + (r && !S ? '<br><small>' + badge(r) + '</small>' : '') + '</div>' + (r && r.entry && !S ? feelHtml(st.i) : '') + '<div class="row"><button class="btn ghost" id="redo">Change it</button><button class="btn" id="next">Next</button></div>';
    else if (S) act = '<div class="timer" id="tm">' + c.hold + '</div><button class="btn big" id="gobtn">Go</button><div class="row"><button class="btn ghost" id="swap">Swap</button><button class="btn ghost" id="next">Done ✓</button></div>';
    else act = (c.aim ? '<button class="btn big" id="one">Done: ' + esc(c.aimText) + '</button>' : '') +
      '<form id="f" class="inw"><input id="say" placeholder="' + (c.aim ? 'Did something else? e.g. 12 kilos, 3 sets of 10' : 'e.g. 12 kilos, 3 sets of 10') + '" autocomplete="off" enterkeyhint="done" aria-label="What you did"><button class="btn small" type="submit">Save</button></form>' +
      '<p class="err" id="err" role="alert"></p><div class="row"><button class="btn ghost" id="swap">Swap</button><button class="btn ghost" id="next">Skip for now</button></div>';
    shell('<article class="card' + (dir ? ' in' + dir : '') + '"><div class="prog"><button class="link" id="home">‹ Start</button><div class="dots">' + dots + '</div><span>' + (st.i + 1) + ' of ' + n + '</span></div><section class="strip" id="strip" aria-label="Rest and how it felt" hidden></section><div class="what">' +
      '<span class="grade">' + esc(c.grade) + '</span><h2>' + esc(c.name) + '</h2><div class="mute">' + esc(c.group) + '</div></div>' +
      (FIG.has(c.id) ? '<div class="fig" id="fig"></div>' : '') + (c.learn ? how + info : info + how) + '<div class="bottom">' + act + '</div>' +
      (window.PlekoFeedback ? '<button class="link fb" id="fb">Idea or problem? Tell Alex</button>' : '') + '</article>');
    var fig = document.getElementById('fig'); if (fig) playFigure(fig, c.id, c.name);
    strip(); wireFeel(app.querySelector('.bottom'));
    on('#home', function () { LS.del('s'); home(); });
    on('#fb', function () { feedback('Exercise ' + c.id + ': ' + c.name); });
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
  /* ---------- warm-up and cool-down: guided, 30 seconds a move, never logged and never sent ---------- */
  var WARM = [
    { id: 'march', name: 'March on the spot', cue: 'Lift your knees and swing your arms.' },
    { id: 'arms', name: 'Arm raises', cue: 'Sweep both arms up, then down again.', areas: ['Shoulders', 'Chest', 'Back', 'Arms'] },
    { id: '11', name: 'Small knee bends', cue: 'Go a little way down, then up. Nice and slow.', areas: ['Legs', 'Buttocks'] },
    { id: '42', name: 'Cat-cow', cue: 'On all fours: round your back, then let it sink.', areas: ['Back', 'Core'] },
    { id: '3', name: 'Glute bridge', cue: 'On your back: lift your hips, then lower them slowly.', areas: ['Buttocks', 'Legs'] },
    { id: '12', name: 'Bird dog', cue: 'On all fours: reach one arm and the opposite leg.', areas: ['Core', 'Back'] }
  ];
  function warmOn() { return LS.get('warm') !== false; }
  function planned() { return st.plan.filter(function (c, k) { return c.grade !== 'S' && (!st.stat.length || st.stat[k] !== 'skip'); }).map(function (c) { return D.exercises.filter(function (e) { return String(e.ID) === c.id; })[0]; }).filter(Boolean); }
  // Marching always comes first. The others are the ones closest to what this session works. Hidden exercises and "go easy on" are respected.
  function warmMoves(minutes) {
    var areas = [].concat.apply([], planned().map(allAreas)), ok = {}; visible().filter(fitsToday).forEach(function (e) { ok[String(e.ID)] = 1; });
    var rest = WARM.slice(1).filter(function (m) { return (ok[m.id] || m.id === 'arms') && !hits(AD.easy, m.areas); }).map(function (m, i) { return { m: m, i: i, n: areas.filter(function (a) { return m.areas.indexOf(a) >= 0; }).length }; });
    rest.sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    var chosen = rest.slice(0, minutes < 10 ? 1 : minutes < 30 ? 3 : 5).map(function (x) { return x.m; });
    return WARM.filter(function (m, i) { return !i || chosen.indexOf(m) >= 0; });
  }
  // Stretches for the areas this session worked, without equipment. The spread comes first, so three stretches are three areas.
  function coolMoves() {
    if (!D.stretch || !D.stretch[0] || st.plan.some(function (c) { return c.grade === 'S'; })) return [];
    var want = {}; planned().forEach(function (e) { mainAreas(e).forEach(function (a) { want[a] = (want[a] || 0) + 1; }); });
    var pool = stretches(D.stretch[0]).filter(fitsToday), out = [];
    while (out.length < 3) {
      var best = null, top = 0;
      pool.forEach(function (e) { if (out.indexOf(e) >= 0) return; var n = areasIn(e['Muscle group']).reduce(function (p, a) { return Math.max(p, want[a] || 0); }, 0); if (n > top) { top = n; best = e; } });
      if (!best) break;
      out.push(best); areasIn(best['Muscle group']).forEach(function (a) { want[a] = (want[a] || 0) / 4; });
    }
    return out.map(function (e) { var t = [e['Instruction 1'], e['Instruction 2'], e['Instruction 3']].join(' '); return { id: String(e.ID), name: e.Exercise, cue: e['Instruction 1'], more: e['Instruction 2'], sides: /swap (legs|sides)|front leg|back leg|crossed leg|same shoulder|opposite knee/i.test(t) }; });
  }
  function howLong(n) { var s = n * 30; return s < 60 ? s + ' seconds' : s === 90 ? 'a minute and a half' : s % 60 ? Math.floor(s / 60) + ' and a half minutes' : s / 60 + (s === 60 ? ' minute' : ' minutes'); }
  function warmUp(minutes) {
    var mv = warmMoves(minutes);
    shell('<header class="top"><button class="link" id="back">‹ Back</button></header><h1>Warm up <em>first</em>?</h1><p class="lead">' + mv.length + ' easy moves, ' + howLong(mv.length) + '. They wake up what you are about to use.</p><ul class="moves">' + mv.map(function (m) { return '<li>' + esc(m.name) + '</li>'; }).join('') + '</ul>' +
      '<div class="stack"><button class="btn big" id="go">Start the warm-up</button><button class="btn ghost" id="skip">Go straight to the exercises</button></div><p class="mute">A warm-up is not logged. You can switch it off in Settings.</p>');
    on('#back', function () { var p = st.place; LS.del('s'); st = {}; time(p); }); on('#skip', function () { show(); }); on('#go', function () { guide('Warm-up', mv, function () { show(); }, 'To the exercises'); });
  }
  function guide(title, mv, done, leave) {
    var i = 0, LEN = 30, left = LEN * 1000, end = 0, half = false;
    function stop() { stopT(); left = end ? Math.max(0, end - Date.now()) : left; end = 0; }
    function draw() {
      var m = mv[i];
      shell('<article class="card"><header class="top"><span class="mute">' + title + ', ' + (i + 1) + ' of ' + mv.length + '</span><button class="link" id="g-leave">' + leave + ' ›</button></header><h2>' + esc(m.name) + '</h2>' +
        (FIG.has(m.id) ? '<div class="fig" id="fig"></div>' : '') + '<p class="g-cue">' + esc(m.cue) + (m.more ? '<br>' + esc(m.more) : '') + '</p><p class="g-side" id="g-side" role="status">' + (m.sides ? (half ? 'Now the other side' : 'First side') : '') + '</p>' +
        '<div class="bottom"><div class="timer run" id="tm" role="timer"></div><div class="rbar" aria-hidden="true"><i id="rb"></i></div><div class="row"><button class="btn ghost" id="g-pause">Pause</button><button class="btn" id="g-next">' + (i + 1 < mv.length ? 'Next' : 'Done') + '</button></div></div></article>');
      var fig = document.getElementById('fig'); if (fig) playFigure(fig, m.id, m.name);
      on('#g-leave', function () { stop(); done(); }); on('#g-next', next); on('#g-pause', function (b) { if (end) { stop(); b.textContent = 'Carry on'; } else { b.textContent = 'Pause'; run(); } });
      run();
    }
    function next() { stopT(); end = 0; left = LEN * 1000; half = false; i++; if (i < mv.length) draw(); else done(); }
    function run() {
      end = Date.now() + left;
      function tick() {
        var n = document.getElementById('tm'), ms = end - Date.now(); if (!n) { stopT(); return; }
        n.textContent = Math.max(0, Math.ceil(ms / 1000)); document.getElementById('rb').style.width = Math.max(0, Math.min(100, ms / LEN / 10)) + '%';
        if (mv[i].sides && !half && ms <= LEN * 500 && ms > 0) { half = true; document.getElementById('g-side').textContent = 'Now the other side'; beep(660, 0.25); }
        if (ms <= 0) { beep(880, 0.4); try { navigator.vibrate && navigator.vibrate(120); } catch (x) {} next(); }
      }
      stopT(); TM = setInterval(tick, 250); tick();
    }
    keepAwake(); draw();
  }
  function finish() {
    var nd = st.stat.filter(function (x) { return x === 'done'; }).length, rows = '', n = sessionsNow(), tg = target();
    st.plan.forEach(function (c, k) { var r = st.res[k]; rows += '<div><span>' + esc(c.name) + '</span><span>' + (r && st.stat[k] === 'done' ? badge(r) : '<span class="mute">skipped</span>') + '</span></div>'; });
    LS.del('s'); stopR(); st.rest = null;
    var cool = nd && warmOn() ? coolMoves() : [], nb = st.plan.filter(function (c, k) { return st.stat[k] === 'done' && st.res[k] && st.res[k].best; }).length;
    var ask = st.ask != null && st.stat[st.ask] === 'done' && !st.res[st.ask].feel;
    shell('<article class="card"><h1>' + (nd ? 'Session <em>done</em>' : 'Nothing logged') + '</h1><p class="mute">' + nd + ' exercise' + (nd === 1 ? '' : 's') + ' logged · this week ' + n + ' of ' + tg + (nb ? ' · <b class="up">' + nb + ' new best' + (nb === 1 ? '' : 's') + '</b>' : '') + '</p><div class="sum">' + rows + '</div><div class="bottom">' + (ask ? feelHtml(st.ask, st.plan[st.ask].name) : '') + (cool.length ? '<div class="cool"><b>Cool down?</b><span>' + (cool.length === 1 ? 'One stretch' : cool.length + ' stretches') + ' for what you just used, ' + howLong(cool.length) + '.</span></div><div class="row"><button class="btn ghost" id="back">Back to start</button><button class="btn" id="cool">Cool down</button></div>' : '<button class="btn big" id="back">Back to start</button>') + '</div></article>');
    wireFeel(app);
    on('#back', home);
    on('#cool', function () { guide('Cool-down', cool, function () { shell('<article class="card"><h1>All <em>done</em></h1><p class="lead">Have some water. See you next time.</p><div class="bottom"><button class="btn big" id="back">Back to start</button></div></article>'); on('#back', home); }, 'Finish'); });
  }

  /* ---------- swipe ---------- */
  var tx = 0, ty = 0;
  app.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  app.addEventListener('touchend', function (e) { if (!st.plan || !app.querySelector('.prog')) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(st.i + (dx < 0 ? 1 : -1)); }, { passive: true });

  /* ---------- self-refresh: a newer version loads itself, no reinstalling ---------- */
  function checkVersion() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var tried = 0; try { tried = Number(sessionStorage.getItem('fit2-upd')) || 0; } catch (e) {}
      if (j && j.v > BUILD && j.v !== tried && !TM && !RT && !(window.PlekoFeedback && PlekoFeedback.isOpen())) {
        try { sessionStorage.setItem('fit2-upd', j.v); } catch (e) {}
        var u = new URL(location.href); u.searchParams.set('v', j.v); location.replace(u.toString());
      }
    }).catch(function () {});
  }
  // Fresh data only redraws the home screen, never a form somebody is filling in.
  function refresh() { return loadData().then(function (ok) { if (ok && document.getElementById('settings')) home(); }).catch(function () {}); }
  var lastSeen = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (st.plan) keepAwake();
    // Signed in through a window that shares this memory? Pick the pass up.
    if (!PASS && LS.get('pass')) { location.reload(); return; }
    if (!PASS) return;
    checkVersion(); flush();
    if (Date.now() - lastSeen > 30 * 60000 && D && !st.plan) refresh();
    lastSeen = Date.now();
  });

  /* ---------- start ---------- */
  function msg(t, sub, retry, sign) { shell('<header class="top">' + BRAND + '</header><h1>' + t + '</h1><p class="lead">' + sub + '</p>' + (retry ? '<button class="btn" id="again">Try again</button>' : '') + (sign ? made() : '')); if (retry) on('#again', start); }
  function start() {
    if (!PASS) { signIn(); return; }
    if (D && D.me) { if (!D.me.setup) setup(); else if (!resume()) home(); flush(); refresh(); return; }
    msg('Getting things <em>ready</em>', 'The first time takes a few seconds. After that it is instant.', false, true);
    loadData().then(function (ok) { if (!PASS) return; if (!ok) { msg('That did <em>not</em> work', 'The server gave no answer.', true); return; } if (!D.me.setup) setup(); else if (!resume()) home(); flush(); })
      .catch(function () { msg('No <em>connection</em>', 'I could not reach the server.', true); });
  }
  if (SLIP && !PASS) fromGoogle(); else { SLIP = null; checkVersion(); start(); }
})();
