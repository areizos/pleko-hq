/* pleko Language coach. This file holds no cards and no personal data: everything shown comes from n8n after sign-in. */
(function () {
  'use strict';

  var BUILD = 1; // keep equal to coach/version.json and the ?v= in coach/index.html
  var N8N = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/';
  var URLS = { request: N8N + 'hq-auth-request', verify: N8N + 'hq-auth-verify', coach: N8N + 'coach' };
  var KEY = 'pleko-hq-session';   // the same sign-in as pleko 360 (same web address, same memory)
  var LAST = 'pleko-coach-last';  // last answer from n8n, so the app opens at once
  var QUEUE = 'pleko-coach-queue'; // sessions not saved yet
  var LANG = 'pleko-coach-lang';
  var SIZE = 8;
  var GAP = [0, 1, 2, 4, 8, 16, 30]; // days until a card comes back, by box
  var ORDER = ['subj', 'alegro', 'irvenir', 'enprep', 'cual', 'serestar', 'time', 'enfriend', 'calque', 'ira', 'accent', 'enexact', 'connect', 'words', 'exact', 'enconnect', 'spell', 'spain', 'enclean'];
  var KIND = { fix: 'Pick the right one', gap: 'Fill the gap', friend: 'How do you say it?', word: 'A word to add', swap: 'Say it better' };

  var app = document.getElementById('app');
  var data = null, view = 'home', run = null, lang = 'all';
  try { lang = localStorage.getItem(LANG) || 'all'; } catch (e) {}

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function api(url, body, auth) {
    var headers = { 'Content-Type': 'application/json' };
    if (auth) headers.Authorization = 'Bearer ' + token();
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }

  // Auto-update, like pleko 360: reload when a newer version is live.
  function checkUpdate() {
    if (run) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && Number(j.v); if (!v || v <= BUILD) return;
      try { if (sessionStorage.getItem('coach-upd') === String(v)) return; sessionStorage.setItem('coach-upd', String(v)); } catch (e) {}
      location.replace(location.pathname + '?v=' + v);
    }).catch(function () {});
  }
  setTimeout(checkUpdate, 1500);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { checkUpdate(); if (!run && data) load(true); } });

  /* ---------- dates ---------- */
  function today() {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return /^\d{4}-\d{2}-\d{2}$/.test(p) ? p : new Date().toISOString().slice(0, 10);
  }
  function addDays(day, n) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function nice(day) { var d = new Date(day + 'T12:00:00Z'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); }

  /* ---------- sign in (same flows as pleko 360) ---------- */
  function showLogin(msg) {
    data = null; run = null; write(LAST, null);
    app.replaceChildren();
    var card = el('section', 'login');
    card.append(logo(), el('h1', null, 'pleko Language coach'));
    var note = el('p', 'msg', msg || 'Sign in with your pleko 360 email.'); note.setAttribute('role', 'status');
    var f1 = el('form'), f2 = el('form'); f1.noValidate = true; f2.noValidate = true; f2.hidden = true;
    var email = el('input'); email.type = 'email'; email.autocomplete = 'email'; email.inputMode = 'email'; email.setAttribute('aria-label', 'Email'); email.placeholder = 'Email';
    var b1 = el('button', 'go', 'Send me a code'); b1.type = 'submit'; f1.append(email, b1);
    var code = el('input'); code.type = 'text'; code.inputMode = 'numeric'; code.autocomplete = 'one-time-code'; code.maxLength = 7; code.setAttribute('aria-label', '6-digit code'); code.placeholder = '6-digit code';
    var b2 = el('button', 'go', 'Sign in'); b2.type = 'submit'; f2.append(code, b2);
    var sent = '';
    f1.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = email.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { note.textContent = 'That email doesn\'t look right.'; return; }
      b1.disabled = true; note.textContent = 'Sending…';
      api(URLS.request, { email: v }).then(function (r) {
        b1.disabled = false;
        if (r.status === 200) { sent = v; f1.hidden = true; f2.hidden = false; note.textContent = 'If that email may sign in, a code is on its way. It expires in 5 minutes.'; code.focus(); }
        else note.textContent = 'The server said no. Try again in a few minutes.';
      }).catch(function () { b1.disabled = false; note.textContent = 'No connection. Try again.'; });
    });
    f2.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var otp = code.value.replace(/\s/g, '');
      if (!/^\d{6}$/.test(otp)) { note.textContent = 'The code has 6 digits.'; return; }
      b2.disabled = true; note.textContent = 'Checking…';
      api(URLS.verify, { email: sent, otp: otp }).then(function (r) {
        b2.disabled = false;
        if (r.status === 200 && r.body && /^[a-f0-9]{64}$/.test(r.body.session_token || '')) { try { localStorage.setItem(KEY, r.body.session_token); } catch (e) {} load(); }
        else if (r.status === 429) note.textContent = 'Too many tries. Ask for a new code.';
        else { code.value = ''; note.textContent = 'That code didn\'t work, or it expired.'; }
      }).catch(function () { b2.disabled = false; note.textContent = 'No connection. Try again.'; });
    });
    card.append(f1, f2, note); app.append(card);
  }
  function logo() { var i = el('img', 'logo'); i.src = 'icon.svg?v=1'; i.alt = ''; i.width = 72; i.height = 72; return i; }

  /* ---------- data ---------- */
  function load(quiet) {
    if (!token()) { showLogin(''); return; }
    if (!data) { var last = read(LAST); if (last && last.body && Date.now() - last.t < 7 * 864e5) { data = shape(last.body); render(); } }
    if (!data && !quiet) { app.replaceChildren(el('p', 'loading', 'Getting your cards…')); }
    api(URLS.coach, { action: 'data' }, true).then(function (r) {
      if (r.status === 401) { try { localStorage.removeItem(KEY); } catch (e) {} showLogin('Please sign in again.'); return; }
      if (r.status !== 200 || !r.body || !Array.isArray(r.body.cards)) { if (!data) app.replaceChildren(el('p', 'loading', 'The cards did not load. Pull down or reopen to try again.')); return; }
      write(LAST, { t: Date.now(), body: r.body });
      if (run) return; // never swap the cards under a running session
      data = shape(r.body); flush(); render();
    }).catch(function () { if (!data) app.replaceChildren(el('p', 'loading', 'No connection. Reopen to try again.')); });
  }
  function shape(b) {
    var d = { cards: b.cards || [], prog: {}, days: {}, weekly: b.weekly || [] };
    (b.progress || []).forEach(function (p) { d.prog[p.id] = p; });
    (b.days || []).forEach(function (x) { d.days[x.day] = { cards: x.cards, right: x.right, skills: x.skills || {} }; });
    // Sessions answered on this phone but not saved yet count too.
    (read(QUEUE) || []).forEach(function (q) { apply(d, q); });
    return d;
  }
  function apply(d, q) {
    q.rows.forEach(function (r) { d.prog[r.card_id] = { id: r.card_id, box: r.box, due: r.due, seen: r.seen, right: r.right, wrong: r.wrong, last: q.on }; });
    d.days[q.on] = { cards: q.day.cards, right: q.day.right, skills: q.day.skills };
  }
  function flush() {
    var q = read(QUEUE) || []; if (!q.length) return;
    var first = q[0];
    api(URLS.coach, { action: 'save', rows: first.rows, day: first.day }, true).then(function (r) {
      if (r.status === 200 || r.status === 400) { var now = read(QUEUE) || []; now.shift(); write(QUEUE, now.length ? now : null); if (now.length) flush(); }
    }).catch(function () {});
  }
  function mine(c) { return lang === 'all' || c.lang === lang; }

  /* ---------- picking today's cards ---------- */
  function pick() {
    var t = today(), due = [], fresh = {};
    data.cards.filter(mine).forEach(function (c) {
      var p = data.prog[c.id];
      if (!p) { (fresh[c.skill] = fresh[c.skill] || []).push(c); }
      else if (String(p.due || '') <= t) due.push(c);
    });
    due.sort(function (a, b) { var pa = data.prog[a.id], pb = data.prog[b.id]; return (pa.box - pb.box) || (pa.due < pb.due ? -1 : 1); });
    var keys = Object.keys(fresh).sort(function (a, b) { var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    // Start each day at a different skill, so new cards spread over all of them.
    var seen = Object.keys(data.prog).length, turn = keys.length ? seen % keys.length : 0, news = [], guard = 0;
    while (keys.length && news.length < SIZE && guard++ < 400) {
      var k = keys[turn % keys.length], list = fresh[k];
      if (list && list.length) news.push(list.shift());
      if (!list || !list.length) { keys.splice(turn % keys.length, 1); } else turn++;
    }
    var out = due.slice(0, 5).concat(news.slice(0, SIZE - Math.min(5, due.length)));
    if (out.length < SIZE) out = out.concat(due.slice(5, 5 + SIZE - out.length));
    return shuffle(out.slice(0, SIZE));
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function counts() {
    var t = today(), due = 0, fresh = 0;
    data.cards.filter(mine).forEach(function (c) { var p = data.prog[c.id]; if (!p) fresh++; else if (String(p.due || '') <= t) due++; });
    return { due: due, fresh: fresh, day: data.days[t] || { cards: 0, right: 0, skills: {} } };
  }

  /* ---------- skills and trends ---------- */
  function skills() {
    var map = {}, from = addDays(today(), -30);
    data.cards.forEach(function (c) {
      var s = map[c.skill] = map[c.skill] || { key: c.skill, name: c.skill_name, lang: c.lang, total: 0, seen: 0, solid: 0, right: 0, tries: 0 };
      s.total++; var p = data.prog[c.id]; if (p) { s.seen++; if (p.box >= 3) s.solid++; }
    });
    Object.keys(data.days).forEach(function (day) {
      if (day < from) return; var sk = data.days[day].skills || {};
      Object.keys(sk).forEach(function (k) { if (map[k]) { map[k].right += sk[k][0] || 0; map[k].tries += sk[k][1] || 0; } });
    });
    return Object.keys(map).map(function (k) {
      var s = map[k]; s.rate = s.tries ? s.right / s.tries : null;
      s.state = !s.seen ? 'New' : s.tries >= 4 && s.rate < 0.7 ? 'Needs work' : s.solid >= Math.ceil(s.total * 0.7) ? 'Solid' : 'Getting there';
      return s;
    });
  }

  /* ---------- screens ---------- */
  function render() {
    if (!data) return;
    app.replaceChildren();
    if (view === 'run' && run) return runView();
    if (view === 'trends') return trendsView();
    homeView();
  }
  function head(title, back) {
    var h = el('header', 'head');
    if (back) h.append(btn('back', '← Back', function () { view = 'home'; render(); }));
    else { var a = el('a', 'back', '← pleko 360'); a.href = '../'; h.append(a); }
    h.append(el('h1', null, title));
    return h;
  }
  function langPills() {
    var box = el('div', 'pills'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language');
    [['all', 'Both'], ['es', 'Español'], ['en', 'English']].forEach(function (o) {
      var b = btn('pill' + (lang === o[0] ? ' on' : ''), o[1], function () { lang = o[0]; try { localStorage.setItem(LANG, lang); } catch (e) {} render(); });
      b.setAttribute('aria-pressed', lang === o[0] ? 'true' : 'false'); box.append(b);
    });
    return box;
  }
  function homeView() {
    var c = counts(), n = Math.min(SIZE, c.due + c.fresh), done = c.day.cards > 0;
    app.append(head('pleko Language coach'), langPills());
    var hero = el('section', 'hero' + (done ? ' done' : ''));
    if (!n) {
      hero.append(el('h2', null, 'Nothing is due.'), el('p', null, 'Every card is resting. The next ones come back by themselves.'));
    } else if (done) {
      hero.append(el('p', 'kick', 'Done for today'), el('h2', null, c.day.right + ' of ' + c.day.cards + ' right first time.'),
        el('p', null, 'That is enough. If you fancy more, ' + plural(n, 'card is', 'cards are') + ' ready.'), btn('go ghost', 'Go again', start));
    } else {
      hero.append(el('p', 'kick', 'Today'), el('h2', null, plural(n, 'card', 'cards') + ', about ' + Math.max(1, Math.round(n * 0.4)) + ' minutes.'),
        el('p', null, (c.due ? plural(c.due, 'card', 'cards') + ' due for review' : 'No reviews due') + ' · ' + c.fresh + ' not seen yet'), btn('go', 'Start', start));
    }
    app.append(hero);

    var sk = skills().filter(function (s) { return lang === 'all' || s.lang === lang; });
    var weak = sk.filter(function (s) { return s.state === 'Needs work'; }).sort(function (a, b) { return a.rate - b.rate; }).slice(0, 3);
    if (weak.length) {
      var w = el('section', 'card'); w.append(el('h3', null, 'Coming back most often'));
      weak.forEach(function (s) { w.append(skillRow(s)); });
      app.append(w);
    }
    var t = el('section', 'card link'); t.append(el('h3', null, 'Trends'), el('p', 'meta', sk.filter(function (s) { return s.state === 'Solid'; }).length + ' of ' + sk.length + ' skills solid'));
    t.append(btn('go ghost', 'See your trends', function () { view = 'trends'; render(); window.scrollTo(0, 0); }));
    app.append(t, wordBox());
    app.append(btn('linkish', 'Sign out', function () { try { localStorage.removeItem(KEY); } catch (e) {} write(QUEUE, null); showLogin('Signed out. This also signs out pleko 360 on this device.'); }));
  }
  function wordBox() {
    var s = el('section', 'card'), f = el('form', 'word'), i = el('input'), b = el('button', 'go ghost', 'Add'), m = el('p', 'meta', 'Heard a word you want, or one you are not sure you use right? Drop it here.');
    f.noValidate = true; i.type = 'text'; i.maxLength = 200; i.placeholder = 'A word or phrase'; i.setAttribute('aria-label', 'A word or phrase to add'); b.type = 'submit';
    f.append(i, b);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var text = i.value.trim(); if (text.length < 2) return;
      b.disabled = true;
      api(URLS.coach, { action: 'word', text: text, language: lang === 'en' ? 'en' : 'es' }, true).then(function (r) {
        b.disabled = false;
        if (r.status === 200) { i.value = ''; m.textContent = 'Kept: "' + text + '". It joins your cards at the next refill.'; }
        else m.textContent = 'That did not save. Try again.';
      }).catch(function () { b.disabled = false; m.textContent = 'No connection. Try again.'; });
    });
    s.append(el('h3', null, 'Add a word'), m, f); return s;
  }
  function skillRow(s) {
    var r = el('div', 'skill'), top = el('div', 'skill-top');
    top.append(el('b', null, s.name), el('span', 'tag ' + s.state.toLowerCase().replace(/ /g, '-'), s.state));
    var bar = el('div', 'bar'), fill = el('i'); fill.style.width = Math.round(100 * s.solid / Math.max(1, s.total)) + '%'; bar.append(fill);
    bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', s.solid + ' of ' + s.total + ' cards solid');
    r.append(top, bar, el('small', null, s.solid + ' of ' + s.total + ' cards solid' + (s.tries ? ' · last 30 days: ' + s.right + ' of ' + s.tries + ' right' : s.seen ? '' : ' · not started')));
    return r;
  }
  function trendsView() {
    app.append(head('Trends', true), langPills());
    // Last 28 days: one bar per day. Height = cards answered, colour = share right.
    var t = today(), box = el('section', 'card'), chart = el('div', 'days'), total = 0, right = 0, active = 0;
    chart.setAttribute('role', 'img');
    for (var i = 27; i >= 0; i--) {
      var day = addDays(t, -i), d = data.days[day], col = el('div', 'day'), bar = el('i');
      if (d && d.cards) { total += d.cards; right += d.right; active++; bar.style.height = Math.min(100, 20 + d.cards * 5) + '%'; bar.className = d.right / d.cards >= 0.8 ? 'hi' : d.right / d.cards >= 0.5 ? 'mid' : 'lo'; col.title = nice(day) + ': ' + d.right + ' of ' + d.cards + ' right'; }
      else { bar.className = 'none'; col.title = nice(day) + ': no cards'; }
      col.append(bar); chart.append(col);
    }
    chart.setAttribute('aria-label', 'Last 28 days: ' + total + ' cards on ' + active + ' days, ' + right + ' right first time');
    box.append(el('h3', null, 'Last 4 weeks'));
    var st = el('div', 'stats'); st.append(stat(active, active === 1 ? 'day practised' : 'days practised'), stat(total, 'cards'), stat(total ? Math.round(100 * right / total) + '%' : '–', 'right first time'));
    box.append(st, chart, el('p', 'meta', 'Taller = more cards that day. Teal = 8 in 10 right or better, honey = half or more, plum = under half.'));
    app.append(box);

    [['es', 'Español'], ['en', 'English']].forEach(function (L) {
      if (lang !== 'all' && lang !== L[0]) return;
      var list = skills().filter(function (s) { return s.lang === L[0]; });
      if (!list.length) return;
      var rank = { 'Needs work': 0, 'Getting there': 1, 'New': 2, 'Solid': 3 };
      list.sort(function (a, b) { return rank[a.state] - rank[b.state] || ORDER.indexOf(a.key) - ORDER.indexOf(b.key); });
      var s = el('section', 'card'); s.append(el('h3', null, L[1] + ': skill by skill'));
      list.forEach(function (x) { s.append(skillRow(x)); });
      app.append(s);
    });

    var wk = el('section', 'card'); wk.append(el('h3', null, 'In your real messages'));
    var slips = data.weekly.filter(function (w) { return w.kind === 'slip' && (lang === 'all' || w.lang === lang); });
    if (!slips.length) wk.append(el('p', 'meta', 'Nothing here yet. The Monday report that reads your own sent messages is built but not switched on. Once it runs, its finds show up here and become cards.'));
    else {
      var newest = slips.map(function (w) { return w.week; }).sort().pop();
      wk.append(el('p', 'meta', 'Week ' + newest));
      slips.filter(function (w) { return w.week === newest; }).slice(0, 6).forEach(function (w) {
        var r = el('div', 'slip'); r.append(el('s', null, w.said), el('b', null, w.fix), el('small', null, w.why)); wk.append(r);
      });
    }
    app.append(wk);
  }
  function stat(n, label) { var s = el('div', 'stat'); s.append(el('b', null, String(n)), el('span', null, label)); return s; }

  /* ---------- a session ---------- */
  function start() {
    var cards = pick(); if (!cards.length) return;
    run = { cards: cards, i: 0, first: {}, again: [], answered: false };
    view = 'run'; render(); window.scrollTo(0, 0);
  }
  function fold(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function tidy(s) { return String(s).trim().toLowerCase().replace(/[.!?¿¡]+$/g, '').replace(/\s+/g, ' '); }
  function typed(c) { var p = data.prog[c.id]; return c.kind === 'gap' && p && p.box >= 2 && c.answer.length <= 20 && c.prompt.indexOf('___') >= 0; }
  function runView() {
    var all = run.cards.concat(run.again), c = all[run.i];
    if (!c) return endView();
    var top = el('header', 'run-top');
    top.append(btn('back', '✕', function () { if (Object.keys(run.first).length) finish(); else { run = null; view = 'home'; render(); } }));
    top.lastChild.setAttribute('aria-label', 'Stop for now');
    var prog = el('div', 'bar big'), fill = el('i'); fill.style.width = Math.round(100 * run.i / all.length) + '%'; prog.append(fill);
    prog.setAttribute('role', 'img'); prog.setAttribute('aria-label', 'Card ' + (run.i + 1) + ' of ' + all.length);
    top.append(prog); app.append(top);

    var card = el('section', 'q ' + c.lang);
    card.append(el('p', 'kick', (KIND[c.kind] || 'Card') + (run.i >= run.cards.length ? ' · once more' : '')), el('p', 'skill-name', c.skill_name));
    var prompt = el('h2', 'prompt');
    String(c.prompt).split('___').forEach(function (part, i) { if (i) prompt.append(el('span', 'gap', ' ')); prompt.append(document.createTextNode(part)); });
    card.append(prompt);
    var fb = el('div', 'fb'); fb.setAttribute('aria-live', 'polite');
    var answer = function (given, ok, note) {
      if (run.answered) return; run.answered = true;
      if (!(c.id in run.first)) { run.first[c.id] = ok; if (!ok) run.again.push(c); }
      var gapEl = prompt.querySelector('.gap'); if (gapEl) { gapEl.textContent = c.answer; gapEl.classList.add('filled'); }
      fb.className = 'fb show ' + (ok ? 'ok' : 'no');
      fb.append(el('b', null, ok ? (note || 'Right.') : 'Not quite.'));
      if (!ok) { var fix = el('p', 'fix'); fix.append(el('span', null, 'It is: '), el('strong', null, c.answer)); fb.append(fix); }
      if (c.why) fb.append(el('p', 'why', c.why));
      var next = btn('go', run.i + 1 >= run.cards.concat(run.again).length ? 'Finish' : 'Next', function () { run.i++; run.answered = false; render(); window.scrollTo(0, 0); });
      fb.append(next); next.focus();
      if (ok && !calm()) card.classList.add('pop');
    };
    if (typed(c)) {
      var f = el('form', 'type'), inp = el('input'), go = el('button', 'go', 'Check');
      f.noValidate = true; inp.type = 'text'; inp.autocomplete = 'off'; inp.autocapitalize = 'none'; inp.spellcheck = false; inp.setAttribute('aria-label', 'Type the missing words'); inp.placeholder = 'Type the missing word'; go.type = 'submit';
      inp.lang = c.lang; f.append(inp, go);
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); if (run.answered) return; var v = tidy(inp.value), a = tidy(c.answer); if (!v) return;
        inp.disabled = true; go.disabled = true;
        if (v === a) answer(v, true);
        else if (fold(v) === fold(a)) answer(v, c.skill !== 'accent', 'Right. Mind the accent: ' + c.answer);
        else answer(v, false);
      });
      card.append(el('p', 'meta', 'You know this one. No choices this time.'), f, fb);
      app.append(card); inp.focus();
    } else {
      var opts = el('div', 'opts');
      shuffle(c.options).forEach(function (o) {
        var b = btn('opt', o, function () {
          if (run.answered) return; var ok = o === c.answer;
          Array.prototype.forEach.call(opts.children, function (x) { x.disabled = true; if (x.textContent === c.answer) x.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          answer(o, ok);
        });
        b.lang = c.lang; opts.append(b);
      });
      card.append(opts, fb); app.append(card);
    }
  }
  function finish() {
    // Work out each answered card's next visit, and today's totals, then save in the background.
    var t = today(), ids = Object.keys(run.first), rows = [], byId = {};
    data.cards.forEach(function (c) { byId[c.id] = c; });
    var day = data.days[t] ? JSON.parse(JSON.stringify(data.days[t])) : { cards: 0, right: 0, skills: {} };
    ids.forEach(function (id) {
      var ok = run.first[id], p = data.prog[id] || { box: 0, seen: 0, right: 0, wrong: 0 };
      var box = ok ? Math.min(6, (p.box || 0) + 1) : 1;
      rows.push({ card_id: id, box: box, due: addDays(t, ok ? GAP[box] : 1), seen: p.seen + 1, right: p.right + (ok ? 1 : 0), wrong: p.wrong + (ok ? 0 : 1) });
      var k = byId[id].skill, s = day.skills[k] = day.skills[k] || [0, 0];
      s[1]++; if (ok) s[0]++; day.cards++; if (ok) day.right++;
    });
    var done = { first: run.first, cards: run.cards.concat(run.again).filter(function (c, i, a) { return a.indexOf(c) === i && c.id in run.first; }) };
    if (rows.length) { var q = read(QUEUE) || []; var item = { on: t, rows: rows, day: day }; q.push(item); write(QUEUE, q); apply(data, item); flush(); }
    run = null; view = 'home'; app.replaceChildren(); summary(done);
  }
  function endView() { finish(); }
  function summary(done) {
    var n = done.cards.length, right = done.cards.filter(function (c) { return done.first[c.id]; }).length, missed = done.cards.filter(function (c) { return !done.first[c.id]; });
    var s = el('section', 'hero done');
    s.append(el('p', 'kick', 'Session done'), el('h2', null, right + ' of ' + n + ' right first time.'),
      el('p', null, missed.length ? plural(missed.length, 'card comes', 'cards come') + ' back tomorrow. The rest rest for longer each time.' : 'A clean round. These cards now rest for longer.'));
    app.append(head('pleko Language coach'), s);
    if (missed.length) {
      var m = el('section', 'card'); m.append(el('h3', null, 'Worth one more look'));
      missed.forEach(function (c) { var r = el('div', 'slip'); r.append(el('b', null, c.prompt.indexOf('___') >= 0 ? c.prompt.replace('___', c.answer) : c.answer), el('small', null, c.why)); r.firstChild.lang = c.lang; m.append(r); });
      app.append(m);
    }
    app.append(btn('go', 'Back to start', function () { render(); window.scrollTo(0, 0); }));
    if (right === n && !calm()) s.classList.add('pop');
  }

  load();
})();
