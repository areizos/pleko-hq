/* pleko HQ. This file holds no personal data: everything shown comes from n8n after sign-in. */
/* BUILT FILE. The source is in /src (11 parts, in order). Edit the parts, then run: python3 _build/build.py */
(function () {
  'use strict';

  var BUILD = 99; // keep equal to version.json and the ?v= in index.html
  var N8N = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/';
  // Auto-update: on open and on return, reload when a newer version is live (home-screen app never needs reinstalling).
  function checkUpdate() {
    if (typeof rec !== 'undefined' && rec) return;
    var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.value) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && Number(j.v); if (!v || v <= BUILD) return;
      try { if (sessionStorage.getItem('hq-upd') === String(v)) return; sessionStorage.setItem('hq-upd', String(v)); } catch (e) {}
      location.replace(location.pathname + '?v=' + v + location.hash);
    }).catch(function () {});
  }
  setTimeout(checkUpdate, 1500);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkUpdate(); });
  var URLS = {
    request: N8N + 'hq-auth-request',
    verify: N8N + 'hq-auth-verify',
    data: N8N + 'hq-data',
    update: N8N + 'hq-update',
    chat: N8N + 'hq-chat',
    coach: N8N + 'coach'
  };
  var KEY = 'pleko-hq-session';
  var WIDE = window.matchMedia('(min-width:1100px)');
  var LANES = [
    { id: 'pleko', lane: 'pleko', name: 'pleko development', sub: 'Make it safe to take a client', color: '--teal' },
    { id: 'clients', lane: 'Clients', name: 'Clients and growth', sub: 'Proof is the real gap', color: '--navy' }
  ];
  var SVGNS = 'http://www.w3.org/2000/svg';

  var data = null;
  var loadedAt = 0;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else { localStorage.removeItem(KEY); localStorage.removeItem(LAST_KEY); } } catch (e) {} }
  /* v87 (24 Dec 2026, Alex chose "Instant, everything"): the last full answer from n8n is kept on this device so 360 opens at once, then refreshes.
     Trade-off Alex accepted: it shows before n8n has checked the session. Wiped on sign-out and when the session is refused; ignored after 7 days; never in demo. */
  var LAST_KEY = 'pleko-360-last';
  function lastSave(body) { try { localStorage.setItem(LAST_KEY, JSON.stringify({ t: Date.now(), body: body })); } catch (e) { try { localStorage.removeItem(LAST_KEY); } catch (e2) {} } }
  function lastRead() { try { var o = JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); return o && o.body && Array.isArray(o.body.steps) && Date.now() - o.t < 7 * 864e5 ? o.body : null; } catch (e) { return null; } }

  // Stacked notices (19 Dec): each notice keeps its own timer, so a new one never wipes an Undo. Max 3; the oldest plain one goes first.
  function toast(msg, undo) {
    var box = $('toast'), hasUndo = typeof undo === 'function';
    var t = el('div', 'toast-i'); t.append(el('span', null, msg));
    var gone = function () { if (!t.parentNode) return; clearTimeout(t._tm); t.classList.add('out'); setTimeout(function () { t.remove(); }, 200); };
    if (hasUndo) {
      var u = el('button', 'toast-undo', 'Undo'); u.type = 'button';
      u.addEventListener('click', function () { gone(); undo(); });
      t.append(u); t.classList.add('has-undo');
    }
    box.append(t);
    var all = box.querySelectorAll('.toast-i:not(.out)');
    if (all.length > 3) { var drop = box.querySelector('.toast-i:not(.out):not(.has-undo)') || all[0]; clearTimeout(drop._tm); drop.remove(); }
    t._tm = setTimeout(gone, hasUndo ? 7000 : 2800);
  }
  // Tick a step (lane pages, Tasks, Home). Ticking done shows an Undo button for 7 s.
  function tickStep(s) {
    s.done = !s.done; render();
    send({ kind: 'step', id: s.id, done: s.done }, function () { s.done = !s.done; });
    if (s.done) celebrate(null, function () { s.done = false; render(); send({ kind: 'step', id: s.id, done: false }, function () { s.done = true; }); toast('Undone. Back on your list.'); });
  }

  var CHEERS = ['That was hard to start. You did it.', 'Done. Future you says thanks.', 'One more off your plate. Nice work.'];
  function celebrate(line, undo) {
    toast(line || CHEERS[Math.floor(Math.random() * CHEERS.length)], undo);
    fxBurst(); appBuzz('success');
  }

  /* ---------- v84 (24 Dec 2026): motion that rewards. Every effect is off under "reduce motion". ---------- */
  var fxPt = null, fxLast = 0, fxSwap = '', fxView = null, fxInk = null, fxInT = null;
  function fxCalm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  document.addEventListener('pointerdown', function (e) { fxPt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
  // Burst: dots and short threads fly out from where you tapped, with one ring ripple.
  function fxBurst(big) {
    if (fxCalm() || Date.now() - fxLast < 700) return; fxLast = Date.now();
    var near = fxPt && Date.now() - fxPt.t < 1500;
    var x = near ? fxPt.x : window.innerWidth / 2, y = near ? fxPt.y : window.innerHeight - 120;
    var box = el('div', 'cheer'); box.setAttribute('aria-hidden', 'true'); box.style.left = x + 'px'; box.style.top = y + 'px';
    var cols = ['#006565', '#4FD1B0', '#8ff6d0', '#E8661A', '#7AA7E8', '#F5A524'], n = big ? 34 : 22;
    box.append(el('b', 'cheer-ring'));
    for (var i = 0; i < n; i++) {
      var p = el('i', i % 3 === 0 ? 'th' : ''), a = (i / n) * 2 * Math.PI + Math.random() * .4, d = (big ? 90 : 56) + Math.random() * (big ? 130 : 84);
      p.style.setProperty('--x', Math.round(Math.cos(a) * d) + 'px'); p.style.setProperty('--y', Math.round(Math.sin(a) * d - 36) + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 540 - 270) + 'deg'); p.style.animationDelay = Math.round(Math.random() * 60) + 'ms';
      p.style.background = cols[i % cols.length]; box.append(p);
    }
    document.body.append(box); setTimeout(function () { box.remove(); }, 1400);
    try { if (navigator.vibrate) navigator.vibrate(big ? [12, 40, 18] : 12); } catch (e) {}
  }
  // A ticked row: the box pops, the tick draws, the words strike through, then the row leaves.
  function fxTick(b, s) {
    if (s.done || fxCalm()) { tickStep(s); return; }
    if (b._fx) return; b._fx = 1; b.classList.add('on', 'fx-tick'); fxBurst();
    setTimeout(function () { var li = b.closest('li') || b; li.classList.add('fx-leave'); }, 380);
    setTimeout(function () { tickStep(s); }, 640);
  }
  // Done on the Now card: the button fills, the card lifts away, the next step slides in.
  function fxDone(btn, s) {
    if (fxCalm()) { tickStep(s); return; }
    if (btn._fx) return; btn._fx = 1; btn.classList.add('fx-ok'); fxBurst(true);
    var card = btn.closest('.next'); if (card) setTimeout(function () { card.classList.add('fx-out'); }, 260);
    setTimeout(function () { fxSwap = 'next'; tickStep(s); }, 560);
  }
  // Split a title into words that rise one after another.
  function fxWords(node) {
    if (!node || node.children.length) return; var words = node.textContent.split(' '); node.setAttribute('aria-label', node.textContent); node.textContent = '';
    words.forEach(function (w, i) { var sp = el('span', 'fx-w', w); sp.setAttribute('aria-hidden', 'true'); sp.style.animationDelay = (120 + i * 45) + 'ms'; node.append(sp, document.createTextNode(' ')); });
  }
  // After each draw: page entrance on a tab change, the sliding tab pill, and card swaps.
  function fxAfter(view) {
    if (fxCalm()) return;
    var main = $('board'), changed = fxView !== view; fxView = view;
    var nx0 = $('next'); if (nx0) nx0.classList.remove('fx-out');
    if (changed && main) {
      main.classList.remove('fx-in'); void main.offsetWidth; main.classList.add('fx-in');
      clearTimeout(fxInT); fxInT = setTimeout(function () { main.classList.remove('fx-in'); }, 1100);
    }
    var tabs = document.querySelector('nav .tabs'), cur = tabs && tabs.querySelector('a[aria-current="page"]');
    if (tabs && cur) {
      var ink = el('i', 'tab-ink'); ink.setAttribute('aria-hidden', 'true'); tabs.classList.add('fx'); tabs.prepend(ink);
      var to = { x: cur.offsetLeft, y: cur.offsetTop, w: cur.offsetWidth, h: cur.offsetHeight }, from = fxInk && fxInk.y === to.y ? fxInk : to;
      var put = function (r) { ink.style.transform = 'translate(' + r.x + 'px,' + r.y + 'px)'; ink.style.width = r.w + 'px'; ink.style.height = r.h + 'px'; };
      put(from); fxInk = to;
      if (from !== to) { void ink.offsetWidth; ink.classList.add('go'); put(to); }
    }
    if (fxSwap) {
      var box = $(fxSwap === 'need' ? 'oks' : 'next');
      if (box) { box.classList.remove('fx-swap'); void box.offsetWidth; box.classList.add('fx-swap'); setTimeout(function () { box.classList.remove('fx-swap'); }, 900); }
      if (fxSwap === 'next' && box) fxWords(box.querySelector('.next-link b') || box.querySelector(':scope > b'));
      fxSwap = '';
    }
  }

  function api(url, opts) {
    opts = opts || {};
    if (DEMO && url === URLS.chat) return Promise.resolve(demoChat(opts.body || {}));
    var headers = { 'Content-Type': 'application/json' };
    if (opts.auth) headers.Authorization = 'Bearer ' + token();
    return fetch(url, {
      method: opts.method || 'POST',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  /* ---------- sign in ---------- */
  function showLogin(msg) {
    data = null;
    $('board').hidden = true;
    $('app').replaceChildren(); $('hero').replaceChildren(); $('chips').replaceChildren();
    $('nav').replaceChildren(); $('next').replaceChildren(); $('foot').replaceChildren();
    $('login').hidden = false;
    $('emailForm').hidden = false; $('codeForm').hidden = true;
    $('loginMsg').textContent = msg || '';
    $('email').focus();
  }

  $('emailForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var email = $('email').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('loginMsg').textContent = 'That email doesn\'t look right.'; return; }
    var btn = ev.submitter || $('emailForm').querySelector('button'); btn.disabled = true;
    $('loginMsg').textContent = 'Sending…';
    api(URLS.request, { body: { email: email } }).then(function (r) {
      btn.disabled = false;
      if (r.status === 200) {
        try { sessionStorage.setItem('pleko-hq-email', email); } catch (e) {}
        $('emailForm').hidden = true; $('codeForm').hidden = false; $('code').value = '';
        $('loginMsg').textContent = 'If that email may sign in, a code is on its way. It expires in 5 minutes.';
        $('code').focus();
      } else {
        $('loginMsg').textContent = 'The server said no. Try again in a few minutes.';
      }
    }).catch(function () { btn.disabled = false; $('loginMsg').textContent = 'No connection. Try again.'; });
  });

  $('codeForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var otp = $('code').value.replace(/\s/g, '');
    if (!/^\d{6}$/.test(otp)) { $('loginMsg').textContent = 'The code has 6 digits.'; return; }
    var email = ''; try { email = sessionStorage.getItem('pleko-hq-email') || ''; } catch (e) {}
    var btn = $('codeForm').querySelector('button[type=submit]'); btn.disabled = true;
    $('loginMsg').textContent = 'Checking…';
    api(URLS.verify, { body: { email: email, otp: otp } }).then(function (r) {
      btn.disabled = false;
      if (r.status === 200 && r.body && /^[a-f0-9]{64}$/.test(r.body.session_token || '')) {
        setToken(r.body.session_token);
        try { sessionStorage.removeItem('pleko-hq-email'); } catch (e) {}
        $('loginMsg').textContent = '';
        load();
      } else if (r.status === 429) {
        $('loginMsg').textContent = 'Too many tries. Ask for a new code.';
      } else {
        $('code').value = '';
        $('loginMsg').textContent = 'That code didn\'t work, or it expired.';
      }
    }).catch(function () { btn.disabled = false; $('loginMsg').textContent = 'No connection. Try again.'; });
  });

  $('back').addEventListener('click', function () { showLogin(''); });

  // Sign-out must carry the token, so it is sent before it is cleared.
  function signOutWithToken() {
    var t = token();
    if (!t) { showLogin('Signed out.'); return; }
    fetch(URLS.update, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ kind: 'logout' }), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .catch(function () {})
      .then(function () { setToken(''); showLogin('Signed out.'); });
  }


  /* ---------- demo mode: long-press (or double-click) the rings; fake names, nothing saved ---------- */
  var DEMO = false; try { DEMO = sessionStorage.getItem('hq-demo') === '1'; } catch (e) {}
  function demoToggle() {
    DEMO = !DEMO; try { sessionStorage.setItem('hq-demo', DEMO ? '1' : '0'); } catch (e) {}
    chatClose(); chatHist = []; $('chatLog').replaceChildren(); var eb = $('eve'); eb.hidden = true; eb.replaceChildren();
    trendsCache = {}; asks = null; outd = null; try { outdRender(); } catch (e) {} data = null; load(); if (!DEMO && ES) { try { sessionStorage.setItem('hq-lang', 'en'); } catch (e) {} location.reload(); return; } else if (DEMO && ES) esStart(); toast(DEMO ? 'Demo mode on. Names are made up and nothing is saved.' : 'Demo mode off.');
  }
  function demoGesture(node, fn) {
    var t = null; fn = fn || demoToggle;
    node.addEventListener('dblclick', fn);
    node.addEventListener('touchstart', function () { t = setTimeout(function () { t = null; fn(); }, 800); }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) { node.addEventListener(ev, function () { if (t) { clearTimeout(t); t = null; } }, { passive: true }); });
    node.style.webkitUserSelect = 'none'; node.style.userSelect = 'none'; node.style.webkitTouchCallout = 'none';
    return node;
  }
  var DEMO_TASKS = {
    pleko: ['Write the welcome email sequence', 'Set up invoice reading automation', 'Record a 2-minute product demo', 'Publish a case study', 'Tidy the CRM pipeline', 'Test the booking chatbot', 'Plan next month\'s content', 'Review website analytics', 'Draft the onboarding checklist', 'Automate weekly reports', 'Update service pricing page', 'Back up all workflows'],
    Clients: ['Send proposal to Acme Studio', 'Kick-off call with Bloom Café', 'Follow up with Nordic Dental', 'Contract template for new clients', 'Monthly report for Olive & Co', 'Workshop prep for Studio Lumen', 'Deliver the chatbot to Bloom Café', 'Invoice Nordic Dental', 'Onboarding call with Casa Verde', 'Review results with Acme Studio', 'Send case study draft to Olive & Co', 'Renew retainer with Studio Lumen'],
    Home: ['Book a haircut', 'Pay the electricity bill', 'Buy a birthday present', 'Sort the receipts folder', 'Call the landlord', 'Clean out the inbox']
  };
  var DEMO_PEOPLE = ['Laura Martín', 'Jordi Puig', 'Emma Lind', 'Marco Rossi', 'Nadia Costa', 'Tom Becker'];
  var DEMO_EVENTS = ['Client call', 'Focus block', 'Gym', 'Team sync', 'Workshop', 'Friday review', 'Coffee with a lead', 'Admin hour'];
  function demoize(src) {
    var d = JSON.parse(JSON.stringify(src)), k = {};
    var pick = function (list, key) { k[key] = (k[key] || 0) + 1; return list[(k[key] - 1) % list.length]; };
    var keepNote = function (n) { n = String(n || ''); return /^(quick\b|check-?in)/i.test(n) ? n : ''; };
    d.steps.forEach(function (s, i) { s.id = 'demo-' + i; s.title = pick(DEMO_TASKS[s.lane] || DEMO_TASKS.pleko, s.lane); s.link = ''; s.url = ''; s.note = keepNote(s.note); s.reason = ''; });
    (d.checkins || []).forEach(function (s, i) { s.id = 'demo-c' + i; s.title = pick(['Wait for the client\'s feedback', 'Check the app review status'], 'ck'); s.link = ''; s.note = 'Check-in'; });
    (d.birthdays || []).forEach(function (b) { b.name = pick(DEMO_PEOPLE, 'p'); b.wa = ''; b.card = ''; b.phone = ''; });
    (d.dates || []).forEach(function (x) { x.title = pick(['Project deadline', 'Quarterly taxes', 'Workshop day', 'Plan review'], 'dt'); x.link = ''; });
    (d.agenda || []).concat(d.calendar || []).forEach(function (e) { e.title = pick(DEMO_EVENTS, 'ev'); e.link = ''; });
    (d.links || []).forEach(function (l) { l.url = 'https://pleko.es/'; });
    (d.resources || []).forEach(function (r) { r.url = 'https://pleko.es/'; if (r.note) r.note = r.status === 'Broken' ? 'Needs a look' : 'Check this week'; });
    if (d.payments) { var mm = d.payments.months || []; d.payments = { synced: d.payments.synced, made: { month: 2400, quarter: 7900, year: 28600, last_month: 3100 }, months: mm.map(function (m, i) { return { label: m.label, count: [1800, 2600, 2200, 3000, 3100, 2400][i % 6] }; }), owed: { count: 3, total: 4235 }, overdue: [{ no: 'F-0102', client: 'Sunny Bakery', left: 1210, due: d.payments.synced || '', days: 9 }], upcoming: [{ no: 'F-0107', client: 'Studio North', left: 1815, due: '' }, { no: 'F-0108', client: 'Green Desk', left: 1210, due: '' }], collected_year: 24365, tax: (d.payments.tax || []).map(function (q) { return { label: q.label, base: 7900, iva: 1659, retention: 553, irpf: 1027, pot: 2686, deadline: q.deadline, days: q.days, invoices: 6 }; }) }; }
    d.money = null; d.heading = null; d.inbox = d.inbox ? 2 : 0;
    // Demo should read "doing well": past steps ticked, services healthy, gentle upward trends. No real numbers anywhere.
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    // Replace the pleko + Clients plans with a fuller, believable one around today: past weekdays done, the rest ahead.
    var MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var tday = new Date((d.today || new Date().toISOString().slice(0, 10)) + 'T12:00:00');
    var wdays = function (from, n, dir) { var o = [], x = new Date(from); while (o.length < n) { x.setDate(x.getDate() + dir); if (x.getDay() % 6) o.push(new Date(x)); } return o; };
    var past = wdays(tday, 15, -1).reverse(), ahead = wdays(tday, 8, 1), wkStart = new Date(tday); wkStart.setDate(tday.getDate() - ((tday.getDay() + 6) % 7));
    var fmt = function (x, h) { return DAY3[x.getDay()] + ' ' + x.getDate() + ' ' + MON3[x.getMonth()] + ', ' + h; };
    var mk = function (lane, list, days, doneN, hours) { return days.map(function (x, i) { return { id: 'demo-' + lane + i, lane: lane, title: list[i % list.length], when: fmt(x, hours[i % hours.length]), done: i < doneN, order: i + 1, note: i === days.length - 2 ? 'Quick: 15 min' : '', status: 'OK', link: '', url: '' }; }); };
    var today0 = new Date(tday); var aheadThisWk = ahead.filter(function (x) { return (x - wkStart) / 864e5 < 5; }), aheadLater = ahead.filter(function (x) { return (x - wkStart) / 864e5 >= 5; });
    var pDays = past.filter(function (_, i) { return i % 2 === 0 || i >= 12; }).concat([today0], aheadThisWk, aheadLater.slice(0, 3));
    var pDone = pDays.filter(function (x) { return x <= today0; }).length;
    var cDays = past.filter(function (_, i) { return i % 3 === 1 || (past[i] >= wkStart); }).concat(aheadLater.slice(0, 4));
    var cDone = cDays.filter(function (x) { return x < today0; }).length;
    d.steps = mk('pleko', DEMO_TASKS.pleko, pDays, pDone, ['9:30', '9:30', '11:00', '16:00']).concat(mk('Clients', DEMO_TASKS.Clients, cDays, cDone, ['10:00', '12:00', '17:00'])).concat(d.steps.filter(function (s) { return s.lane !== 'pleko' && s.lane !== 'Clients'; }));
    (d.resources || []).forEach(function (r) { r.status = 'OK'; r.note = ''; });
    var mlab = []; for (var mi = 5; mi >= 0; mi--) { var md = new Date(); md.setDate(1); md.setMonth(md.getMonth() - mi); mlab.push(md.toLocaleDateString('en-GB', { month: 'short' })); }
    d.demoIncome = [5480, 6120, 5860, 7240, 8150, 8920].map(function (c, i) { return { label: mlab[i], count: c }; });
    d.money = { head: ['This month', 'Last month', 'Monthly average'], rows: [{ label: 'Income', values: ['8.920 €', '8.150 €', '6.962 €'] }, { label: 'Expenses', values: ['1.890 €', '1.845 €', '1.810 €'] }, { label: 'Left over', values: ['7.030 €', '6.305 €', '5.152 €'] }] };
    d.clients = { leads_ok: true, leads: { week: 5, month: 18, waiting: 0, followups_due: 0, top_source: 'website', months: [7, 9, 8, 12, 15, 18].map(function (c, i) { return { label: mlab[i], count: c }; }) },
      journey: { talking: 7, proposals: 5, active: 4, running: 3, total: 11, mrr: 3900, note: 'Booked up until mid-January. New projects start from 18 Jan.', months: [2, 3, 3, 4, 6, 7].map(function (c, i) { return { label: mlab[i], count: c }; }), monthsLabel: 'Clients by month' } };
    (d.habits || []).forEach(function (h) {
      if (!h.history) return;
      var pat = [2, 3, 3, 2, 3, 3, 4, 3]; h.history.forEach(function (w, i) { w.count = pat[(i + pat.length - h.history.length) % pat.length]; });
      h.count = Math.max(h.count || 0, h.target || 3); h.today = true; h.streak = 4; h.best = 6;
    });
    if (Array.isArray(d.uptime)) d.uptime = d.uptime.map(function (u, i) { return { name: u.group === 'Other websites' ? 'Personal site' : (['Website', 'Website EN', 'Dashboard', 'Client app', 'Automations', 'Database', 'Chat bridge'][i] || 'Service ' + (i + 1)), group: u.group, status: u.status }; });
    if (d.usage) d.usage = { days: ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map(function (l, i) { return { label: l, count: [4, 1, 0, 6, 5, 7, 3][i] }; }), week: 26, active: 6, tabs: { overview: 26, tasks: 9, me: 5, people: 3 } };
    if (Array.isArray(d.app_opens)) d.app_opens = d.app_opens.slice(0, 2).map(function (a, i) { return { app: ['Social app', 'Video app'][i], today: [3, 1][i], week: [17, 9][i], days: (a.days || []).map(function (x, j) { return { label: x.label, count: [2, 4, 1, 3, 2, 2, 3][(j + i) % 7] }; }) }; });
    if (Array.isArray(d.security)) d.security = d.security.slice(0, 2).map(function (x, i) { return { id: 'demo-sec' + i, title: 'Security notice', what: ['A new passkey was added to a demo account.', 'A new sign-in on a demo device.'][i], from: ['Demo Accounts', 'Demo Accounts'][i], at: new Date(Date.now() - (i + 1) * 864e5).toISOString(), link: '' }; });
    if (Array.isArray(d.suggestions)) d.suggestions = d.suggestions.slice(0, 2).map(function (x, i) { return { id: 'demo-s' + i, title: ['Send the case study to two warm contacts', 'Block one morning for the new offer page'][i], note: ['Both asked about results last month.', ''][i], source: ['Assistant', 'Assistant'][i] }; });
    if (d.health) {
      var hp = [], hd = new Date(d.today + 'T12:00:00Z'); for (var hi = 0; hi < 60; hi++) hp.push(Math.round((68.4 + hi * 0.071 + 0.35 * Math.sin(hi * 1.3)) * 10) / 10);
      d.health = { weight: { goal: 74, band: [74, 76], ideal: 77, dir: 'up', want: 2, week: 2, since: 1, due: false, today: false, points: hp.map(function (k, i) { var x = new Date(hd.getTime() - (hp.length - 1 - i) * 6 * 864e5 - 864e5); return { day: x.toISOString().slice(0, 10), label: x.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][x.getUTCMonth()], kg: k }; }) },
        workouts: [[1, 48, 128, 156], [3, 52, 131, 162], [6, 45, 124, 151]].map(function (r) { var x = new Date(hd.getTime() - r[0] * 864e5); return { day: x.toISOString().slice(0, 10), label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] + ' ' + x.getUTCDate(), minutes: r[1], hr_avg: r[2], hr_max: r[3], kind: 'Strength' }; }) };
      var hl = d.health.weight.points[hp.length - 1]; d.health.weight.last = { day: hl.day, label: hl.label, kg: hl.kg };
    }
    if (Array.isArray(d.bills)) d.bills = d.bills.map(function (b, i) { return { id: b.id, category: b.category, provider: b.category === 'Water' ? 'City Water' : 'Bright Power', amount: Math.round((b.category === 'Water' ? 38 : 52) + 14 * Math.sin(i * 1.7)) + 0.45, start: b.start, end: b.end, usage: b.usage != null ? 9 + (i % 4) : null, unit: b.unit, issued: b.issued, discount: i % 7 === 3, discountNote: '', note: b.note ? ['Heating on more', 'Away for two weeks', 'New fridge'][i % 3] : '', needs: b.needs }; });
    if (d.orbit) {
      // Orbit demo: made-up people only. Real names, groups, notes and links never show here.
      var ON = ['Laura Martín', 'Jordi Puig', 'Emma Lind', 'Marco Rossi', 'Nadia Costa', 'Tom Becker', 'Sofia Berg', 'Pau Ribas', 'Lena Vogel', 'Hugo Morel', 'Clara Soler', 'Ivan Novak'];
      var OH = ['Runs a bakery in Gràcia', 'Just back from Japan', 'Plays padel every Sunday', 'Cousin of the host', 'Works in film production', 'Training for a marathon'];
      var ev0 = new Date(tday); ev0.setDate(ev0.getDate() + 12); var evIso = ev0.toISOString().slice(0, 10);
      var lastIso = function (n) { var x = new Date(tday); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
      d.orbit = { people: ON.map(function (n, i) { var det = i === 10 || i === 11; return { id: 'demo-o' + i, name: n, groups: ['New Year lunch'], status: det ? 'Detective case' : i % 3 ? 'Know a bit' : 'Know well', keep: i < 4 ? 'Monthly' : i < 6 ? 'Every 3 months' : 'No', last: i === 0 ? lastIso(40) : i === 2 ? lastIso(5) : i === 4 ? lastIso(100) : '', next: evIso, partner: i % 4 === 1 ? ON[(i + 3) % 10] : '', hook: det ? '' : OH[i % OH.length], sure: '', think: i % 5 === 2 ? 'Moved to Girona last year' : '', want: '', ask: det ? 'How do you know the host?' : i % 4 === 0 ? 'How the new flat is going' : '', clues: det ? 'Welcomed to the group with Laura. Maybe her partner?' : '', how: '', mesh: '', page: '' }; }),
        thanks: [{ person: 'Emma Lind', occasion: 'Dinner at Emma\'s', date: lastIso(1), done: '', skip: '', draft: '' }] };
    }
    // Waiting for your OK: made-up outreach pick + one client question.
    d.approvals = { telegram: '', decisions: [{ id: 'demo-d1', title: 'Newsletter: monthly or every two weeks?', note: 'Draft plan is ready. It only needs your pick.', lane: 'pleko', link: '' }, { id: 'demo-d2', title: 'New proposal template: use it from January?', note: '', lane: 'Clients', link: '' }], questions: [{ id: 'demo-q1', subject: '¿Cuándo empezamos la segunda fase?', at: new Date(Date.now() - 42 * 60000).toISOString() }],
      outreach: [{ id: 0, person: 'Nadia Costa', channel: 'WhatsApp', why: 'You talked in October and she asked about automating her invoices. Nothing since.', draft: '¡Hola Nadia! Me acordé de lo que me contaste de las facturas. ¿Te apetece un café en enero y lo vemos con calma? Un abrazo.', on: '' }] };
    d.mail = null; d.demo = true;
    return d;
  }
  function demoChat(b) {
    if (b.quick === 'trends') {
      var N = b.range === '6m' ? 26 : 8, wk = [], now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 7 * (N - 1));
      for (var i = 0; i < N; i++) { var w = new Date(mon); w.setDate(mon.getDate() + 7 * i); wk.push(w.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })); }
      var wave = function (base, amp, ph) { return wk.map(function (_, i) { var v = base + 0.9 * i / Math.max(N - 1, 1) + amp * Math.sin(i / 1.7 + ph); return Math.round(Math.min(4.8, Math.max(1.5, v)) * 10) / 10; }); };
      var days = []; var st = new Date(now); st.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 28);
      for (var j = 0; j < 35; j++) { var dd = new Date(st); dd.setDate(st.getDate() + j); var fut = dd > now; days.push({ d: dd.toISOString().slice(0, 10), label: dd.toDateString(), mood: fut || j % 6 === 5 ? null : [4, 3, 4, 5, 3, 4, 2, 4, 5, 4, 3, 5][j % 12], future: fut }); }
      return { status: 200, body: { chart: { title: 'How you have been', intro: 'Weekly averages, 1 to 5. Demo data.', range: N === 26 ? '6m' : '8w', ranges: [['8w', '8 weeks'], ['6m', '6 months']], weeks: wk, min: 1, max: 5,
        series: [{ name: 'Mood', values: wave(3.1, 0.35, 0) }, { name: 'Body', values: wave(2.9, 0.4, 1) }, { name: 'Mind', values: wave(3.1, 0.3, 2) }, { name: 'Work', values: wave(3.3, 0.35, 3) }, { name: 'Connection', values: wave(2.9, 0.4, 4) }],
        month: { title: 'Mood, day by day', intro: 'Last 5 weeks. Darker = better day. Demo data.', days: days, low: 'rough', high: 'great', dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        lifts: { title: 'What goes with better days', intro: 'Average mood with and without. Demo data.', aLabel: 'with', bLabel: 'without', items: [{ label: 'Days you moved', a: 3.9, b: 2.8 }, { label: 'Days you talked to someone', a: 3.7, b: 3 }, { label: 'Days mostly building', a: 3.5, b: 3.2 }] } } } };
    }
    if (b.quick === 'asks' || b.ask) return { status: 200, body: { asks: { title: 'Asks this week', line: '4 of 5', count: 4, goal: 5, intro: 'An ask is any message or outreach you send, whatever the answer. The reply does not change the count.', button: 'Log an ask', placeholder: 'Who did you ask?', channels: ['WhatsApp', 'Email', 'LinkedIn', 'Call', 'In person', 'Other'], save: 'Log it', cancel: 'Cancel', replies: ['None yet', 'Yes', 'No', 'Not now'], empty: 'No asks yet.', todoTitle: 'Follow-ups to send', sentButton: 'Sent',
      todo: [{ id: 'demo-t1', who: 'Nadia Costa', due: 'Thu', note: 'Liked the proposal, send the next step' }],
      items: [{ id: 'demo-a0', who: 'Laura Martín', channel: 'Call', day: 'Wed', reply: 'Yes' }, { id: 'demo-a1', who: 'Marco Rossi', channel: 'Email', day: 'Tue', reply: 'Yes' }, { id: 'demo-a2', who: 'Emma Lind', channel: 'WhatsApp', day: 'Mon', reply: 'Yes' }, { id: 'demo-a3', who: 'Tom Becker', channel: 'LinkedIn', day: 'Mon', reply: 'None yet' }] } } };
    if (b.quick === 'outdays') return { status: 200, body: { outdays: null } };
    if (b.message || b.audio) return { status: 200, body: { ok: true, reply: 'Demo mode: the assistant is switched off.' } };
    return { status: 204, body: {} };
  }

  /* ---------- Spanish demo: long-press (or double-click) the "pleko 360" title while in demo mode ---------- */
  var ES = false; try { ES = sessionStorage.getItem('hq-lang') === 'es'; } catch (e) {}
  function esToggle() {
    if (!DEMO) return;
    ES = !ES; try { sessionStorage.setItem('hq-lang', ES ? 'es' : 'en'); } catch (e) {}
    if (ES) { esStart(); toast('Demo en español.'); } else { esStop(); location.reload(); }
  }
  var ES_EXACT = {
    'Language coach': 'Coach de idiomas', 'cards waiting': 'tarjetas esperando', 'due for review': 'para repasar', 'right today': 'bien hoy', 'Done for today.': 'Hecho por hoy.', 'About 3 minutes.': 'Unos 3 minutos.', 'Open the coach →': 'Abrir el coach →',
    'Overview': 'Resumen', 'Your call': 'Tú decides', 'Open it ↗': 'Abrir ↗', 'Decided ✓': 'Decidido ✓', 'Not today': 'Hoy no', 'Decided. One less open loop.': 'Decidido. Un tema menos abierto.', 'Newsletter: monthly or every two weeks?': 'Boletín: ¿mensual o cada dos semanas?', 'Draft plan is ready. It only needs your pick.': 'El plan está listo. Solo falta tu elección.', 'New proposal template: use it from January?': 'Nueva plantilla de propuesta: ¿usarla desde enero?', 'Waiting for your OK': 'Espera tu OK', 'Copy draft': 'Copiar borrador', 'I sent it ✓': 'Lo envié ✓', 'Not now': 'Ahora no', 'Back in a week': 'Vuelve en una semana', 'Skip 30 days': 'Saltar 30 días', 'Outreach agent': 'Agente de contactos', 'Question desk': 'Mesa de preguntas', 'Review in Telegram ↗': 'Revisar en Telegram ↗', 'Nothing goes to the client until you choose in Telegram.': 'Nada llega al cliente hasta que eliges en Telegram.', 'A client question waits for you': 'Una pregunta de cliente te espera', 'Logged in your asks. Nice.': 'Apuntado en tus contactos. Bien.', 'Okay, back in a week.': 'Vale, vuelve en una semana.', 'Skipped for 30 days.': 'Saltado 30 días.', 'Draft copied. Send it, then tap I sent it.': 'Borrador copiado. Envíalo y toca Lo envié.', 'You talked in October and she asked about automating her invoices. Nothing since.': 'Hablasteis en octubre y preguntó por automatizar sus facturas. Nada desde entonces.', 'Tasks': 'Tareas', 'Clients': 'Clientes', 'Me': 'Yo', 'Calendar': 'Calendario', 'Resources': 'Recursos', 'Today': 'Hoy', 'Tomorrow': 'Mañana',
    'Day closed': 'Día cerrado', 'Enough for today.': 'Suficiente por hoy.', 'Evening check-in': 'Repaso de la noche', 'Show it now': 'Verlo ahora', 'Fresh start': 'Empezar de cero', 'Fresh start:': 'Empezar de cero:', 'Done already': 'Ya está hecho', 'Off my list': 'Fuera de mi lista', 'Keep': 'Dejar igual', 'Stop': 'Parar', 'Okay. Nothing changed.': 'Vale. No ha cambiado nada.', 'Fresh start done. An old date now means one late thing again.': 'Listo. Una fecha antigua vuelve a significar una sola cosa atrasada.',
    'Friday review': 'Repaso del viernes', 'Afternoon ask': 'Contacto de la tarde', 'Look back at the week, then pick from the parking lot.': 'Repasa la semana y luego elige de las ideas aparcadas.', 'Send one ask before you close the day.': 'Envía un contacto antes de cerrar el día.', 'Open the parking lot ↗': 'Abrir ideas aparcadas ↗', 'Open the plan': 'Abrir el plan', 'Reviewed ✓': 'Repasado ✓', 'Sent ✓': 'Enviado ✓', 'Pick who →': 'Elegir a quién →', 'Show my step': 'Ver mi paso', 'Week reviewed. Enjoy the weekend.': 'Semana repasada. Buen fin de semana.', 'Sent. That counts, whatever they say.': 'Enviado. Cuenta, digan lo que digan.',
    '1 month': '1 mes', '6 months': '6 meses', '12 months': '12 meses', 'One weigh-in in this period so far. The line starts with the second.': 'Un pesaje en este periodo por ahora. La línea empieza con el segundo.', 'No weigh-ins in this period yet.': 'Aún no hay pesajes en este periodo.',
    'Suggestion': 'Sugerencia', 'Keep as a step': 'Guardar como paso', 'Bin it': 'Descartar', 'Show another': 'Ver otra', 'Kept. It is on your plan now.': 'Guardada. Ya está en tu plan.', 'Binned. Nothing else to do.': 'Descartada. Nada más que hacer.', 'Send the case study to two warm contacts': 'Enviar caso de cliente a dos contactos', 'Block one morning for the new offer page': 'Reservar una mañana para la página nueva', 'Both asked about results last month.': 'Los dos preguntaron por resultados el mes pasado.',
    'Weight and workouts': 'Peso y entrenos', 'Workout heart rate': 'Pulso en los entrenos', 'weigh-ins this week': 'pesajes esta semana', 'kg goal reached': 'kg, objetivo alcanzado', 'No weigh-ins yet. Step on the scale first thing tomorrow, before breakfast.': 'Aún no hay pesajes. Súbete a la báscula mañana al levantarte, antes de desayunar.', 'Compare like with like: first thing in the morning, before breakfast.': 'Para comparar bien: al levantarte, antes de desayunar.', 'Weigh-in:': 'Pesaje:', 'average': 'de media', 'top': 'máximo', 'no heart rate': 'sin pulso', 'Strength': 'Fuerza',
    'Nudge:': 'Empujón:', 'Next up:': 'Ahora:', 'Check in:': 'Seguimiento:', 'Outreach:': 'Contactos:', 'Calendar:': 'Agenda:',
    'First 5 minutes only.': 'Solo los primeros 5 minutos.', 'All tasks →': 'Todas las tareas →', 'Done ✓': 'Hechas ✓', 'See done ↓': 'Ver hechas ↓', 'Undo': 'Deshacer', 'Email': 'Correo', 'Drafts': 'Borradores', 'Live status': 'Estado en vivo', 'Household bills': 'Facturas de casa', 'Electricity': 'Luz', 'Water': 'Agua', 'Monthly cost': 'Coste mensual', '12 months': '12 meses', '24 months': '24 meses', '36 months': '36 meses', 'All bills': 'Todas las facturas', 'Discount': 'Descuento', 'Add a comment': 'Añadir comentario', 'Add a comment ✎': 'Añadir comentario ✎', 'Edit comment': 'Editar comentario', 'has a comment': 'con comentario', 'Comment saved.': 'Comentario guardado.', 'Save': 'Guardar', 'One line: why it went up or down?': 'Una línea: ¿por qué subió o bajó?', 'Comment on this bill': 'Comentario de esta factura', 'Water comes every 2 months, so each bill is spread over the months it covers. Hover a bar for the total and comments.': 'El agua llega cada 2 meses, así que cada factura se reparte entre los meses que cubre. Pasa el ratón por una barra para ver el total y los comentarios.', 'Heating on more': 'Más calefacción', 'Away for two weeks': 'Fuera dos semanas', 'New fridge': 'Nevera nueva', 'City Water': 'Agua Ciudad', 'Bright Power': 'Luz Brillante', 'pleko systems': 'Sistemas de pleko', 'Other websites': 'Otras webs', 'Open Uptime Kuma ↗': 'Abrir Uptime Kuma ↗', 'No live data right now. Uptime Kuma could not be reached.': 'Sin datos en vivo ahora. No se pudo conectar con Uptime Kuma.', 'All systems up': 'Todo en marcha', 'Something is down': 'Algo está caído', 'Something is pending': 'Algo está pendiente', 'No live data': 'Sin datos en vivo', 'up': 'en marcha', 'down': 'caído', 'pending': 'pendiente', 'maintenance': 'mantenimiento', 'Website': 'Web', 'Website EN': 'Web EN', 'Dashboard': 'Panel', 'Client app': 'App de clientes', 'Automations': 'Automatizaciones', 'Database': 'Base de datos', 'Chat bridge': 'Puente de chat', 'Personal site': 'Web personal', 'Undone. Back on your list.': 'Deshecho. Vuelve a tu lista.', 'All done here. Nice.': 'Todo hecho aquí. Bien.', 'Mark done ✓': 'Marcar hecha ✓', 'Demo data': 'Datos de demo', 'Sign out': 'Cerrar sesión', 'Payments': 'Cobros', 'Overdue': 'Vencidas', 'Coming due': 'Por vencer', 'made this month': 'facturado este mes', 'this quarter': 'este trimestre', 'this year': 'este año', 'still owed': 'pendiente de cobro', 'collected this year': 'cobrado este año', 'Made = invoiced before IVA, by issue date.': 'Facturado = base sin IVA, por fecha de emisión.', 'Hacienda pot →': 'Hucha de Hacienda →', 'Hacienda pot': 'Hucha de Hacienda', 'How much to keep aside for taxes': 'Cuánto apartar para impuestos', '← Clients': '← Clientes', 'Nothing waiting to be paid.': 'Nada pendiente de cobro.', 'no due date': 'sin vencimiento', 'keep aside': 'apartar', 'IVA charged (model 303)': 'IVA repercutido (modelo 303)', 'IRPF set-aside (model 130)': 'IRPF a apartar (modelo 130)', 'No invoice data yet. It appears after the daily Holded sync.': 'Aún no hay facturas. Aparecen tras la sincronización diaria con Holded.', 'Money from your invoices that is not yours to spend: IVA you charged, plus income tax (IRPF) to set aside. Estimate before expenses, not tax advice.': 'Dinero de tus facturas que no es tuyo para gastar: el IVA cobrado y el IRPF a apartar. Estimación antes de gastos, no es asesoría fiscal.', 'Expenses with IVA lower the 303, and expenses lower the 130 too, so the real bill is usually smaller. Check the numbers in Holded before you file.': 'Los gastos con IVA bajan el 303 y los gastos también bajan el 130, así que lo real suele ser menos. Revisa las cifras en Holded antes de presentar.', 'Sunny Bakery': 'Panadería Sol', 'Studio North': 'Estudio Norte', 'Green Desk': 'Mesa Verde',
    'Evening check-in opens at 20:30.': 'El repaso de la noche se abre a las 20:30.', 'Who\'s who': 'Quién es quién', 'Flashcards': 'Tarjetas', 'Quiz me': 'Ponme a prueba', 'Tap to see what you know': 'Toca para ver lo que sabes', 'Partner': 'Pareja', 'Memory hook': 'Para recordar', 'Sure': 'Seguro', 'Think so (confirm)': 'Creo que sí (confirmar)', 'Ask next time': 'Preguntar la próxima vez', 'How I know them': 'De qué lo conozco', 'Nothing noted yet. Add a memory hook in Notion.': 'Aún no hay nada. Añade algo para recordar en Notion.', 'Open in Notion ↗': 'Abrir en Notion ↗', 'Who is this?': '¿Quién es?', 'Next question': 'Siguiente pregunta', 'Add a memory hook to at least 2 people in Notion and the quiz switches on.': 'Añade algo para recordar a al menos 2 personas en Notion y se activa el test.', 'Keep in touch': 'Mantener el contacto', 'A quick message is enough. Tap "We talked" after.': 'Basta un mensaje rápido. Luego toca «Hablamos».', 'Everyone is up to date. Nice.': 'Al día con todos. Bien.', 'We talked': 'Hablamos', 'Monthly': 'Cada mes', 'Every 3 months': 'Cada 3 meses', 'Show fewer': 'Ver menos', 'Thank-yous to send': 'Agradecimientos por enviar', '✍ Drafts': '✍ Borradores', 'Write it with help': 'Escribirlo con ayuda', 'Done, I sent it': 'Hecho, lo envié', 'No need': 'No hace falta', 'Lovely. Marked as sent.': 'Genial. Marcado como enviado.', 'Okay, no reminder for this one.': 'Vale, sin recordatorio para este.', '🔎 Detective': '🔎 Detective', 'People you can\'t place yet. Clues so far, and what to ask.': 'Gente que aún no ubicas. Pistas hasta ahora y qué preguntar.', 'Orbit': 'Órbita', 'Your people: names, staying in touch, thank-yous.': 'Tu gente: nombres, mantener el contacto, agradecimientos.', 'Open in Mesh': 'Abrir en Mesh', 'Know well': 'Lo conozco bien', 'Know a bit': 'Lo conozco un poco', 'Detective case': 'Caso detective', 'Want to know': 'Quiero conocerle', 'Show the name side': 'Ver el nombre', 'Previous person': 'Persona anterior', 'Next person': 'Persona siguiente', 'Runs a bakery in Gràcia': 'Tiene una panadería en Gràcia', 'Just back from Japan': 'Acaba de volver de Japón', 'Plays padel every Sunday': 'Juega a pádel cada domingo', 'Cousin of the host': 'Primo del anfitrión', 'Works in film production': 'Trabaja en producción de cine', 'Training for a marathon': 'Entrena para un maratón', 'Moved to Girona last year': 'Se mudó a Girona el año pasado', 'Welcomed to the group with Laura. Maybe her partner?': 'Entró al grupo con Laura. ¿Quizá su pareja?', 'Dinner at Emma\'s': 'Cena en casa de Emma', 'New Year lunch': 'Comida de Año Nuevo',
    'What needs me?': '¿Qué me necesita?', 'Email to-dos': 'Pendientes de email', 'Send': 'Enviar', 'Focus →': 'Enfoque →', 'Open →': 'Abrir →',
    'Lane complete. Go and stretch.': 'Carril completo. Levántate y estira.', 'Week done. That counts for the streak.': 'Semana hecha. Cuenta para la racha.',
    'overdue': 'vencidas', 'this week': 'esta semana', 'days opened': 'días abiertos', 'whole plan': 'plan completo', 'parked ideas': 'ideas aparcadas', 'Key dates': 'Fechas clave', 'Open in Notion': 'Abrir en Notion',
    'pleko development': 'Desarrollo de pleko', 'pleko development ↗': 'Desarrollo de pleko ↗', 'Clients and growth': 'Clientes y crecimiento', 'Clients ↗': 'Clientes ↗',
    'Make it safe to take a client': 'Listo para aceptar clientes', 'Proof is the real gap': 'Lo que falta son casos reales', 'Personal Stuff ↗': 'Cosas personales ↗',
    'Wait for the client\'s feedback': 'Esperar respuesta del cliente', 'Check the app review status': 'Revisar estado de la app',
    'Project deadline': 'Entrega del proyecto', 'Quarterly taxes': 'Impuestos trimestrales', 'Workshop day': 'Día de taller', 'Plan review': 'Repaso del plan',
    'Client call': 'Llamada con cliente', 'Focus block': 'Bloque de concentración', 'Gym': 'Gimnasio', 'Team sync': 'Reunión de equipo', 'Workshop': 'Taller', 'Coffee with a lead': 'Café con posible cliente', 'Admin hour': 'Hora de administración',
    'Write the welcome email sequence': 'Escribir secuencia de emails de bienvenida', 'Set up invoice reading automation': 'Montar lectura automática de facturas', 'Record a 2-minute product demo': 'Grabar demo de 2 minutos', 'Publish a case study': 'Publicar caso de cliente', 'Tidy the CRM pipeline': 'Ordenar embudo del CRM', 'Test the booking chatbot': 'Probar chatbot de reservas', 'Plan next month\'s content': 'Planificar contenido del mes', 'Review website analytics': 'Revisar analítica web', 'Draft the onboarding checklist': 'Preparar checklist de bienvenida', 'Automate weekly reports': 'Automatizar informes semanales', 'Update service pricing page': 'Actualizar página de tarifas', 'Back up all workflows': 'Copia de seguridad de flujos',
    'Send proposal to Acme Studio': 'Enviar propuesta a Acme Studio', 'Deliver the chatbot to Bloom Café': 'Entregar chatbot a Bloom Café', 'Invoice Nordic Dental': 'Facturar a Nordic Dental', 'Onboarding call with Casa Verde': 'Llamada de bienvenida con Casa Verde', 'Review results with Acme Studio': 'Revisar resultados con Acme Studio', 'Send case study draft to Olive & Co': 'Enviar borrador del caso a Olive & Co', 'Renew retainer with Studio Lumen': 'Renovar cuota con Studio Lumen', 'Clients by month': 'Clientes por mes', 'Booked up until mid-January. New projects start from 18 Jan.': 'Agenda completa hasta mediados de enero. Nuevos proyectos a partir del 18 de enero.', 'Kick-off call with Bloom Café': 'Llamada de arranque con Bloom Café', 'Follow up with Nordic Dental': 'Seguimiento con Nordic Dental', 'Contract template for new clients': 'Plantilla de contrato para clientes', 'Monthly report for Olive & Co': 'Informe mensual para Olive & Co', 'Workshop prep for Studio Lumen': 'Preparar taller de Studio Lumen',
    'Book a haircut': 'Pedir cita en la peluquería', 'Pay the electricity bill': 'Pagar factura de la luz', 'Buy a birthday present': 'Comprar regalo de cumpleaños', 'Sort the receipts folder': 'Ordenar carpeta de tickets', 'Call the landlord': 'Llamar al casero', 'Clean out the inbox': 'Vaciar bandeja de entrada',
    'Coming up': 'Próximamente', 'Plan': 'Plan', 'People': 'Personas', 'More': 'Más', 'Tools': 'Herramientas', 'Money': 'Dinero', 'All': 'Todo', 'Now': 'Ahora', 'Then today': 'Después, hoy', 'Needs you': 'Te necesita', 'Security notices': 'Avisos de seguridad', 'Got it, hide these': 'Entendido, ocultar', 'Hidden until a new one arrives.': 'Oculto hasta que llegue uno nuevo.', 'Security notice': 'Aviso de seguridad', 'Open in Gmail ↗': 'Abrir en Gmail ↗', 'After that:': 'Después:', 'Waiting on them:': 'Esperando respuesta:', 'Ask:': 'Contacto:', 'Birthday:': 'Cumpleaños:', 'Start ↗': 'Empezar ↗', 'Plan →': 'Plan →', 'This week': 'Esta semana', 'Ask or tell pleko': 'Pregunta o dile a pleko', 'Email ↗': 'Correo ↗', 'Drafts ↗': 'Borradores ↗', 'Okay. Here is the next one.': 'Vale. Aquí va el siguiente.', 'Five minutes in. Keep going, or tick it.': 'Cinco minutos hechos. Sigue, o márcalo.', 'Open Clients →': 'Abrir Clientes →', 'Open Tools →': 'Abrir Herramientas →', 'Open People →': 'Abrir Personas →', 'Sort them in chat': 'Ordenarlas en el chat', 'Client question': 'Pregunta de cliente', 'Nobody to show yet.': 'Aún no hay nadie.', 'Loading pleko 360…': 'Cargando pleko 360…', 'No connection to pleko 360.': 'Sin conexión con pleko 360.', 'Waiting on someone': 'Esperando a alguien', 'No date yet': 'Sin fecha', 'Home': 'Casa', 'All tasks': 'Todas las tareas', 'See all tasks': 'Ver todas las tareas', 'Move up': 'Subir', 'Move down': 'Bajar',
    'Asks this week': 'Peticiones esta semana', 'An ask is any message or outreach you send, whatever the answer. The reply does not change the count.': 'Una petición es cualquier mensaje o contacto que envías, sea cual sea la respuesta. La respuesta no cambia el recuento.',
    'Log an ask': 'Apuntar una petición', 'Follow-ups to send': 'Seguimientos por enviar', 'Sent': 'Enviado', 'None yet': 'Aún nada', 'Yes': 'Sí', 'Call': 'Llamada', 'In person': 'En persona', 'Other': 'Otro', 'Who did you ask?': '¿A quién se lo pediste?', 'Log it': 'Apuntar', 'Cancel': 'Cancelar', 'No asks yet.': 'Aún no hay peticiones.',
    'Liked the proposal, send the next step': 'Le gustó la propuesta, envía el siguiente paso',
    'Leads from pleko.es': 'Leads de pleko.es', 'this month': 'este mes', 'not contacted yet': 'sin contactar', 'follow-ups due': 'seguimientos pendientes', 'Top source this month: website.': 'Origen principal este mes: la web.',
    'Client Journey': 'Recorrido del cliente', 'talking': 'en conversación', 'proposals out': 'propuestas enviadas', 'active projects': 'proyectos activos', 'on Acompañamiento': 'en Acompañamiento',
    'Mood and trends over time →': 'Ánimo y tendencias en el tiempo →', 'Birthdays, next 3 weeks': 'Cumpleaños, próximas 3 semanas', 'Gym: last 8 weeks': 'Gimnasio: últimas 8 semanas', 'weeks in a row': 'semanas seguidas', 'week in a row': 'semana seguida', 'best streak': 'mejor racha', 'weeks on target': 'semanas en objetivo',
    'Remind me on the day': 'Avísame ese día', 'Ignore from now on': 'Ignorar a partir de ahora', 'Write': 'Escribir',
    'How you have been': 'Cómo has estado', '8 weeks': '8 semanas', '6 months': '6 meses', 'Weekly averages, 1 to 5. Demo data.': 'Medias semanales, de 1 a 5. Datos de demo.',
    'Mood, day by day': 'Ánimo, día a día', 'Last 5 weeks. Darker = better day. Demo data.': 'Últimas 5 semanas. Más oscuro = mejor día. Datos de demo.', 'rough': 'flojo', 'great': 'genial',
    'What goes with better days': 'Qué acompaña a los días buenos', 'Average mood with and without. Demo data.': 'Ánimo medio con y sin. Datos de demo.', 'Days you moved': 'Días que te moviste', 'Days you talked to someone': 'Días que hablaste con alguien', 'Days mostly building': 'Días sobre todo construyendo',
    'Next 3 weeks': 'Próximas 3 semanas', 'All day': 'Todo el día', 'From your pleko.es Google Calendar. Tap an event to open it in Google.': 'De tu Google Calendar de pleko.es. Toca un evento para abrirlo en Google.',
    'Build': 'Construir', 'Money at a glance (monthly, from My Expenses)': 'Dinero de un vistazo (mensual, de Mis Gastos)', 'Income by month (€).': 'Ingresos por mes (€).', 'Show amounts': 'Mostrar importes', 'Hide amounts': 'Ocultar importes',
    'This month': 'Este mes', 'Last month': 'Mes pasado', 'Monthly average': 'Media mensual', 'Income': 'Ingresos', 'Expenses': 'Gastos', 'Left over': 'Ahorro', 'Needs a look': 'Hay que mirarlo', 'Check this week': 'Revisar esta semana',
    'Demo mode: changes are not saved.': 'Modo demo: los cambios no se guardan.', 'Demo mode: the assistant is switched off.': 'Modo demo: el asistente está apagado.', 'Demo mode on. Names are made up and nothing is saved.': 'Modo demo activado. Los nombres son inventados y no se guarda nada.',
    'pleko 360 sections': 'Secciones de pleko 360', 'Record a voice note': 'Grabar una nota de voz', 'Done': 'Hecho', 'pleko 360 chat': 'Chat de pleko 360', 'Close chat': 'Cerrar chat', 'Ask anything…': 'Pregunta lo que quieras…', 'Message': 'Mensaje', 'Quick actions': 'Acciones rápidas', 'Every step in this lane is done.': 'Todos los pasos de este carril están hechos.'
  };
  var ES_RX = [
    [/^Coming back most often: /, 'Lo que más vuelve: '],
    [/^(\d+) notices? this week, nothing to do unless it was not you$/, function (m, n) { return n + (n === '1' ? ' aviso' : ' avisos') + ' esta semana, nada que hacer salvo que no fueras tú'; }], [/^(\d+) suggestions?$/, function (m, n) { return n + (n === '1' ? ' sugerencia' : ' sugerencias'); }], [/^From (.+)$/, 'De $1'],
    [/^kg to your goal of (\d+)$/, 'kg hasta tu objetivo de $1'], [/^Scale first, before breakfast\. \((\d+)\/(\d+) this week\) →$/, 'Primero la báscula, antes de desayunar. ($1/$2 esta semana) →'], [/^Goal (\d+)$/, 'Objetivo $1'], [/^Ideal (\d+)$/, 'Ideal $1'], [/^Good range (\d+) to (\d+)$/, 'Buen rango $1 a $2'], [/^in your good range, (\d+) to (\d+)$/, 'en tu buen rango, $1 a $2'], [/^kg to your ideal of (\d+)$/, 'kg hasta tu ideal de $1'],
    [/^(\d+) steps have an old date\. Sort them in a minute →$/, '$1 pasos tienen una fecha antigua. Ordénalos en un minuto →'],
    [/^Next up when you are back: (.+)$/, 'Lo siguiente cuando vuelvas: $1'],
    [/^(\d+) invoices? waiting to be paid(?:, (\d+) overdue)?\.(?: From Holded, synced (.+)\.)?$/, function (m, n, o, d) { return n + (n === '1' ? ' factura pendiente de cobro' : ' facturas pendientes de cobro') + (o ? ', ' + o + (o === '1' ? ' vencida.' : ' vencidas.') : '.') + (d ? ' Desde Holded, sincronizado ' + d + '.' : ''); }],
    [/^Nothing waiting to be paid\. From Holded, synced (.+)\.$/, 'Nada pendiente de cobro. Desde Holded, sincronizado $1.'],
    [/^(\d+) invoices? overdue$/, function (m, n) { return n + (n === '1' ? ' factura vencida' : ' facturas vencidas'); }],
    [/^(\d+) days? late$/, function (m, n) { return n + (n === '1' ? ' día de retraso' : ' días de retraso'); }],
    [/^due (.+)$/, 'vence $1'],
    [/^(\d{4} Q\d) · pay by (.+) \((?:in (\d+) days?|today)\)$/, function (m, q, d, n) { return q.replace('Q', 'T') + ' · pagar antes del ' + d + (n ? ' (en ' + n + (n === '1' ? ' día)' : ' días)') : ' (hoy)'); }],
    [/^(\d+) invoices?, (.+) before IVA\. IRPF = 20% of that minus the (.+) your clients already withheld\.$/, function (m, n, b, r) { return n + (n === '1' ? ' factura, ' : ' facturas, ') + b + ' sin IVA. IRPF = 20% de eso menos los ' + r + ' que tus clientes ya retuvieron.'; }],
    [/^✓ (\d+) done →$/, '✓ $1 hechas →'],
    [/^(Monthly|Every 3 months) · (?:last (.+)|no date yet)$/, function (m, k, d) { return (k === 'Monthly' ? 'Cada mes' : 'Cada 3 meses') + ' · ' + (d ? 'último ' + d : 'sin fecha aún'); }],
    [/^Yes! (\d+) of (\d+) so far\.$/, '¡Sí! $1 de $2 hasta ahora.'], [/^It was (.+)\. (\d+) of (\d+) so far\.$/, 'Era $1. $2 de $3 hasta ahora.'],
    [/^Next: (.+) in (\d+) days\.$/, 'Siguiente: $1 en $2 días.'], [/^Next: (.+) tomorrow\.$/, 'Siguiente: $1 mañana.'],
    [/^Saved\. Next nudge for (.+) in (a month|3 months)\.$/, function (m, n, t) { return 'Guardado. Próximo aviso para ' + n + (t === 'a month' ? ' en un mes.' : ' en 3 meses.'); }],
    [/^(We talked|Done, I sent it|No need|Write it with help|Open in Notion|Open in Mesh|Show what I know about|Open): /, function (m, a) { return ({ 'We talked': 'Hablamos', 'Done, I sent it': 'Hecho, lo envié', 'No need': 'No hace falta', 'Write it with help': 'Escribirlo con ayuda', 'Open in Notion': 'Abrir en Notion', 'Open in Mesh': 'Abrir en Mesh', 'Show what I know about': 'Ver lo que sé de', 'Open': 'Abrir' })[a] + ': '; }],
    [/How do you know the host\?/, '¿De qué conoces al anfitrión?'], [/How the new flat is going/, 'Qué tal el piso nuevo'], [/^Ask: /, 'Preguntar: '], [/^New Year lunch, /, 'Comida de Año Nuevo, '], [/ (\d+) people\.$/, ' $1 personas.'], [/Dinner at Emma's/, 'Cena en casa de Emma'], [/ in Mesh$/, ' en Mesh'], [/ in Notion$/, ' en Notion'],
    [/^This week \((.+)\): all three rings closed\. Well played\.$/, 'Esta semana ($1): los tres anillos cerrados. Bien jugado.'],
    [/^This week \((.+)\): (\d) of 3 rings closed\.$/, 'Esta semana ($1): $2 de 3 anillos cerrados.'],
    [/^This week \((.+)\)$/, 'Esta semana ($1)'], [/^This week \((\d+)\)( →)?$/, 'Esta semana ($1)$2'], [/^This week: /, 'Esta semana: '],
    [/^Whole plan: (\d+) of (\d+) steps done\.$/, 'Plan completo: $1 de $2 pasos hechos.'],
    [/^(\d+) of (\d+) done in the whole plan\. /, '$1 de $2 hechos en el plan completo. '], [/^(\d+) of (\d+) done \(whole plan\)$/, '$1 de $2 hechos (plan completo)'],
    [/^(\d+) of (\d+) this week$/, '$1 de $2 esta semana'], [/^Next: /, 'Siguiente: '],
    [/^Clients: nothing due ✓$/, 'Clientes: nada pendiente ✓'], [/^(\d+) in your inbox$/, '$1 en tu bandeja'],
    [/^🎂 (.+) today$/, '🎂 Hoy cumple $1'], [/^🎂 (.+) tomorrow$/, '🎂 Mañana cumple $1'], [/^(.+)'s birthday$/, 'Cumpleaños de $1'], [/^(.+): opens, last 7 days$/, '$1: aperturas, últimos 7 días'], [/^Tabs opened: (.+)$/, 'Pestañas abiertas: $1'], [/^(.+): (\d+) opens?$/, '$1: $2 aperturas'], [/^First 5 minutes: (\d+:\d+)$/, 'Primeros 5 minutos: $1'], [/^Ask pleko: (.+)$/, 'Pregunta a pleko: $1'], [/^Message to (.+)$/, 'Mensaje para $1'], [/^(\d+) of 3 rings closed · (\d+) of (\d+) steps done$/, '$1 de 3 anillos cerrados · $2 de $3 pasos hechos'], [/^(\d+) calls to make$/, '$1 decisiones'], [/^(\d+) notes? to sort$/, '$1 notas por ordenar'], [/^(\d+) thank-yous?$/, '$1 agradecimientos'], [/^(\d+) invoices? overdue$/, '$1 facturas vencidas'],
    [/\(in (\d+) days?\)/, '(en $1 días)'], [/^in (\d+) days?$/, 'en $1 días'], [/\(today\)/, '(hoy)'], [/\(tomorrow\)/, '(mañana)'],
    [/^Send 1 ask today: a follow-up, a warm contact or a Christmas catch-up\./, 'Envía 1 petición hoy: un seguimiento, un contacto cercano o una felicitación navideña.'], [/\((\d+)\/(\d+) this week\)/, '($1/$2 esta semana)'],
    [/^Gym (\d+:\d+)\./, 'Gimnasio $1.'], [/^Gym: (\d+) of (\d+)$/, 'Gimnasio: $1 de $2'], [/^Gym (\d)$/, 'Gimnasio $1'],
    [/^(\d+) weeks in a row on target\. /, '$1 semanas seguidas en objetivo. '], [/ at (\d+:\d+)/g, ' a las $1'],
    [/^On track: (\d+) left, last one due (.+)\.$/, 'Vas bien: quedan $1, el último vence el $2.'], [/^(\d+) overdue\. Start with the oldest one, 5 minutes only\.$/, '$1 vencidas. Empieza por la más antigua, solo 5 minutos.'],
    [/^(\d+) open, (\d+) done, across pleko, Clients and Home\. Tap a box to tick it, tap again to untick\. ?$/, '$1 abiertas, $2 hechas, entre pleko, Clientes y Casa. Toca una casilla para marcarla, otra vez para desmarcarla. '], [/^Show all (\d+)$/, 'Ver las $1'], [/^New bill: (.+)$/, 'Factura nueva: $1'], [/^(.+) vs previous$/, '$1 vs la anterior'], [/^(Electricity|Water) · (.+)$/, function (m, a, b) { return (a === 'Water' ? 'Agua' : 'Luz') + ' · ' + b; }], [/^All (\d+) up\. Checked when HQ loaded\.$/, 'Los $1 en marcha. Comprobado al cargar HQ.'], [/^(\d+) of (\d+) down right now\. Checked when HQ loaded\.$/, '$1 de $2 caídos ahora mismo. Comprobado al cargar HQ.'], [/^Up\. Checked when HQ loaded\.$/, 'En marcha. Comprobado al cargar HQ.'], [/^Nothing down\. (\d+) of (\d+) up\. Checked when HQ loaded\.$/, 'Nada caído. $1 de $2 en marcha. Comprobado al cargar HQ.'],
    [/^Coming up \((\d+)\)/, 'Próximamente ($1)'], [/^Waiting on someone \((\d+)\)/, 'Esperando a alguien ($1)'], [/^No date yet \((\d+)\)/, 'Sin fecha ($1)'], [/^Done \((\d+)\)/, 'Hechas ($1)'], [/^Overdue \((\d+)\)/, 'Vencidas ($1)'],
    [/^Move (up|down): /, function (m, d) { return d === 'up' ? 'Subir: ' : 'Bajar: '; }], [/^Mark done: /, 'Marcar hecho: '], [/^Remind me on the day: /, 'Avísame ese día: '], [/^Ignore (.+) from now on$/, 'Ignorar a $1 a partir de ahora'],
    [/^Parking lot: (\d+) ideas waiting for Friday\.$/, 'Aparcadas: $1 ideas esperando al viernes.'],
    [/^Home \((\d+) to do\)$/, 'Casa ($1 pendientes)'], [/^(\d+) done\. Nice\. Hide old ones in Notion by unticking Show\.$/, '$1 hechas. Bien. Oculta las antiguas en Notion desmarcando Show.'],
    [/^Full colour = a week on target \((\d+) or more\)\.$/, 'Color pleno = semana en objetivo ($1 o más).'], [/^Week of (.+): (\d+) of (\d+)$/, 'Semana del $1: $2 de $3'],
    [/^(Mood|Body|Mind|Work|Connection)\b/, function (m) { return { Mood: 'Ánimo', Body: 'Cuerpo', Mind: 'Mente', Work: 'Trabajo', Connection: 'Conexión' }[m]; }], [/, week of /, ', semana del '],
    [/^with ([\d.]+)$/, 'con $1'], [/^without ([\d.]+)$/, 'sin $1'], [/^Today · /, 'Hoy · '], [/^Monthly retainers: (.+)\.$/, 'Cuotas mensuales: $1.'],
    [/^(.+) progress( this week)?$/, function (m, a, w) { return 'Progreso de ' + esText(a) + (w ? ' esta semana' : ''); }], [/^(\d+) of (\d+)$/, '$1 de $2'], [/^It's (.+)$/, '$1'],
    [/^Gym: /, 'Gimnasio: '], [/(\d+) to (\d+)/, '$1 al $2'], [/First 5 minutes only\./, 'Solo los primeros 5 minutos.'], [/Liked the proposal, send the next step/, 'Le gustó la propuesta, envía el siguiente paso'],
    [/Project deadline/, 'Entrega del proyecto'], [/Quarterly taxes/, 'Impuestos trimestrales'], [/Workshop day/, 'Día de taller'], [/Plan review/, 'Repaso del plan'],
    [/Make it safe to take a client/, 'Listo para aceptar clientes'], [/Proof is the real gap/, 'Lo que falta son casos reales'], [/\bGym\./, 'Gimnasio.'],
    [/^(Siguiente|Marcar hecho|Subir|Bajar|Avísame ese día): (.+)$/, function (m, a, x) { return a + ': ' + (ES_EXACT[x] || x); }],
    [/^Message to (.+)$/, 'Mensaje para $1'], [/^(\d+) waiting for your OK$/, '$1 esperan tu OK'], [/^(\d+) more waiting$/, '$1 más esperando'], [/^(\d+) client questions wait for you$/, '$1 preguntas de clientes te esperan'], [/^(\d+) min ago$/, 'hace $1 min'], [/^(\d+) h ago$/, 'hace $1 h'], [/^(\d+) days ago$/, 'hace $1 días'],
    [/quedan 1,/, 'queda 1,'], [/\(1 pendientes\)/, '(1 pendiente)'], [/^1 hechas\./, '1 hecha.'], [/(\d)\.(\d)\b/g, '$1,$2']
  ];
  var ES_WORDS = { Mon: 'lun', Tue: 'mar', Wed: 'mié', Thu: 'jue', Fri: 'vie', Sat: 'sáb', Sun: 'dom', Jan: 'ene', Feb: 'feb', Mar: 'mar', Apr: 'abr', May: 'may', Jun: 'jun', Jul: 'jul', Aug: 'ago', Sep: 'sept', Sept: 'sept', Oct: 'oct', Nov: 'nov', Dec: 'dic' };
  function esText(v) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(v), t = m[2];
    if (!t) return v;
    if (ES_EXACT[t]) return m[1] + ES_EXACT[t] + m[3];
    ES_RX.forEach(function (r) { t = t.replace(r[0], r[1]); });
    if (ES_EXACT[t]) t = ES_EXACT[t];
    t = t.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b/g, function (w) { return ES_WORDS[w]; });
    return m[1] + t + m[3];
  }
  var esObs = null, ES_ATTRS = ['title', 'aria-label', 'placeholder', 'data-tip'];
  function esPass() {
    if (esObs) esObs.disconnect();
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.parentElement && n.parentElement.closest('script,style')) continue; var v = esText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    document.querySelectorAll('[title],[aria-label],[placeholder],[data-tip]').forEach(function (e) { ES_ATTRS.forEach(function (a) { var v = e.getAttribute(a); if (v) { var t = esText(v); if (t !== v) e.setAttribute(a, t); } }); });
    if (esObs) esObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ES_ATTRS });
  }
  var esQueued = false;
  function esStart() {
    document.documentElement.lang = 'es';
    if (!esObs) esObs = new MutationObserver(function () { if (esQueued) return; esQueued = true; setTimeout(function () { esQueued = false; if (ES && DEMO) esPass(); }, 0); });
    esPass();
  }
  function esStop() { if (esObs) { esObs.disconnect(); esObs = null; } document.documentElement.lang = 'en'; }

  /* ---------- data ---------- */
  /* Usage counter: tab names and counts only, kept on this device until the next load sends them. */
  var useSent = null, useTab = null;
  function useRead() { try { var o = JSON.parse(localStorage.getItem('pleko-360-use') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function useNote(tab) { if (DEMO || !tab) return; var o = useRead(); o[tab] = Math.min(999, (Number(o[tab]) || 0) + 1); try { localStorage.setItem('pleko-360-use', JSON.stringify(o)); } catch (e) {} }
  function useTake() { var o = useRead(); useSent = o; return Object.keys(o).filter(function (k) { return /^[a-z]+$/.test(k) && o[k] > 0; }).slice(0, 6).map(function (k) { return k + ':' + Math.min(50, o[k]); }).join(','); }
  function useClear() { if (!useSent) return; var o = useRead(); Object.keys(useSent).forEach(function (k) { o[k] = (Number(o[k]) || 0) - useSent[k]; if (!(o[k] > 0)) delete o[k]; }); useSent = null; try { localStorage.setItem('pleko-360-use', JSON.stringify(o)); } catch (e) {} }
  function load() {
    if (!token()) { showLogin(''); return; }
    $('login').hidden = true;
    $('board').hidden = false;
    if (!data && !DEMO) { var last = lastRead(); if (last) { adopt(last); render(); } }
    if (!data) { $('app').replaceChildren(el('p', 'loading', 'Loading pleko 360…')); }
    var useQ = DEMO ? '' : useTake();
    api(URLS.data + (useQ ? '?u=' + encodeURIComponent(useQ) : ''), { method: 'GET', auth: true }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status === 200) useClear();
      if (r.status !== 200 || !r.body || !Array.isArray(r.body.steps)) { toast('Could not load pleko 360. Try again in a minute.'); return; }
      if (!DEMO) lastSave(r.body);
      adopt(DEMO ? demoize(r.body) : r.body); loadedAt = Date.now(); orbitQuiz = null; orbitFlip = false; if (DEMO && ES && !esObs) esStart();
      render(); outdLoad(null, maybeEvening); appNotes();
    }).catch(function () { toast('No connection to pleko 360.'); });
  }

  function adopt(body) {
    data = body;
    data.home = data.steps.filter(function (s) { return s.lane === 'Home'; });
    data.steps = data.steps.filter(function (s) { return s.lane !== 'Home'; });
  }

  function send(body, undo) {
    if (DEMO) { if (!send.told) { toast('Demo mode: changes are not saved.'); send.told = true; } return; }
    api(URLS.update, { auth: true, body: body }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200) { undo(); render(); toast('Not saved. Try again.'); }
    }).catch(function () { undo(); render(); toast('Not saved: no connection.'); });
  }

  /* ---------- rolling numbers (19 Dec): digits roll only when a value changes, never on first load ---------- */
  var PREV = {};
  function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function later(fn) { requestAnimationFrame(function () { requestAnimationFrame(fn); }); }
  function numEl(key, val, tag) {
    var s = String(val), was = PREV[key]; PREV[key] = s;
    var e = el(tag || 'b', 'rn');
    if (was == null || was === s || calm() || was.replace(/\d/g, '0') !== s.replace(/\d/g, '0')) { e.textContent = s; return e; }
    e.setAttribute('aria-label', s); var cols = [];
    s.split('').forEach(function (ch, i) {
      if (/\d/.test(ch)) {
        var c = el('span', 'rd'), st = el('span'); c.setAttribute('aria-hidden', 'true');
        for (var d = 0; d < 10; d++) st.append(el('span', null, String(d)));
        st.style.transform = 'translateY(' + (-was[i] * 10) + '%)'; c.append(st); e.append(c); cols.push([st, +ch]);
      } else { var r = el('span', 'rc', ch); r.setAttribute('aria-hidden', 'true'); e.append(r); }
    });
    later(function () { cols.forEach(function (x) { x[0].style.transform = 'translateY(' + (-x[1] * 10) + '%)'; }); });
    return e;
  }
  // Ring arcs and their % slide from the last value seen (same 0.4 s as the digits).
  function slideRing(key, frac, circle, c, text) {
    var was = PREV[key]; PREV[key] = frac;
    if (calm()) return;
    if (was == null) { was = 0; circle.classList.add('fx-sweep'); }
    if (was === frac) return;
    if (frac >= 1 && was < 1) circle.classList.add('fx-full');
    circle.setAttribute('stroke-dashoffset', c * (1 - was));
    later(function () { circle.setAttribute('stroke-dashoffset', c * (1 - frac)); });
    if (!text) return;
    var a = Math.round(was * 100), b = Math.round(frac * 100), t0 = 0; text.textContent = a + '%';
    requestAnimationFrame(function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 400), e = 1 - Math.pow(1 - k, 3); text.textContent = Math.round(a + (b - a) * e) + '%'; if (k < 1) requestAnimationFrame(step); });
  }

  /* ---------- drawing ---------- */
  function ring(size, frac, label, colorVar) {
    frac = isFinite(frac) ? Math.max(0, Math.min(1, frac)) : 0;
    var r = 44, c = 2 * Math.PI * r;
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('class', 'ring'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label);
    s.style.setProperty('--c', 'var(' + colorVar + ')');
    var t = document.createElementNS(SVGNS, 'circle'); t.setAttribute('class', 't'); t.setAttribute('cx', 50); t.setAttribute('cy', 50); t.setAttribute('r', r);
    var p = document.createElementNS(SVGNS, 'circle'); p.setAttribute('class', 'p'); p.setAttribute('cx', 50); p.setAttribute('cy', 50); p.setAttribute('r', r);
    p.setAttribute('transform', 'rotate(-90 50 50)'); p.setAttribute('stroke-dasharray', c); p.setAttribute('stroke-dashoffset', c * (1 - frac));
    var tx = document.createElementNS(SVGNS, 'text'); tx.setAttribute('x', 50); tx.setAttribute('y', 51); tx.setAttribute('font-size', size > 90 ? 22 : 20);
    tx.textContent = Math.round(frac * 100) + '%';
    var g = ringGrad(s, colorVar); p.setAttribute('stroke', g); p.style.stroke = g;
    slideRing('r:' + label, frac, p, c, tx);
    s.append(t, p, tx); if (frac === 0) s.append(zeroDot(r)); return s;
  }
  var GRAD_N = 0, GRAD_FROM = { '--teal': '#6CCFCB', '--navy': '#9FC0E0', '--orange': '#F2B07F' };
  function ringGrad(s, colorVar, end) {
    var id = 'rg' + (++GRAD_N), d = document.createElementNS(SVGNS, 'defs'), lg = document.createElementNS(SVGNS, 'linearGradient');
    lg.setAttribute('id', id); lg.setAttribute('x1', '0'); lg.setAttribute('y1', '0'); lg.setAttribute('x2', '1'); lg.setAttribute('y2', '1');
    [[0, GRAD_FROM[colorVar] || '#8FF6D0'], [1, end || 'var(' + colorVar + ')']].forEach(function (st) {
      var n = document.createElementNS(SVGNS, 'stop'); n.setAttribute('offset', st[0]); n.style.stopColor = st[1]; lg.append(n);
    });
    d.append(lg); s.append(d); return 'url(#' + id + ')';
  }
  function zeroDot(r) {
    var z = document.createElementNS(SVGNS, 'circle'); z.setAttribute('class', 'zero'); z.setAttribute('cx', 50); z.setAttribute('cy', 50 - r); z.setAttribute('r', 3.2); return z;
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function stepDate(s) {
    var m = /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.exec(s.when || '');
    if (!m) return null;
    var t = new Date(data.today + 'T12:00:00'), mo = MONTHS.indexOf(m[2]), y = t.getFullYear();
    if (mo - t.getMonth() < -6) y += 1; else if (mo - t.getMonth() > 6) y -= 1;
    return new Date(y, mo, +m[1], 12);
  }

  // traffic lights: time problems colour the date, other problems get a dot
  function lateness(s) {
    if (s.done) return '';
    var d = stepDate(s); if (!d) return '';
    var t = new Date(data.today + 'T12:00:00'), n = Math.round((t - d) / 864e5);
    return n > 0 ? 'late' : n === 0 ? 'due' : ''; // Alex 14 Dec: any overdue date is bright red, due today stays orange
  }
  var DOT = { 'Attention': 'amber', 'Broken': 'red', 'Parked': 'grey', 'OK': 'green' };
  function dot(status, note) {
    var c = DOT[status]; if (!c) return null;
    var i = el('i', 'tl ' + c); i.title = status + (note ? ': ' + note : ''); i.setAttribute('aria-label', i.title); i.setAttribute('role', 'img');
    return i;
  }
  function quickTag(s) {
    var m = /^quick\b[:\s·-]*(.*)$/i.exec(String(s.note || '')); if (!m) return null;
    var t = el('span', 'quick', '⚡ ' + (m[1].trim() || 'Quick')); t.title = 'Quick task'; return t;
  }
  function labelFor(s) {
    var lab = el('span', 'label'), st = el('strong', null, s.title);
    var dt = (s.status && s.status !== 'OK') ? dot(s.status, s.note) : null; if (dt) st.append(dt);
    var qt = quickTag(s); if (qt) st.append(qt);
    lab.append(st);
    if (s.when) { var lt = lateness(s), em = el('em', lt || null, s.when + (lt === 'late' ? ' · overdue' : lt === 'due' ? ' · now' : '')); lab.append(em); }
    if (dt && s.note && !qt) lab.append(el('small', 'note', s.note));
    return lab;
  }
  function weekBounds() {
    var t = new Date(data.today + 'T12:00:00'), dow = (t.getDay() + 6) % 7;
    var a = new Date(t); a.setDate(t.getDate() - dow); a.setHours(0, 0, 0, 0);
    var b = new Date(a); b.setDate(a.getDate() + 7);
    return [a, b];
  }
  // steps that count this week: dated this week, plus older ones still open
  function weekSteps(lane) {
    var wb = weekBounds();
    return data.steps.filter(function (s) {
      if (s.lane !== lane) return false;
      var d = stepDate(s); if (!d) return false;
      return (d >= wb[0] && d < wb[1]) || (d < wb[0] && !s.done);
    });
  }
  function rings(size, items, label) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('class', 'ring rings'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label);
    items.forEach(function (it, i) {
      var r = 46 - i * 7.5, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, it.frac));
      var t = document.createElementNS(SVGNS, 'circle'); t.setAttribute('class', 't'); t.setAttribute('cx', 50); t.setAttribute('cy', 50); t.setAttribute('r', r);
      t.style.setProperty('--c', 'var(' + it.color + ')');
      var p = document.createElementNS(SVGNS, 'circle'); p.setAttribute('class', 'p'); p.setAttribute('cx', 50); p.setAttribute('cy', 50); p.setAttribute('r', r);
      p.style.setProperty('--c', 'var(' + it.color + ')');
      p.setAttribute('transform', 'rotate(-90 50 50)'); p.setAttribute('stroke-dasharray', c); p.setAttribute('stroke-dashoffset', c * (1 - f));
      if (f === 0) p.setAttribute('stroke-opacity', '0'); else slideRing('rs:' + it.color, f, p, c);
      var g = ringGrad(s, it.color, it.color === '--teal' ? '#2FA3A0' : null); p.setAttribute('stroke', g); p.style.stroke = g;
      s.append(t, p);
    });
    return s;
  }

  function tick() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24');
    var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', 'M5 12.5l4.5 4.5L19 7.5'); s.append(p); return s;
  }

  function linksRow(lane, colorVar) {
    var list = data.links.filter(function (l) { return l.lane === lane; });
    if (!list.length) return null;
    var row = el('div', 'links'); row.style.setProperty('--c', 'var(' + colorVar + ')');
    list.forEach(function (l) {
      if (!/^https:\/\//.test(l.url)) return;
      var a = el('a', null, l.title + ' ↗'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a);
    });
    return row;
  }

  function fmtDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function daysTo(iso) {
    var a = new Date(data.today + 'T12:00:00'), b = new Date(iso + 'T12:00:00');
    return Math.round((b - a) / 86400000);
  }

  function stepLane(def) {
    var steps = data.steps.filter(function (s) { return s.lane === def.lane; });
    var d = steps.filter(function (s) { return s.done; }).length, n = steps.length;
    var sec = el('section', 'lane' + (n && d === n ? ' complete' : '')); sec.style.setProperty('--c', 'var(' + def.color + ')');
    var h = el('header'); h.append(ring(72, n ? d / n : 0, def.name + ' progress', def.color));
    var hd = el('div'); hd.append(el('h2', null, def.name), el('p', null, d + ' of ' + n + ' done in the whole plan. ' + def.sub));
    h.append(hd); sec.append(h);
    var ul = el('ul');
    steps.forEach(function (s) {
      var li = el('li'); var b = el('button', 'row' + (s.done ? ' on' : '')); b.type = 'button';
      b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(!!s.done));
      b.style.setProperty('--c', 'var(' + def.color + ')');
      var box = el('span', 'box'); box.append(tick());
      var lab = labelFor(s);
      b.append(box, lab);
      b.addEventListener('click', function () { fxTick(b, s); });
      li.append(b); ul.append(li);
    });
    sec.append(ul, el('div', 'done-note', 'Lane complete. Go and stretch.'));
    var lr = linksRow(def.lane, def.color); if (lr) sec.append(lr);
    return { el: sec, done: d, total: n, next: (steps.filter(function (s) { return !s.done; })[0] || {}).title };
  }

  function personalLane() {
    var habits = data.habits.filter(function (h) { return h.lane === 'Personal'; });
    var main = habits[0];
    var sec = el('section', 'lane' + (main && main.count >= main.target ? ' complete' : '')); sec.style.setProperty('--c', 'var(--orange)');
    var h = el('header');
    h.append(ring(72, main ? Math.min(main.count, main.target) / main.target : 0, 'Personal progress this week', '--orange'));
    var hd = el('div'); hd.append(el('h2', null, 'Personal'), el('p', null, 'This week (' + data.week_label + ')'));
    h.append(hd); sec.append(h);
    habits.forEach(function (hb) {
      var box = el('div', 'habit');
      box.append(el('h3', null, hb.title + ': ' + Math.min(hb.count, hb.target) + ' of ' + hb.target));
      var row = el('div', 'gymrow');
      var dots = Math.min(hb.target, 7);
      for (var k = 1; k <= dots; k++) {
        (function (k) {
          var b = el('button', 'dot', '✓'); b.type = 'button';
          b.setAttribute('aria-pressed', String(hb.count >= k)); b.setAttribute('aria-label', hb.title + ' ' + k);
          b.addEventListener('click', function () {
            var before = hb.count; hb.count = (hb.count === k) ? k - 1 : k; if (hb.count > before) hb.today = true;
            if (hb.count >= hb.target && before < hb.target) hb.streak += 1;
            if (hb.count < hb.target && before >= hb.target) hb.streak = Math.max(0, hb.streak - 1);
            render();
            send({ kind: 'habit', id: hb.id, count: hb.count }, function () { load(); });
          });
          row.append(b);
        })(k);
      }
      box.append(row, el('p', 'meta', hb.streak + ' ' + (hb.streak === 1 ? 'week' : 'weeks') + ' in a row on target.' + (hb.when ? ' ' + hb.when + '.' : '')));
      sec.append(box);
    });
    if (!habits.length) sec.append(el('p', 'meta', 'No habits yet. Add one in the pleko HQ database in Notion.'));
    sec.append(el('div', 'done-note', 'Week done. That counts for the streak.'));
    var lr = linksRow('Personal', '--orange'); if (lr) sec.append(lr);
    return { el: sec, done: main ? Math.min(main.count, main.target) : 0, total: main ? main.target : 1, next: main ? main.title + (main.when ? '. ' + main.when : '') : '' };
  }


  /* ---------- lane focus pages ---------- */
  function rowFor(s, color) {
    var b = el('button', 'row' + (s.done ? ' on' : '')); b.type = 'button';
    b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(!!s.done));
    b.style.setProperty('--c', 'var(' + color + ')');
    var box = el('span', 'box'); box.append(tick());
    var lab = labelFor(s);
    b.append(box, lab);
    b.addEventListener('click', function () { fxTick(b, s); });
    return b;
  }
  // Reorder: up/down swaps with the neighbour; n8n decides when to ask "why?" and never blocks.
  function moveButtons(s, open) {
    var i = open.indexOf(s), box = el('span', 'mv');
    [['up', '↑', 'Move up', open[i - 1]], ['down', '↓', 'Move down', open[i + 1]]].forEach(function (m) {
      var b = el('button', null, m[1]); b.type = 'button'; b.setAttribute('aria-label', m[2] + ': ' + s.title); b.title = m[2];
      if (!m[3]) b.disabled = true;
      else b.addEventListener('click', function () { move(s, m[3], m[0], m[0] === 'up' && i === 1, b.closest('li')); });
      box.append(b);
    });
    return box;
  }
  function move(s, other, dir, top, li, why) { moveMany(s, [other], dir, top, li, why); }
  // One swap per neighbour passed, in order, so a dragged task shifts the others instead of trading places.
  function moveMany(s, others, dir, top, li, why) {
    if (!others.length) { load(); return; }
    var body = { reorder: { item: s.id, other: others[0].id, dir: dir, top: !!top && others.length === 1 } };
    if (typeof why === 'string') body.reorder.why = why;
    li.classList.add('busy');
    api(URLS.chat, { auth: true, body: body }).then(function (r) {
      li.classList.remove('busy');
      var j = r.body || {};
      if (r.status === 200 && j.ask) return askWhy(j.ask, li, function (w) { moveMany(s, others, dir, top, li, w); });
      if (r.status === 200 && j.ok) { if (others.length === 1) toast(j.reply || 'Moved.'); moveMany(s, others.slice(1), dir, top, li, why); return; }
      if (r.status === 401) return showLogin('Your session ended. Sign in again.');
      toast(j.reply || 'Could not move it. Try again.'); load();
    }).catch(function () { li.classList.remove('busy'); toast('Could not reach pleko 360. Try again.'); load(); });
  }
  // Drag the ⠿ handle (mouse or finger) onto another open task in this lane.
  function dragGrip(s, open, li) {
    var g = el('span', 'grip', '⠿'); g.setAttribute('aria-hidden', 'true'); g.title = 'Drag to move';
    li.dataset.sid = s.id;
    g.addEventListener('pointerdown', function (e) {
      if (e.button) return; e.preventDefault();
      try { g.setPointerCapture(e.pointerId); } catch (x) {}
      var over = null, after = false;
      li.classList.add('dragging'); document.body.classList.add('is-dragging');
      function clear() { if (over) over.classList.remove('drop-before', 'drop-after'); }
      function onMove(ev) {
        var t = document.elementFromPoint(ev.clientX, ev.clientY); var tl = t && t.closest ? t.closest('li[data-sid]') : null;
        clear(); over = null;
        if (!tl || tl === li) return;
        var r = tl.getBoundingClientRect(); after = ev.clientY > r.top + r.height / 2;
        over = tl; tl.classList.add(after ? 'drop-after' : 'drop-before');
        if (ev.clientY < 60) window.scrollBy(0, -12); else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
      }
      function onUp() {
        g.removeEventListener('pointermove', onMove); g.removeEventListener('pointerup', onUp); g.removeEventListener('pointercancel', onCancel);
        li.classList.remove('dragging'); document.body.classList.remove('is-dragging'); clear();
        if (!over) return;
        var i = open.indexOf(s), t = -1;
        open.forEach(function (x, k) { if (x.id === over.dataset.sid) t = k; });
        if (t < 0) return;
        var j = after ? t : t - 1; if (j < i) j += 1;
        if (j === i) return;
        var others = j < i ? open.slice(j, i).reverse() : open.slice(i + 1, j + 1);
        moveMany(s, others, j < i ? 'up' : 'down', j === 0, li);
      }
      function onCancel() { over = null; onUp(); }
      g.addEventListener('pointermove', onMove); g.addEventListener('pointerup', onUp); g.addEventListener('pointercancel', onCancel);
    });
    return g;
  }
  function askWhy(a, li, go) {
    var old = li.parentNode && li.parentNode.querySelector('.why-li'); if (old) old.remove();
    var f = el('form', 'why'); var id = 'why' + Date.now();
    var q = el('label', null, String(a.question || '')); q.htmlFor = id;
    var inp = el('input'); inp.id = id; inp.maxLength = 200; inp.autocomplete = 'off'; inp.placeholder = String(a.hint || '');
    var row = el('div', 'acts');
    var g = el('button', 'go', String(a.go || 'Move it')); g.type = 'submit';
    var c = el('button', null, String(a.cancel || 'Cancel')); c.type = 'button';
    var w = el('li', 'why-li');
    c.addEventListener('click', function () { w.remove(); });
    f.addEventListener('submit', function (e) { e.preventDefault(); w.remove(); go(inp.value.trim()); });
    row.append(g, c); f.append(q, inp, row); w.append(f); li.after(w); inp.focus();
  }
  function card(title, color, cls) {
    var c = el('section', 'card' + (cls ? ' ' + cls : '')); if (color) c.style.setProperty('--c', 'var(' + color + ')');
    if (title) c.append(el('h3', null, title));
    return c;
  }
  function stat(n, label, warn) {
    var d = el('div', 'stat' + (warn ? ' warn' : '')); d.append(numEl('s:' + label, n), el('span', null, label)); return d;
  }
  function bars(items, target, color, labelFn) {
    var max = Math.max(target || 0, 1); items.forEach(function (i) { max = Math.max(max, i.count); });
    var w = el('div', 'bars'); w.style.setProperty('--c', 'var(' + color + ')');
    items.forEach(function (i, k) {
      var col = el('div', 'bar' + (target && i.count >= target ? ' hit' : '') + (k === items.length - 1 ? ' now' : ''));
      var tr = el('div', 'track'); var f = el('i'); f.style.height = Math.round(i.count / max * 100) + '%'; tr.append(f);
      var lab = el('span', null, i.label); var v = el('small', null, String(i.count));
      col.append(v, tr, lab); col.setAttribute('title', labelFn ? labelFn(i) : i.label + ': ' + i.count);
      w.append(col);
    });
    return w;
  }
  function laneDates(lane) {
    return data.dates.filter(function (d) { return d.lane === lane || d.lane === 'All' || !d.lane; });
  }
  function datesCard(lane, color) {
    var ds = laneDates(lane); if (!ds.length) return null;
    var c = card('Key dates', color); var ul = el('ul', 'dates');
    ds.slice(0, 5).forEach(function (d) {
      var n = daysTo(d.date); var li = el('li');
      li.append(el('b', null, fmtDate(d.date)), el('span', null, d.title), el('em', null, n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'));
      ul.append(li);
    });
    c.append(ul); return c;
  }

  function focusSteps(def) {
    var steps = data.steps.filter(function (s) { return s.lane === def.lane; });
    var wb = weekBounds(), today = new Date(data.today + 'T00:00:00');
    var groups = { overdue: [], week: [], later: [], undated: [], done: [] };
    steps.forEach(function (s) {
      var d = stepDate(s);
      if (s.done) groups.done.push(s);
      else if (!d) groups.undated.push(s);
      else if (d < today) groups.overdue.push(s);
      else if (d < wb[1]) groups.week.push(s);
      else groups.later.push(s);
    });
    var wrap = el('div', 'focus'); wrap.style.setProperty('--c', 'var(' + def.color + ')');
    var dn = groups.done.length, n = steps.length, left = n - dn;

    var head = card(null, def.color, 'focus-head');
    var h = el('header'); h.append(ring(96, n ? dn / n : 0, def.name + ' progress', def.color));
    var hd = el('div'); hd.append(el('h2', null, def.name), el('p', null, def.sub));
    var pace;
    if (!left) pace = 'Every step in this lane is done.';
    else if (groups.overdue.length) pace = groups.overdue.length + ' overdue. Start with the oldest one, 5 minutes only.';
    else {
      var lastD = null; steps.forEach(function (s) { var d = stepDate(s); if (!s.done && d && (!lastD || d > lastD)) lastD = d; });
      pace = 'On track: ' + left + ' left' + (lastD ? ', last one due ' + lastD.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '') + '.';
    }
    hd.append(el('p', 'pace' + (groups.overdue.length ? ' warn' : ''), pace));
    h.append(hd); head.append(h);
    var st = el('div', 'stats');
    var ws = weekSteps(def.lane), wd = ws.filter(function (s) { return s.done; }).length;
    st.append(stat(wd + '/' + ws.length, 'this week'), stat(groups.overdue.length, 'overdue', groups.overdue.length > 0), stat(dn + '/' + n, 'whole plan'));
    var pk = (data.parked_by_lane || {})[def.lane]; if (pk) st.append(stat(pk, 'parked ideas'));
    head.append(st);
    wrap.append(head);

    var open = groups.overdue.concat(groups.week, groups.later, groups.undated);
    var main = el('div', 'focus-cols');
    var left1 = el('div', 'col'); var right1 = el('div', 'col');
    [['overdue', 'Overdue', 'warn'], ['week', 'This week'], ['later', 'Coming up'], ['undated', 'No date yet'], ['done', 'Done']].forEach(function (g) {
      var list = groups[g[0]]; if (!list.length) return;
      var c = card(null, def.color, g[2] || (g[0] === 'done' ? 'muted' : ''));
      var h3 = el('h3'); var ha = el('a', 'h-link', g[1] + ' (' + list.length + ') →'); ha.href = '#tasks'; ha.title = 'See all tasks'; h3.append(ha); c.append(h3);
      if (g[0] === 'done') { left1.append(doneLink(list.length)); return; } // ticked steps leave the lane list
      var ul = el('ul'); list.forEach(function (s) { var li = el('li'); if (!s.done) li.append(dragGrip(s, open, li)); li.append(rowFor(s, def.color)); if (!s.done) li.append(moveButtons(s, open)); ul.append(li); });
      c.append(ul); left1.append(c);
    });
    if (def.lane === 'Clients') { var pc = paymentsCard(); if (pc) right1.append(pc); var ab = el('div'); right1.append(ab); asksInto(ab); clientNumbers(right1); }
    var dc = datesCard(def.lane, def.color); if (dc) right1.append(dc);
    var lr = linksRow(def.lane, def.color); if (lr) { var lc = card('Open in Notion', def.color); lc.append(lr); right1.append(lc); }
    main.append(left1, right1); wrap.append(main);
    return wrap;
  }

  function allTasksView() {
    var LC = { pleko: '--teal', Clients: '--navy', Home: '--orange' };
    var LN = { pleko: 'pleko', Clients: 'Clients', Home: 'Home' };
    var all = data.steps.concat(data.home || []);
    var wb = weekBounds(), today = new Date(data.today + 'T00:00:00');
    var groups = { overdue: [], week: [], later: [], undated: [], done: [] };
    all.forEach(function (s) {
      var d = stepDate(s);
      if (s.done) groups.done.push(s);
      else if (!d) groups.undated.push(s);
      else if (d < today) groups.overdue.push(s);
      else if (d < wb[1]) groups.week.push(s);
      else groups.later.push(s);
    });
    ['overdue', 'week', 'later'].forEach(function (k) { groups[k].sort(function (a, b) { return stepDate(a) - stepDate(b); }); });
    var wrap = el('div', 'focus tasks'); wrap.style.setProperty('--c', 'var(--teal)');
    var open = all.length - groups.done.length;
    var head = card(null, '--teal', 'focus-head');
    var hp = el('p', 'meta-l', open + ' open, ' + groups.done.length + ' done, across pleko, Clients and Home. Tap a box to tick it, tap again to untick. ');
    if (groups.done.length) { var jd = el('a', 'all-link', 'See done ↓'); jd.href = '#tasks'; jd.addEventListener('click', function (e) { e.preventDefault(); var t = $('done-list'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); hp.append(jd); }
    head.append(el('h2', null, 'Plan'), hp);
    wrap.append(head);
    function list(title, items, cls, max, id) {
      if (!items.length) return;
      var c = card(title + ' (' + items.length + ')', '--teal', cls || '');
      if (id) c.id = id;
      var ul = el('ul');
      var addRows = function (from, to) { items.slice(from, to).forEach(function (s) {
        var li = el('li'); var lane = s.lane || 'pleko';
        li.append(rowFor(s, LC[lane] || '--teal'), el('small', 'lane-tag', LN[lane] || lane));
        ul.append(li);
      }); };
      addRows(0, max || 200);
      c.append(ul);
      if (max && items.length > max) { var more = el('button', 'show-more', 'Show all ' + items.length); more.type = 'button'; more.addEventListener('click', function () { addRows(max, 500); more.remove(); }); c.append(more); }
      wrap.append(c);
    }
    list('Overdue', groups.overdue, 'warn');
    list('This week', groups.week);
    list('Coming up', groups.later);
    var ck = (data.checkins || []).filter(function (x) { return !x.done; });
    if (ck.length) {
      var cc = card('Waiting on someone (' + ck.length + ')', '--teal');
      var ul = el('ul'); ck.forEach(function (x) { var li = el('li'); var sp = el('span', 'label'); sp.append(el('strong', null, x.title)); if (x.when) sp.append(el('em', null, x.when)); li.append(sp); ul.append(li); });
      cc.append(ul); wrap.append(cc);
    }
    list('No date yet', groups.undated);
    list('Done', groups.done.slice().reverse(), 'muted', 15, 'done-list');
    return wrap;
  }

  function clientNumbers(into) {
    var c = data.clients;
    var lc = card('Leads from pleko.es', '--navy');
    if (!c || !c.leads || c.leads_ok === false) {
      lc.append(el('p', 'meta-l', 'No lead numbers yet. Share the Notion database "Leads · pleko.es" with the pleko n8n connection.'));
      into.append(lc);
    } else {
      var L = c.leads, st = el('div', 'stats');
      st.append(stat(L.week, 'this week'), stat(L.month, 'this month'), stat(L.waiting, 'not contacted yet', L.waiting > 0), stat(L.followups_due, 'follow-ups due', L.followups_due > 0));
      lc.append(st);
      if (L.months && L.months.length) lc.append(bars(L.months, 0, '--navy'));
      if (L.top_source) lc.append(el('p', 'meta-l', 'Top source this month: ' + L.top_source + '.'));
      into.append(lc);
    }
    if (c && c.journey) {
      var J = c.journey, jc = card('Client Journey', '--navy'), js = el('div', 'stats');
      js.append(stat(J.talking, 'talking'), stat(J.proposals, 'proposals out'), stat(J.active, 'active projects'), stat(J.running, 'on Acompañamiento'));
      jc.append(js);
      if (J.months && J.months.length) { jc.append(el('p', 'meta-l', J.monthsLabel || 'Clients by month')); jc.append(bars(J.months, 0, '--navy')); }
      if (J.note) jc.append(el('p', 'meta-l', String(J.note)));
      jc.append(el('p', 'meta-l', J.total ? 'Monthly retainers: ' + J.mrr.toLocaleString('de-DE') + ' € + IVA.' : 'No real clients in the Client Journey database yet. Add one there and it shows up here.'));
      into.append(jc);
    }
  }

  function doneLink(n) {
    var a = el('a', 'all-link done-link', '✓ ' + n + ' done →'); a.href = '#tasks';
    a.addEventListener('click', function () { setTimeout(function () { var t = $('done-list'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); });
    return a;
  }
  function homeCard() {
    var list = data.home || [];
    var open = list.filter(function (s) { return !s.done; }), done = list.filter(function (s) { return s.done; });
    var c = card('Home (' + open.length + ' to do)', '--orange');
    if (!list.length) { c.append(el('p', 'meta-l', 'Nothing here yet. Add a row in Notion with Lane "Home", or say it to the mic.')); return c; }
    var ul = el('ul');
    // Alex 13 Dec: ticked items leave the list (no prominence); only a quiet count links to the Done list.
    open.forEach(function (s) { var li = el('li'); li.append(rowFor(s, '--orange')); ul.append(li); });
    if (!open.length) c.append(el('p', 'meta-l', 'All done here. Nice.')); else c.append(ul);
    if (done.length) c.append(doneLink(done.length));
    return c;
  }
  /* ---------- ORBIT (Personal tab): who's who + quiz, keep in touch, thank-yous, detective, birthdays ---------- */
  // Data from n8n (Notion "pleko Orbit (private)" + thank_you_reminders), behind login. No phone numbers ever.
  var orbitIdx = 0, orbitFlip = false, orbitQuiz = null, orbitKeepAll = false;
  function orbitEvent() {
    var ppl = ((data.orbit || {}).people || []).filter(function (p) { var n = p.next ? daysTo(p.next) : -1; return n >= 0 && n <= 21 && p.status !== 'Know well'; }); // Alex: people I know well stay out of flashcards and quiz
    if (!ppl.length) return null;
    var first = ppl.map(function (p) { return p.next; }).sort()[0];
    var list = ppl.filter(function (p) { return p.next === first; });
    var cnt = {}; list.forEach(function (p) { (p.groups || []).forEach(function (g) { cnt[g] = (cnt[g] || 0) + 1; }); });
    var group = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0] || '';
    return { date: first, group: group, people: list };
  }
  function orbitBack(p) {
    var dl = el('dl', 'ob-facts');
    [['Partner', p.partner], ['Memory hook', p.hook], ['Sure', p.sure], ['Think so (confirm)', p.think], ['Ask next time', p.ask], ['How I know them', p.how]].forEach(function (f) {
      if (!f[1]) return; dl.append(el('dt', null, f[0]), el('dd', null, f[1]));
    });
    if (!dl.children.length) dl.append(el('dd', 'meta-l', 'Nothing noted yet. Add a memory hook in Notion.'));
    return dl;
  }
  function whoCard(ev) {
    var c = card('Who\'s who', '--orange', 'orbit-who');
    var n = daysTo(ev.date);
    c.append(el('p', 'meta-l', (ev.group ? ev.group + ', ' : '') + fmtDate(ev.date) + ' (' + (n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days') + '). ' + ev.people.length + ' people.'));
    var seg = el('div', 'seg'); seg.setAttribute('role', 'group');
    [['cards', 'Flashcards'], ['quiz', 'Quiz me']].forEach(function (m) {
      var on = (m[0] === 'quiz') === !!orbitQuiz; var bt = el('button', on ? 'on' : null, m[1]); bt.type = 'button'; bt.setAttribute('aria-pressed', String(on));
      bt.addEventListener('click', function () { orbitQuiz = m[0] === 'quiz' ? orbitNewQuiz(ev) : null; orbitFlip = false; render(); });
      seg.append(bt);
    });
    c.append(seg);
    if (orbitQuiz) { c.append(orbitQuizBox(ev)); return c; }
    orbitIdx = ((orbitIdx % ev.people.length) + ev.people.length) % ev.people.length;
    var p = ev.people[orbitIdx];
    var fc = el('button', 'ob-card' + (orbitFlip ? ' flipped' : '')); fc.type = 'button';
    fc.setAttribute('aria-label', orbitFlip ? 'Show the name side' : 'Show what I know about ' + p.name);
    var front = el('div', 'ob-front'); front.append(el('b', null, p.name));
    if (p.status) front.append(el('small', null, p.status));
    front.append(el('em', null, orbitFlip ? '' : 'Tap to see what you know'));
    fc.append(front);
    if (orbitFlip) fc.append(orbitBack(p));
    fc.addEventListener('click', function () { orbitFlip = !orbitFlip; render(); });
    c.append(fc);
    var nav = el('div', 'ob-nav');
    var pv = el('button', 'bd-btn', '←'); pv.type = 'button'; pv.setAttribute('aria-label', 'Previous person');
    var nx = el('button', 'bd-btn', '→'); nx.type = 'button'; nx.setAttribute('aria-label', 'Next person');
    pv.addEventListener('click', function () { orbitIdx--; orbitFlip = false; render(); });
    nx.addEventListener('click', function () { orbitIdx++; orbitFlip = false; render(); });
    nav.append(pv, el('span', 'meta-l', (orbitIdx + 1) + ' of ' + ev.people.length), nx);
    if (p.page) { var o = el('a', 'ob-link', 'Open in Notion ↗'); o.href = p.page; o.target = '_blank'; o.rel = 'noopener noreferrer'; nav.append(o); }
    c.append(nav);
    return c;
  }
  function orbitClue(p) { return p.hook || p.clues || (p.partner ? 'Partner: ' + p.partner : '') || p.sure || p.how || ''; }
  function orbitNewQuiz(ev) {
    var pool = ev.people.filter(function (p) { return orbitClue(p); });
    if (pool.length < 2) return { empty: true };
    var q = pool[Math.floor(Math.random() * pool.length)];
    var others = pool.filter(function (p) { return p !== q; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
    var opts = others.concat([q]).sort(function () { return Math.random() - 0.5; });
    return { q: q, opts: opts, pick: null, score: (orbitQuiz && orbitQuiz.score) || 0, asked: (orbitQuiz && orbitQuiz.asked) || 0 };
  }
  function orbitQuizBox(ev) {
    var w = el('div', 'ob-quiz');
    if (orbitQuiz.empty) { w.append(el('p', 'meta-l', 'Add a memory hook to at least 2 people in Notion and the quiz switches on.')); return w; }
    w.append(el('p', 'ob-clue', orbitClue(orbitQuiz.q)), el('p', 'meta-l', 'Who is this?'));
    var row = el('div', 'ob-opts');
    orbitQuiz.opts.forEach(function (p) {
      var cls = orbitQuiz.pick ? (p === orbitQuiz.q ? ' right' : p === orbitQuiz.pick ? ' wrong' : '') : '';
      var bt = el('button', 'ob-opt' + cls, p.name); bt.type = 'button'; bt.disabled = !!orbitQuiz.pick;
      bt.addEventListener('click', function () { orbitQuiz.pick = p; orbitQuiz.asked++; if (p === orbitQuiz.q) orbitQuiz.score++; render(); });
      row.append(bt);
    });
    w.append(row);
    if (orbitQuiz.pick) {
      w.append(el('p', 'meta-l', orbitQuiz.pick === orbitQuiz.q ? 'Yes! ' + orbitQuiz.score + ' of ' + orbitQuiz.asked + ' so far.' : 'It was ' + orbitQuiz.q.name + '. ' + orbitQuiz.score + ' of ' + orbitQuiz.asked + ' so far.'));
      var nx = el('button', 'go', 'Next question'); nx.type = 'button';
      nx.addEventListener('click', function () { orbitQuiz = orbitNewQuiz(ev); render(); });
      w.append(nx);
    }
    return w;
  }
  function keepDue(p) {
    var days = p.keep === 'Monthly' ? 30 : 90;
    if (!p.last) return data.today;
    var d = new Date(p.last + 'T12:00:00'); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10);
  }
  function keepCard() {
    var ppl = ((data.orbit || {}).people || []).filter(function (p) { return p.keep === 'Monthly' || p.keep === 'Every 3 months'; });
    if (!ppl.length) return null;
    ppl.forEach(function (p) { p._due = keepDue(p); });
    ppl.sort(function (a, b) { return a._due < b._due ? -1 : a._due > b._due ? 1 : a.name.localeCompare(b.name); });
    var due = ppl.filter(function (p) { return daysTo(p._due) <= 0; }), later = ppl.filter(function (p) { return daysTo(p._due) > 0; });
    var c = card('Keep in touch', '--orange', 'orbit-keep');
    c.append(el('p', 'meta-l', due.length ? 'A quick message is enough. Tap "We talked" after.' : 'Everyone is up to date. Nice.'));
    var ul = el('ul', 'ob-list');
    var show = orbitKeepAll ? due : due.slice(0, 3);
    show.forEach(function (p) {
      var li = el('li'); var who = el('span', 'ob-who'); who.append(el('b', null, p.name), el('small', null, (p.keep === 'Monthly' ? 'Monthly' : 'Every 3 months') + (p.last ? ' · last ' + fmtDate(p.last) : ' · no date yet')));
      var acts = el('span', 'bd-acts');
      if (p.mesh) { var m = el('a', 'bd-btn', '👤'); m.href = p.mesh; m.target = '_blank'; m.rel = 'noopener noreferrer'; m.setAttribute('data-tip', 'Open in Mesh'); m.setAttribute('aria-label', 'Open ' + p.name + ' in Mesh'); acts.append(m); }
      var t = el('button', 'bd-btn wide', 'We talked'); t.type = 'button'; t.setAttribute('aria-label', 'We talked: ' + p.name);
      t.addEventListener('click', function () {
        var was = p.last; p.last = data.today; render(); toast('Saved. Next nudge for ' + p.name.split(' ')[0] + ' in ' + (p.keep === 'Monthly' ? 'a month' : '3 months') + '.');
        send({ kind: 'orbit_contact', id: p.id }, function () { p.last = was; });
      });
      acts.append(t); li.append(who, acts); ul.append(li);
    });
    c.append(ul);
    if (due.length > 3) { var more = el('button', 'show', orbitKeepAll ? 'Show fewer' : 'Show all ' + due.length); more.type = 'button'; more.addEventListener('click', function () { orbitKeepAll = !orbitKeepAll; render(); }); c.append(more); }
    if (later.length) c.append(el('p', 'meta-l', 'Next: ' + later[0].name + ' ' + (daysTo(later[0]._due) === 1 ? 'tomorrow' : 'in ' + daysTo(later[0]._due) + ' days') + '.'));
    return c;
  }
  function thanksCard() {
    var list = ((data.orbit || {}).thanks || []).filter(function (t) { return !t.gone; });
    if (!list.length) return null;
    var c = card('Thank-yous to send', '--orange', 'orbit-thanks');
    var ul = el('ul', 'ob-list');
    list.forEach(function (t) {
      var li = el('li'); var who = el('span', 'ob-who'); who.append(el('b', null, t.person), el('small', null, t.occasion + (t.date ? ' · ' + fmtDate(t.date) : '')));
      var acts = el('span', 'bd-acts');
      [['draft', '✍ Drafts', 'Write it with help'], ['done', '✓', 'Done, I sent it'], ['skip', '✕', 'No need']].forEach(function (a) {
        var ok = /^https:\/\/n8n-t5ly\.srv2030958\.hstgr\.cloud\/webhook\/thanks-act\?/.test(t[a[0]] || '');
        var b = el(ok ? 'a' : 'button', 'bd-btn' + (a[0] === 'draft' ? ' wide' : ''), a[1]); b.setAttribute('data-tip', a[2]); b.setAttribute('aria-label', a[2] + ': ' + t.person);
        if (ok) { b.href = t[a[0]]; b.target = '_blank'; b.rel = 'noopener noreferrer'; } else b.type = 'button';
        b.addEventListener('click', function () { if (a[0] !== 'draft') { t.gone = true; setTimeout(render, 50); toast(a[0] === 'done' ? 'Lovely. Marked as sent.' : 'Okay, no reminder for this one.'); } else if (!ok) toast('Demo mode: changes are not saved.'); });
        acts.append(b);
      });
      li.append(who, acts); ul.append(li);
    });
    c.append(ul);
    return c;
  }
  function detectiveCard() {
    var list = ((data.orbit || {}).people || []).filter(function (p) { return p.status === 'Detective case'; });
    if (!list.length) return null;
    var c = card('🔎 Detective', '--orange', 'orbit-det');
    c.append(el('p', 'meta-l', 'People you can\'t place yet. Clues so far, and what to ask.'));
    var ul = el('ul', 'ob-list det');
    list.forEach(function (p) {
      var li = el('li'); var who = el('span', 'ob-who');
      who.append(el('b', null, p.name), el('small', null, (p.groups || []).join(', ')));
      if (p.clues) who.append(el('span', 'ob-clues', p.clues));
      if (p.ask) who.append(el('span', 'ob-ask', 'Ask: ' + p.ask));
      li.append(who);
      if (p.page) { var o = el('a', 'bd-btn', '↗'); o.href = p.page; o.target = '_blank'; o.rel = 'noopener noreferrer'; o.setAttribute('data-tip', 'Open in Notion'); o.setAttribute('aria-label', 'Open ' + p.name + ' in Notion'); var s = el('span', 'bd-acts'); s.append(o); li.append(s); }
      ul.append(li);
    });
    c.append(ul);
    return c;
  }
  function orbitSection() {
    var cards = [];
    var ev = orbitEvent(); if (ev) cards.push(whoCard(ev));
    [keepCard(), thanksCard(), birthdaysCard(), detectiveCard()].forEach(function (x) { if (x) cards.push(x); });
    if (!cards.length) return null;
    var s = el('section', 'orbit'); s.id = 'orbit';
    var h = el('h2', 'orbit-h', 'Orbit'); s.append(h, el('p', 'meta-l', 'Your people: names, staying in touch, thank-yous.'));
    var g = el('div', 'orbit-grid'); cards.forEach(function (x) { g.append(x); }); s.append(g);
    return s;
  }

  function birthdaysCard() {
    var list = (data.birthdays || []).filter(function (b) { return daysTo(b.date) >= 0; });
    if (!list.length) return null;
    var c = card('Birthdays, next 3 weeks', '--orange');
    var ul = el('ul', 'bdays');
    list.forEach(function (b) {
      var n = daysTo(b.date), li = el('li', n <= 1 ? 'soon' : null);
      li.append(el('b', null, n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtDate(b.date)), el('span', null, b.name));
      var acts = el('span', 'bd-acts');
      if (/^https:\/\/wa\.me\//.test(b.wa || '')) { var wide = n === 0 && !b.remind; var w = el('a', 'bd-btn' + (wide ? ' wide' : ''), wide ? '💬 Write' : '💬'); w.href = b.wa; w.target = '_blank'; w.rel = 'noopener noreferrer'; w.title = 'Write on WhatsApp'; w.setAttribute('aria-label', 'Write to ' + b.name + ' on WhatsApp'); acts.append(w); }
      if (/^https:\/\/contacts\.google\.com\//.test(b.card || '')) { var k = el('a', 'bd-btn', '👤'); k.href = b.card; k.target = '_blank'; k.rel = 'noopener noreferrer'; k.title = b.exact ? 'Open contact card' : 'Find in Google Contacts'; k.setAttribute('aria-label', k.title + ': ' + b.name); acts.append(k); }
      var r = el('button', 'bd-btn' + (b.remind ? ' on' : '')); r.type = 'button';
      r.title = b.remind ? 'Reminder set for the day (tap to cancel)' : 'Remind me on the day'; r.setAttribute('aria-label', r.title + ': ' + b.name); r.setAttribute('aria-pressed', String(!!b.remind));
      var cs = document.createElementNS(SVGNS, 'svg'); cs.setAttribute('viewBox', '0 0 24 24'); cs.setAttribute('width', '15'); cs.setAttribute('height', '15'); cs.setAttribute('aria-hidden', 'true'); cs.setAttribute('class', 'mic-ico');
      [['circle', { cx: 12, cy: 13, r: 8 }], ['path', { d: 'M12 9v4l2.5 2' }], ['path', { d: 'M9.5 2.5h5' }]].forEach(function (d) { var n = document.createElementNS(SVGNS, d[0]); Object.keys(d[1]).forEach(function (k) { n.setAttribute(k, d[1][k]); }); cs.append(n); });
      r.append(cs);
      r.addEventListener('click', function () {
        var was = !!b.remind; b.remind = !was; render(); toast(b.remind ? 'I\'ll remind you on the day at 9:00.' : 'Reminder cancelled.');
        send({ kind: 'bday_remind', name: b.name, date: b.date, on: b.remind }, function () { b.remind = was; });
      });
      if (n > 0 || b.remind) acts.prepend(r);
      var x = el('button', 'bd-btn', '✕'); x.type = 'button'; x.title = 'Ignore from now on'; x.setAttribute('aria-label', 'Ignore ' + b.name + ' from now on');
      x.addEventListener('click', function () {
        var all = data.birthdays || [], i = all.indexOf(b); if (i < 0) return;
        all.splice(i, 1); render(); toast(b.name + ' hidden from now on.');
        send({ kind: 'bday_ignore', name: b.name }, function () { all.splice(i, 0, b); });
      });
      acts.append(x);
      Array.prototype.forEach.call(acts.children, function (bt) { if (bt.title) { bt.setAttribute('data-tip', bt.title); bt.removeAttribute('title'); } });
      li.append(acts);
      ul.append(li);
    });
    c.append(ul);
    return c;
  }

  function calendarView() {
    var wrap = el('div', 'focus');
    var items = data.agenda || [];
    var c = card('Next 3 weeks', '--teal');
    if (!items.length) { c.append(el('p', 'meta-l', 'No events found, or the calendar could not be read just now.')); wrap.append(c); return wrap; }
    var days = {}, order = [];
    items.forEach(function (e) {
      var key = String(e.start).slice(0, 10);
      if (!e.allDay) { var d = new Date(e.start); key = d.toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' }); }
      if (key < data.today) return;
      if (!days[key]) { days[key] = []; order.push(key); }
      days[key].push(e);
    });
    var bd = {}; (data.birthdays || []).forEach(function (b) { (bd[b.date] = bd[b.date] || []).push(b.name); });
    Object.keys(bd).forEach(function (k) { if (!days[k] && k >= data.today) { days[k] = []; order.push(k); } });
    order.sort();
    order.forEach(function (k) {
      var n = daysTo(k);
      var sec = el('section', 'cal-day' + (n === 0 ? ' today' : ''));
      sec.append(el('h4', null, (n === 0 ? 'Today · ' : n === 1 ? 'Tomorrow · ' : '') + fmtDate(k)));
      var ul = el('ul');
      (bd[k] || []).forEach(function (name) { var li = el('li', 'cal-bday'); li.append(el('span', 'cal-t', '🎂'), el('span', null, name + "'s birthday")); ul.append(li); });
      days[k].forEach(function (e) {
        var li = el('li');
        var t = e.allDay ? 'All day' : new Date(e.start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
        var title = e.link ? el('a', null, e.title) : el('span', null, e.title);
        if (e.link) { title.href = e.link; title.target = '_blank'; title.rel = 'noopener'; }
        li.append(el('span', 'cal-t', t), title);
        ul.append(li);
      });
      sec.append(ul); c.append(sec);
    });
    c.append(el('p', 'meta-l', 'From your pleko.es Google Calendar. Tap an event to open it in Google.'));
    wrap.append(c);
    return wrap;
  }

  // Asks log: every word comes from n8n after login; nothing personal in this file.
  var asks = null, asksTried = false;
  function asksInto(box, body) {
    if (asks && !body) box.replaceChildren(asksCard(asks, box));
    api(URLS.chat, { auth: true, body: body || { quick: 'asks' } }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200 || !r.body || !r.body.asks) { if (body) toast('That did not save. Try again.'); return; }
      asks = r.body.asks;
      box.replaceChildren(asksCard(asks, box));
      if (r.body.celebrate) celebrate(r.body.reply); else if (body && r.body.reply) toast(String(r.body.reply));
    }).catch(function () { if (body) toast('No connection to pleko 360.'); });
  }
  function asksCard(a, box) {
    var c = card(String(a.title || ''), '--navy', 'asks');
    var goal = Math.max(1, Math.min(10, Number(a.goal) || 5)), n = Math.max(0, Number(a.count) || 0);
    var top = el('div', 'ask-top');
    var dots = el('div', 'ask-dots'); dots.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < goal; i++) dots.append(el('i', i < n ? 'on' : null));
    top.append(el('b', 'ask-n', String(a.line || '')), dots);
    c.append(top);
    if (a.intro) c.append(el('p', 'meta-l', String(a.intro)));
    var btn = el('button', 'ask-btn', String(a.button || '')); btn.type = 'button';
    c.append(btn);
    btn.addEventListener('click', function () {
      btn.hidden = true;
      var f = el('form', 'why ask-form'); var id = 'ask' + Date.now();
      var inp = el('input'); inp.id = id; inp.maxLength = 80; inp.autocomplete = 'off'; inp.placeholder = String(a.placeholder || ''); inp.setAttribute('aria-label', String(a.placeholder || ''));
      var chs = el('div', 'ask-ch'); var picked = '';
      (Array.isArray(a.channels) ? a.channels : []).forEach(function (ch) {
        var b = el('button', 'chip', String(ch)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          picked = picked === ch ? '' : String(ch);
          chs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.textContent === picked)); });
        });
        chs.append(b);
      });
      var row = el('div', 'acts');
      var g = el('button', 'go', String(a.save || '')); g.type = 'submit';
      var x = el('button', null, String(a.cancel || '')); x.type = 'button';
      x.addEventListener('click', function () { f.remove(); btn.hidden = false; });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var who = inp.value.trim(); if (!who) { inp.focus(); return; }
        g.disabled = true; asksInto(box, { ask: picked ? { who: who, channel: picked } : { who: who } });
      });
      row.append(g, x); f.append(inp, chs, row); btn.after(f); inp.focus();
    });
    var todo = Array.isArray(a.todo) ? a.todo : [];
    if (todo.length) {
      c.append(el('h4', 'ask-sub', String(a.todoTitle || '')));
      var tl = el('ul', 'ask-list');
      todo.forEach(function (t) {
        var li = el('li'); var txt = el('span', 'ask-who', String(t.who || ''));
        var meta = [t.due, t.note].filter(Boolean).map(String).join(' · ');
        if (meta) txt.append(el('small', null, meta));
        var b = el('button', 'chip', String(a.sentButton || '')); b.type = 'button';
        b.addEventListener('click', function () { b.disabled = true; asksInto(box, { ask: { id: String(t.id), status: 'Sent' } }); });
        li.append(txt, b); tl.append(li);
      });
      c.append(tl);
    }
    var items = Array.isArray(a.items) ? a.items : [];
    if (!items.length) { c.append(el('p', 'meta-l', String(a.empty || ''))); return c; }
    if (todo.length && a.listTitle) c.append(el('h4', 'ask-sub', String(a.listTitle)));
    var ul = el('ul', 'ask-list');
    items.forEach(function (it) {
      var li = el('li'); var txt = el('span', 'ask-who', String(it.who || ''));
      var meta = [it.day, it.channel].filter(Boolean).map(String).join(' · ');
      if (meta) txt.append(el('small', null, meta));
      var sel = el('select', 'ask-reply'); sel.setAttribute('aria-label', String(it.who || ''));
      (Array.isArray(a.replies) ? a.replies : []).forEach(function (rp) { var o = el('option', null, String(rp)); o.value = String(rp); if (rp === it.reply) o.selected = true; sel.append(o); });
      sel.addEventListener('change', function () { sel.disabled = true; asksInto(box, { ask: { id: String(it.id), reply: sel.value } }); });
      li.append(txt, sel); ul.append(li);
    });
    c.append(ul);
    return c;
  }

  // Wellbeing trends: labels and numbers come from n8n after login; nothing personal in this file.
  var trendsCache = {}, trendsRange = '8w';
  var SERIES_COLORS = ['#006565', '#2F8DA6', '#24476B', '#7A63A8', '#A8842A', '#CC5500', '#6CCFCB'];
  function trendsInto(box, range) {
    range = range === '6m' ? '6m' : '8w';
    var hit = trendsCache[range];
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) { box.replaceChildren.apply(box, meCards(hit.chart)); return; }
    if (!box.firstChild) box.append(el('p', 'loading', '…'));
    api(URLS.chat, { auth: true, body: { quick: 'trends', range: range } }).then(function (r) {
      if (r.status !== 200 || !r.body || !r.body.chart) return;
      trendsCache[range] = { chart: r.body.chart, at: Date.now() };
      box.replaceChildren.apply(box, meCards(r.body.chart));
    }).catch(function () {});
  }
  /* Language coach (29 Dec 2026): its own app at /coach/ (same sign-in). This card only shows today's count and links there.
     The numbers come from the coach's n8n door after sign-in; no cards or sentences ever reach this file. */
  var coachCache = null;
  function coachCard() {
    var c = card('Language coach', '--teal', 'coach'), body = el('div', 'coach-body');
    var draw = function (s) {
      body.replaceChildren();
      var st = el('div', 'stats');
      if (s.today_cards) st.append(stat(s.today_right + '/' + s.today_cards, 'right today'));
      else st.append(stat(Math.min(8, (Number(s.due) || 0) + (Number(s.fresh) || 0)), 'cards waiting'));
      st.append(stat(Number(s.due) || 0, 'due for review'));
      body.append(st, el('p', 'meta-l', s.today_cards ? 'Done for today.' : 'About 3 minutes.'));
      if (s.weakest) body.append(el('p', 'meta-l', 'Coming back most often: ' + s.weakest));
    };
    var a = el('a', 'coach-go', 'Open the coach →'); a.href = 'coach/';
    c.append(body, a);
    if (DEMO) { draw({ today_cards: 0, due: 3, fresh: 20, weakest: 'Time phrases' }); return c; }
    if (coachCache && Date.now() - coachCache.at < 5 * 60 * 1000) { draw(coachCache.s); return c; }
    if (coachCache) draw(coachCache.s);
    api(URLS.coach, { auth: true, body: { action: 'card' } }).then(function (r) {
      if (r.status !== 200 || !r.body || !r.body.summary) return;
      coachCache = { s: r.body.summary, at: Date.now() }; draw(coachCache.s);
    }).catch(function () {});
    return c;
  }
  function meView() {
    var wrap = el('div', 'focus me'); wrap.style.setProperty('--c', 'var(--teal)');
    var main = el('div', 'focus-cols'), a = el('div', 'col'), b = el('div', 'col');
    a.append(personalLane().el);
    data.habits.filter(function (h) { return h.lane === 'Personal'; }).forEach(function (hb) {
      if (!hb.history) return;
      if (hb.history.length) hb.history[hb.history.length - 1].count = hb.count;
      var c = card(hb.title + ': last 8 weeks', '--orange');
      var st = el('div', 'stats');
      var hits = hb.history.filter(function (w) { return w.count >= hb.target; }).length;
      st.append(stat(hb.streak, hb.streak === 1 ? 'week in a row' : 'weeks in a row'), stat(hb.best || 0, 'best streak'), stat(hits + '/8', 'weeks on target'));
      c.append(st, bars(hb.history, hb.target, '--orange', function (w) { return 'Week of ' + w.label + ': ' + w.count + ' of ' + hb.target; }));
      c.append(el('p', 'meta-l', 'Full colour = a week on target (' + hb.target + ' or more).'));
      b.append(c);
    });
    /* App opens (24 Dec 2026): counts sent by an iPhone Shortcuts automation each time a chosen app is opened. Names come from n8n, never from this file. */
    (Array.isArray(data.app_opens) ? data.app_opens : []).forEach(function (ap) {
      var c = card(ap.app + ': opens, last 7 days', '--navy');
      var st = el('div', 'stats'); st.append(stat(ap.today, 'today'), stat(ap.week, 'this week')); c.append(st);
      if (ap.days && ap.days.length) c.append(bars(ap.days, 0, '--navy', function (w) { return w.label + ': ' + plural(w.count, 'open', 'opens'); }));
      b.append(c);
    });
    b.append(coachCard());
    if (data.health && data.health.weight) b.append(healthCard(data.health));
    /* Usage (24 Dec 2026): how often pleko 360 itself was opened, and which tabs. Plain counts, no targets. */
    var us = data.usage;
    if (us && Array.isArray(us.days) && us.days.length) {
      var uc = card('pleko 360: opens, last 7 days', '--teal');
      var ust = el('div', 'stats'); ust.append(stat(us.week, 'this week'), stat(us.active + '/7', 'days opened')); uc.append(ust);
      uc.append(bars(us.days, 0, '--teal', function (w) { return w.label + ': ' + plural(w.count, 'open', 'opens'); }));
      var tb = us.tabs || {}, tl = NAV.filter(function (v) { return tb[v[0]] > 0; }).sort(function (x, y) { return tb[y[0]] - tb[x[0]]; }).map(function (v) { return v[1] + ' ' + tb[v[0]]; });
      if (tl.length) uc.append(el('p', 'meta-l', 'Tabs opened: ' + tl.join(' · ')));
      b.append(uc);
    }
    main.append(a, b); wrap.append(main);
    var box = el('div', 'me-grid'); wrap.append(box); trendsInto(box, trendsRange);
    return wrap;
  }
  /* Health (24 Dec 2026): weight and workout heart rate, sent by the iPhone from Apple Health or typed to the bot.
     Every number, the goal included, comes from n8n after sign-in. Plain numbers, no judgement words. */
  function healthCard(h) {
    var w = h.weight || {}, pts = Array.isArray(w.points) ? w.points : [], goal = Number(w.goal) || 0, last = w.last;
    var c = card('Weight and workouts', '--teal', 'health');
    var fmt = function (n) { return (Math.round(n * 10) / 10).toFixed(1); };
    if (!last) {
      c.append(el('p', 'meta-l', 'No weigh-ins yet. Step on the scale first thing tomorrow, before breakfast.'));
    } else {
      var st = el('div', 'stats'), gap = goal ? Math.abs(last.kg - goal) : 0;
      var down = w.dir ? w.dir === 'down' : (pts.length && goal ? pts[0].kg > goal : last.kg > goal), there = goal && (down ? last.kg <= goal : last.kg >= goal);
      var band = Array.isArray(w.band) && w.band.length === 2 ? w.band : null, ideal = Number(w.ideal) || 0;
      st.append(stat(fmt(last.kg), 'kg, ' + last.label));
      if (band && last.kg >= band[0] && last.kg <= band[1]) st.append(stat('✓', 'in your good range, ' + band[0] + ' to ' + band[1]));
      else if (goal && there && ideal && (down ? last.kg > ideal : last.kg < ideal)) st.append(stat(fmt(Math.abs(last.kg - ideal)), 'kg to your ideal of ' + ideal));
      else if (goal) st.append(there ? stat(String(goal), 'kg goal reached') : stat(fmt(gap), 'kg to your goal of ' + goal));
      st.append(stat((w.week || 0) + '/' + (w.want || 2), 'weigh-ins this week'));
      c.append(st);
      /* Range buttons: 1, 6 or 12 months. The choice is remembered on this device (no numbers, only the choice). */
      var rng = 6; try { rng = Number(localStorage.getItem('pleko-360-wrange')) || 6; } catch (e) { rng = 6; } if ([1, 6, 12].indexOf(rng) < 0) rng = 6;
      var holder = el('div', 'health-chart'), seg = el('div', 'seg health-seg');
      var draw = function () {
        var cut = new Date(Date.now() - rng * 30.5 * 864e5).toISOString().slice(0, 10), shown = pts.filter(function (p) { return p.day >= cut; });
        holder.replaceChildren(shown.length > 1 ? weightChart(shown, goal, band, ideal) : el('p', 'meta-l', shown.length ? 'One weigh-in in this period so far. The line starts with the second.' : 'No weigh-ins in this period yet.'));
        Array.prototype.forEach.call(seg.children, function (bt) { bt.className = Number(bt.getAttribute('data-m')) === rng ? 'on' : ''; });
      };
      [[1, '1 month'], [6, '6 months'], [12, '12 months']].forEach(function (r) {
        var bt = el('button', null, r[1]); bt.type = 'button'; bt.setAttribute('data-m', String(r[0]));
        bt.addEventListener('click', function () { rng = r[0]; try { localStorage.setItem('pleko-360-wrange', String(rng)); } catch (e) {} draw(); });
        seg.append(bt);
      });
      c.append(seg, holder); draw();
    }
    c.append(el('p', 'meta-l', 'Compare like with like: first thing in the morning, before breakfast.'));
    var ws = Array.isArray(h.workouts) ? h.workouts : [];
    if (ws.length) {
      c.append(el('h4', 'health-h', 'Workout heart rate'));
      var ul = el('ul', 'health-list');
      ws.slice(0, 5).forEach(function (k) {
        var li = el('li'); li.append(el('span', null, k.label + (k.kind ? ' · ' + k.kind : '') + (k.minutes ? ' · ' + k.minutes + ' min' : '')));
        var r = el('span', 'health-hr');
        if (k.hr_avg) { r.append(el('b', null, String(k.hr_avg)), document.createTextNode(' average')); if (k.hr_max) r.append(document.createTextNode(' · '), el('b', null, String(k.hr_max)), document.createTextNode(' top')); }
        else r.append(document.createTextNode('no heart rate'));
        li.append(r); ul.append(li);
      });
      c.append(ul);
    }
    return c;
  }
  function weightChart(pts, goal, band, ideal) {
    var W = 320, H = 120, L = 30, R = 8, T = 10, B = 20;
    var ks = pts.map(function (p) { return p.kg; }); if (goal) ks.push(goal); if (band) ks.push(band[0], band[1]); if (ideal) ks.push(ideal);
    var lo = Math.floor(Math.min.apply(null, ks) - 0.5), hi = Math.ceil(Math.max.apply(null, ks) + 0.5); if (hi - lo < 2) hi = lo + 2;
    var t0 = Date.parse(pts[0].day + 'T12:00:00Z'), t1 = Date.parse(pts[pts.length - 1].day + 'T12:00:00Z'), span = Math.max(t1 - t0, 864e5);
    var x = function (d) { return L + (Date.parse(d + 'T12:00:00Z') - t0) / span * (W - L - R); }, y = function (k) { return T + (hi - k) / (hi - lo) * (H - T - B); };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'trend-svg health-svg', role: 'img', 'aria-label': 'Weight over time' });
    [lo, hi].forEach(function (k) { var tx = svgEl('text', { x: L - 6, y: y(k) + 3, 'text-anchor': 'end', class: 'health-ax' }); tx.textContent = String(k); svg.append(tx); });
    if (band) {
      svg.append(svgEl('rect', { x: L, width: W - L - R, y: y(band[1]), height: y(band[0]) - y(band[1]), class: 'health-band' }));
      var bt = svgEl('text', { x: L + 4, y: y(band[1]) + 10, class: 'health-ax' }); bt.textContent = 'Good range ' + band[0] + ' to ' + band[1]; svg.append(bt);
    } else if (goal) {
      svg.append(svgEl('line', { x1: L, x2: W - R, y1: y(goal), y2: y(goal), class: 'health-goal' }));
      var gt = svgEl('text', { x: W - R, y: y(goal) - 4, 'text-anchor': 'end', class: 'health-ax' }); gt.textContent = 'Goal ' + goal; svg.append(gt);
    }
    if (ideal) {
      svg.append(svgEl('line', { x1: L, x2: W - R, y1: y(ideal), y2: y(ideal), class: 'health-goal' }));
      var it = svgEl('text', { x: W - R, y: y(ideal) - 4, 'text-anchor': 'end', class: 'health-ax' }); it.textContent = 'Ideal ' + ideal; svg.append(it);
    }
    svg.append(svgEl('polyline', { points: pts.map(function (p) { return x(p.day).toFixed(1) + ',' + y(p.kg).toFixed(1); }).join(' '), class: 'health-line' }));
    var small = pts.length > 40 ? 1 : 2;
    pts.forEach(function (p, i) { var d = svgEl('circle', { cx: x(p.day).toFixed(1), cy: y(p.kg).toFixed(1), r: i === pts.length - 1 ? 3.5 : small, class: 'health-dot' + (i === pts.length - 1 ? ' now' : '') }); var ti = svgEl('title'); ti.textContent = p.label + ': ' + p.kg + ' kg'; d.append(ti); svg.append(d); });
    var a = svgEl('text', { x: L, y: H - 5, class: 'health-ax' }); a.textContent = pts[0].label; var z = svgEl('text', { x: W - R, y: H - 5, 'text-anchor': 'end', class: 'health-ax' }); z.textContent = pts[pts.length - 1].label; svg.append(a, z);
    return svg;
  }
  function meCards(ch) {
    var out = [];
    var tc = trendsCard(ch, window.innerWidth >= 900);
    var rs = Array.isArray(ch.ranges) ? ch.ranges : [];
    if (rs.length) {
      var seg = el('div', 'seg');
      rs.forEach(function (r) {
        var b = el('button', ch.range === r[0] ? 'on' : null, String(r[1])); b.type = 'button';
        b.addEventListener('click', function () { trendsRange = r[0]; var box = tc.parentNode; if (box) trendsInto(box, r[0]); });
        seg.append(b);
      });
      tc.querySelector('h3') ? tc.querySelector('h3').after(seg) : tc.prepend(seg);
    }
    tc.classList.add('wide'); out.push(tc);
    if (ch.month) out.push(monthCard(ch.month));
    if (ch.lifts) out.push(liftsCard(ch.lifts, ch));
    return out;
  }
  function monthCard(m) {
    var c = card(String(m.title || ''), '--teal', 'month');
    if (m.intro) c.append(el('p', 'meta-l', String(m.intro)));
    var g = el('div', 'mgrid');
    (Array.isArray(m.dow) ? m.dow : []).forEach(function (d) { g.append(el('span', 'mdow', String(d))); });
    (Array.isArray(m.days) ? m.days : []).forEach(function (d) {
      var v = typeof d.mood === 'number' && d.mood >= 1 && d.mood <= 5 ? d.mood : 0;
      var s = el('span', 'mday' + (d.future ? ' fut' : '') + (v ? ' m' + v : '')); s.title = String(d.label || '') + (v ? ': ' + v : '');
      s.append(el('b', null, String(d.d || '').slice(8).replace(/^0/, ''))); g.append(s);
    });
    var key = el('div', 'mkey'); key.append(el('span', null, String(m.low || '')));
    [1, 2, 3, 4, 5].forEach(function (v) { key.append(el('i', 'm' + v)); });
    key.append(el('span', null, String(m.high || '')));
    c.append(g, key);
    return c;
  }
  function liftsCard(L, ch) {
    var c = card(String(L.title || ''), '--teal', 'lifts');
    if (L.intro) c.append(el('p', 'meta-l', String(L.intro)));
    var items = (Array.isArray(L.items) ? L.items : []).slice();
    // Gym weeks vs other weeks (gym history is already in the board data; only for the 8-week view)
    var gym = (data.habits || []).filter(function (h) { return h.lane === 'Personal' && h.history; })[0];
    var mood = (ch.series || []).filter(function (s) { return s.name === 'Mood'; })[0];
    if (L.gym && gym && mood && ch.range === '8w' && gym.history.length === mood.values.length) {
      var a = [], b = [];
      gym.history.forEach(function (w, i) { var v = mood.values[i]; if (typeof v !== 'number') return; (w.count >= gym.target ? a : b).push(v); });
      var av = function (x) { return Math.round(x.reduce(function (p, q) { return p + q; }, 0) / x.length * 10) / 10; };
      if (a.length >= 2 && b.length >= 2) items.push({ label: String(L.gym.label || '').replace('{t}', gym.target), a: av(a), b: av(b), na: a.length, nb: b.length, bl: String(L.gym.other || '') });
    }
    if (!items.length) { c.append(el('p', 'meta-l', String(L.empty || ''))); return c; }
    var ul = el('ul', 'lifts-l');
    items.forEach(function (it) {
      var li = el('li'); li.append(el('b', null, String(it.label)));
      var row = el('div', 'lift-bars');
      [[it.a, String(L.aLabel || ''), 'a'], [it.b, it.bl || String(L.bLabel || ''), 'b']].forEach(function (p) {
        var bar = el('span', 'lift ' + p[2]); var fill = el('i'); fill.style.width = Math.max(4, (Number(p[0]) || 0) / 5 * 100) + '%';
        bar.append(fill, el('em', null, p[1] + ' ' + p[0])); row.append(bar);
      });
      li.append(row); ul.append(li);
    });
    c.append(ul);
    return c;
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function trendsCard(ch, wide) {
    var c = card(String(ch.title || ''), '--teal', 'trend');
    if (ch.intro) c.append(el('p', 'meta-l', String(ch.intro)));
    var weeks = Array.isArray(ch.weeks) ? ch.weeks.map(String) : [];
    var series = (Array.isArray(ch.series) ? ch.series : []).slice(0, 8);
    if (!weeks.length || !series.length) { c.append(el('p', 'meta-l', String(ch.empty || ''))); return c; }
    var min = Number(ch.min) || 1, max = Number(ch.max) || 5;
    var W = wide ? 960 : 560, H = wide ? 260 : 220, L = 26, R = 12, T = 10, B = 26;
    var x = function (i) { return L + (weeks.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (weeks.length - 1)); };
    var y = function (v) { return T + (max - v) * (H - T - B) / (max - min); };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'trend-svg', role: 'img', 'aria-label': String(ch.title || '') });
    for (var v = min; v <= max; v++) {
      svg.append(svgEl('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'trend-grid' }));
      var t = svgEl('text', { x: L - 8, y: y(v) + 4, class: 'trend-ax', 'text-anchor': 'end' }); t.textContent = String(v); svg.append(t);
    }
    weeks.forEach(function (w, i) {
      var step = weeks.length > 12 ? 4 : weeks.length > 4 ? 2 : 1;
      if (i % step && i !== weeks.length - 1) return;
      if (step > 1 && i !== weeks.length - 1 && weeks.length - 1 - i < step && (weeks.length - 1) % step) return;
      var t = svgEl('text', { x: x(i), y: H - 6, class: 'trend-ax', 'text-anchor': 'middle' }); t.textContent = w; svg.append(t);
    });
    var legend = el('div', 'trend-legend');
    series.forEach(function (s, si) {
      var col = SERIES_COLORS[si % SERIES_COLORS.length];
      var vals = (Array.isArray(s.values) ? s.values : []).slice(0, weeks.length).map(function (v) { return typeof v === 'number' && v >= min && v <= max ? v : null; });
      var g = svgEl('g', { class: 'trend-s' }); g.style.color = col;
      var d = '', pen = false;
      vals.forEach(function (v, i) { if (v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; });
      if (d) g.append(svgEl('path', { d: d, class: 'trend-line' + (si === 0 ? ' main' : '') }));
      vals.forEach(function (v, i) {
        if (v === null) return;
        var dot = svgEl('circle', { cx: x(i), cy: y(v), r: (si === 0 ? 4 : 3) - (weeks.length > 12 ? 1 : 0), class: 'trend-dot' });
        var tt = svgEl('title'); tt.textContent = String(s.name) + ', week of ' + weeks[i] + ': ' + v; dot.append(tt);
        g.append(dot);
      });
      svg.append(g);
      var lastV = null; vals.forEach(function (v) { if (v !== null) lastV = v; });
      var li = el('span', 'trend-key'); var sw = el('i'); sw.style.background = col;
      li.append(sw, document.createTextNode(String(s.name) + (lastV !== null ? ' ' + lastV : '')));
      legend.append(li);
    });
    c.append(svg, legend);
    return c;
  }

  // Live green/red per system from Uptime Kuma (data flow reads it on each load; null = no key yet, show nothing).
  var UPC = { up: 'green', down: 'red', pending: 'amber', maintenance: 'grey' };
  function uptimeCard(title, u) {
    if (!u || !u.length) return null;
    var c = card(title, '--teal', 'live'); var ul = el('ul', 'live-list');
    u.forEach(function (m) { var li = el('li'); var i = el('i', 'tl ' + (UPC[m.status] || 'grey')); li.append(i, el('span', null, String(m.name)), el('small', null, String(m.status))); ul.append(li); });
    c.append(ul);
    var dn = u.filter(function (m) { return m.status === 'down'; }).length;
    var upn = u.filter(function (m) { return m.status === 'up'; }).length;
    c.append(el('p', 'meta', (dn ? dn + ' of ' + u.length + ' down right now.' : upn === u.length ? (u.length === 1 ? 'Up.' : 'All ' + u.length + ' up.') : 'Nothing down. ' + upn + ' of ' + u.length + ' up.') + ' Checked when pleko 360 loaded.'));
    return c;
  }
  // One traffic-light dot for the nav: red if anything is down, amber if pending/maintenance, green if all up, grey if no data.
  function liveLevel() {
    var u = Array.isArray(data && data.uptime) ? data.uptime : []; if (!u.length) return 'grey';
    if (u.some(function (m) { return m.status === 'down'; })) return 'red';
    if (u.some(function (m) { return m.status !== 'up'; })) return 'amber';
    return 'green';
  }
  function liveView() {
    var wrap = el('div', 'focus');
    var all = Array.isArray(data.uptime) ? data.uptime : [];
    var mine = all.filter(function (m) { return m.group !== 'Other websites'; }), other = all.filter(function (m) { return m.group === 'Other websites'; });
    var c1 = uptimeCard('pleko systems', mine), c2 = uptimeCard('Other websites', other);
    if (c1) wrap.append(c1); if (c2) wrap.append(c2);
    if (!c1 && !c2) wrap.append(el('p', 'loading', 'No live data right now. Uptime Kuma could not be reached.'));
    var k = el('a', 'h-link', 'Open Uptime Kuma ↗'); k.href = 'https://uptime.pleko.es/'; k.target = '_blank'; k.rel = 'noopener noreferrer';
    var p = el('p', 'meta'); p.append(k); wrap.append(p);
    return wrap;
  }
  function resourcesView() {
    var wrap = el('div', 'focus');
    var list = data.resources || [];
    if (!list.length) { wrap.append(el('p', 'loading', 'No resources yet. Add rows with Kind "Resource" in the pleko HQ database.')); return wrap; }
    var groups = {}, order = [];
    list.forEach(function (r) { if (!groups[r.group]) { groups[r.group] = []; order.push(r.group); } groups[r.group].push(r); });
    var grid = el('div', 'res-grid');
    order.forEach(function (g) {
      var c = card(g, '--teal'); var ul = el('div', 'res');
      groups[g].forEach(function (r) {
        if (!/^https:\/\//.test(r.url) && !/^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)[0-9.]+(:\d+)?(\/|$)/.test(r.url)) return;
        var a = el('a', null); a.href = r.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        var host = ''; try { host = new URL(r.url).hostname.replace(/^www\./, ''); } catch (e) {}
        var b = el('b', null, r.title); var dd = dot(r.status || 'OK', r.note); if (dd) b.prepend(dd);
        a.append(b, el('span', null, host));
        if (r.note && r.status && r.status !== 'OK') { a.classList.add('has-note'); a.append(el('small', 'note', r.note)); }
        ul.append(a);
      });
      c.append(ul); grid.append(c);
    });
    wrap.append(grid);
    return wrap;
  }

  function headingCard() {
    var H = data.heading; if (!H || !H.items || !H.items.length) return null;
    var c = card(String(H.title || ''), '--teal', 'heading');
    if (H.intro) c.append(el('p', 'meta-l', String(H.intro)));
    var ul = el('ul', 'hd-list');
    var nf = function (n, u) { return Number(n).toLocaleString('de-DE') + (u ? ' ' + u : ''); };
    H.items.forEach(function (it) {
      var t = Number(it.target) || 0, a = it.actual == null ? null : Number(it.actual), f = a == null || !t ? 0 : Math.max(0, Math.min(1, a / t));
      var li = el('li'); var top = el('div', 'hd-top'); top.append(el('span', null, String(it.label || '')));
      var right = a == null ? 'Target ' + (it.money && !moneyShown ? '' : nf(t, it.unit)) : (it.money && !moneyShown ? (f < 0.01 ? 'Just starting' : Math.round(f * 100) + '% of target') : nf(a, it.unit) + ' of ' + nf(t, it.unit));
      top.append(el('em', null, right.trim()));
      var bar = el('div', 'hd-bar'); var fill = el('i'); fill.style.width = Math.max(f * 100, a ? 3 : 0) + '%'; bar.append(fill);
      li.append(top, bar); ul.append(li);
    });
    c.append(ul);
    if (H.foot) c.append(el('p', 'meta-l hd-foot', String(H.foot)));
    return c;
  }
  var moneyShown = false;
  /* ---------- household bills (Postgres via n8n; amounts hidden until Show amounts) ---------- */
  var billRange = 12, billEdit = null, billsAll = false;
  var BILLC = { Electricity: '--teal', Water: '--navy' };
  function eur(n) { return (Math.round(n * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €'; }
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  // Spread each bill over the months it covers (by days), so 2-monthly water bills show as a monthly cost.
  function billMonths(bills, n) {
    var now = new Date(), months = [];
    for (var k = n - 1; k >= 0; k--) { var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)); months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), year: d.getUTCFullYear(), by: {}, notes: [] }); }
    var idx = {}; months.forEach(function (m, i) { idx[m.key] = i; });
    bills.forEach(function (b) {
      var s0 = ymd(b.start), e0 = ymd(b.end); if (!isFinite(s0) || !isFinite(e0) || e0 < s0) { s0 = e0 = ymd(b.issued); } if (!isFinite(s0)) return;
      var total = Math.round((e0 - s0) / 864e5) + 1, cur = s0;
      while (cur <= e0) {
        var d = new Date(cur), mk = d.toISOString().slice(0, 7), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1), endM = Math.min(e0, next - 864e5);
        var days = Math.round((endM - cur) / 864e5) + 1;
        if (idx[mk] != null) { var m = months[idx[mk]]; m.by[b.category] = (m.by[b.category] || 0) + b.amount * days / total; }
        cur = next;
      }
      var ek = String(b.end || b.issued).slice(0, 7); if (b.note && idx[ek] != null) months[idx[ek]].notes.push(b.note);
    });
    return months;
  }
  function billChart(months, cats) {
    var max = 1; months.forEach(function (m) { var t = 0; cats.forEach(function (c) { t += m.by[c] || 0; }); m.total = t; max = Math.max(max, t); });
    var W = 600, H = 120, gap = Math.max(2, Math.round(W / months.length * 0.3)), bw = W / months.length - gap;
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + (H + 18)); s.setAttribute('class', 'bill-chart'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Monthly household bills');
    months.forEach(function (m, i) {
      var x = i * (bw + gap), y = H;
      cats.forEach(function (c) {
        var v = m.by[c] || 0; if (!v) return; var h = v / max * (H - 4);
        var r = document.createElementNS(SVGNS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y - h); r.setAttribute('width', bw); r.setAttribute('height', Math.max(1, h)); r.setAttribute('rx', 2); r.setAttribute('fill', 'var(' + (BILLC[c] || '--orange') + ')'); s.append(r); y -= h;
      });
      var t = document.createElementNS(SVGNS, 'title'); t.textContent = m.label + ' ' + m.year + ': ' + eur(m.total) + (m.notes.length ? ' · ' + m.notes.join(' · ') : '');
      var hit = document.createElementNS(SVGNS, 'rect'); hit.setAttribute('x', x - gap / 2); hit.setAttribute('y', 0); hit.setAttribute('width', bw + gap); hit.setAttribute('height', H); hit.setAttribute('fill', 'transparent'); hit.append(t); s.append(hit);
      if (m.notes.length) { var dt = document.createElementNS(SVGNS, 'circle'); dt.setAttribute('cx', x + bw / 2); dt.setAttribute('cy', y - 6); dt.setAttribute('r', 2.2); dt.setAttribute('fill', 'var(--orange)'); s.append(dt); }
      var step = months.length > 24 ? 6 : 3;
      if (i % step === (months.length - 1) % step) { var tx = document.createElementNS(SVGNS, 'text'); tx.setAttribute('x', x + bw / 2); tx.setAttribute('y', H + 13); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('class', 'bc-lab'); tx.textContent = m.label + (m.label === 'Jan' || i === 0 ? ' ' + String(m.year).slice(2) : ''); s.append(tx); }
    });
    return s;
  }
  function billNoteEditor(bl, host) {
    var f = el('form', 'bill-note-form'); var inp = el('input'); inp.type = 'text'; inp.maxLength = 300; inp.autocomplete = 'off'; inp.value = bl.note || ''; inp.placeholder = 'One line: why it went up or down?'; inp.setAttribute('aria-label', 'Comment on this bill');
    var sv = el('button', 'go', 'Save'); sv.type = 'submit'; var cn = el('button', null, 'Cancel'); cn.type = 'button';
    cn.addEventListener('click', function () { billEdit = null; render(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var old = { note: bl.note, needs: bl.needs }; bl.note = inp.value.trim().slice(0, 300); bl.needs = false; billEdit = null; render();
      send({ kind: 'bill_note', id: bl.id, note: bl.note }, function () { bl.note = old.note; bl.needs = old.needs; });
      toast('Comment saved.');
    });
    f.append(inp, sv, cn); host.append(f); setTimeout(function () { inp.focus(); }, 0);
  }
  function billsCard() {
    var all = Array.isArray(data.bills) ? data.bills.slice() : null; if (!all || !all.length) return null;
    all.sort(function (a, b) { return String(a.end || a.issued).localeCompare(String(b.end || b.issued)) || a.id - b.id; });
    var c = card('Household bills', '--orange', 'bills');
    var cats = []; all.forEach(function (b) { if (cats.indexOf(b.category) < 0) cats.push(b.category); });
    // New bills waiting for a one-line comment (shown even with amounts hidden)
    all.filter(function (b) { return b.needs && !b.note; }).forEach(function (bl) {
      var nb = el('div', 'bill-new'); nb.append(el('b', null, 'New bill: ' + bl.provider + (moneyShown ? ', ' + eur(bl.amount) : '')));
      if (billEdit === bl.id) billNoteEditor(bl, nb);
      else { var ab = el('button', 'chip', 'Add a comment'); ab.type = 'button'; ab.addEventListener('click', function () { billEdit = bl.id; render(); }); nb.append(ab); }
      c.append(nb);
    });
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    c.append(b);
    if (!moneyShown) return c;
    // 1. latest bill per category + change vs the previous one
    var lt = el('div', 'bill-latest');
    cats.forEach(function (cat) {
      var list = all.filter(function (x) { return x.category === cat; }); var L = list[list.length - 1], P = list[list.length - 2];
      var box = el('div', 'bill-tile'); box.style.setProperty('--c', 'var(' + (BILLC[cat] || '--orange') + ')');
      box.append(el('small', null, cat + ' · ' + L.provider), el('b', null, eur(L.amount)));
      var per = fmtDate(L.start) + ' to ' + fmtDate(L.end); box.append(el('span', 'meta-l', per));
      if (P) { var d = L.amount - P.amount, pc = P.amount ? Math.round(d / P.amount * 100) : 0; box.append(el('span', 'bill-delta', (d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= ') + eur(d).replace(/^-/, '−') + (P.amount ? ' (' + (pc > 0 ? '+' : '') + pc + '%)' : '') + ' vs previous')); }
      if (L.discount) box.append(el('span', 'bill-tag', 'Discount'));
      lt.append(box);
    });
    c.append(lt);
    // 2. monthly trend
    var seg = el('div', 'seg bill-seg');
    [12, 24, 36].forEach(function (n) { var sb = el('button', billRange === n ? 'on' : null, n + ' months'); sb.type = 'button'; sb.setAttribute('aria-pressed', String(billRange === n)); sb.addEventListener('click', function () { billRange = n; render(); }); seg.append(sb); });
    var hd = el('div', 'bill-head'); hd.append(el('h4', 'ask-sub', 'Monthly cost'), seg); c.append(hd);
    c.append(billChart(billMonths(all, billRange), cats));
    var lg = el('div', 'trend-legend'); cats.forEach(function (cat) { var k = el('span', 'trend-key'); var i = el('i'); i.style.background = 'var(' + (BILLC[cat] || '--orange') + ')'; k.append(i, document.createTextNode(cat)); lg.append(k); });
    var nk = el('span', 'trend-key'); var ni = el('i', 'dotk'); nk.append(ni, document.createTextNode('has a comment')); lg.append(nk);
    c.append(lg, el('p', 'meta-l', 'Water comes every 2 months, so each bill is spread over the months it covers. Hover a bar for the total and comments.'));
    // 3 + 4. bills with comments and discount tags
    c.append(el('h4', 'ask-sub', 'All bills'));
    var from = new Date(); from.setMonth(from.getMonth() - billRange); var fromS = from.toISOString().slice(0, 10);
    var ul = el('ul', 'bill-list');
    var shown = all.slice().reverse().filter(function (x) { return String(x.end || x.issued) >= fromS; });
    var more = shown.length > 8 && !billsAll ? shown.length : 0; if (more) shown = shown.slice(0, 8);
    shown.forEach(function (bl) {
      var li = el('li'); li.style.setProperty('--c', 'var(' + (BILLC[bl.category] || '--orange') + ')');
      var top = el('div', 'bill-row'); top.append(el('i', 'bill-dot'), el('span', 'bill-when', fmtDate(bl.end || bl.issued)), el('span', 'bill-prov', bl.category + ' · ' + bl.provider + (bl.usage != null ? ' · ' + bl.usage + ' ' + bl.unit : '')));
      if (bl.discount) { var tg = el('span', 'bill-tag', 'Discount'); if (bl.discountNote) tg.title = bl.discountNote; top.append(tg); }
      top.append(el('b', 'bill-amt', eur(bl.amount)));
      li.append(top);
      if (billEdit === bl.id) billNoteEditor(bl, li);
      else {
        var nt = el('button', 'bill-note' + (bl.note ? '' : ' empty'), bl.note ? bl.note + ' ✎' : 'Add a comment ✎'); nt.type = 'button'; nt.title = 'Edit comment';
        nt.addEventListener('click', function () { billEdit = bl.id; render(); }); li.append(nt);
      }
      ul.append(li);
    });
    c.append(ul);
    if (more) { var sm = el('button', 'show-more', 'Show all ' + more); sm.type = 'button'; sm.addEventListener('click', function () { billsAll = true; render(); }); c.append(sm); }
    return c;
  }
  /* ---------- payments (Holded → Notion mirror, synced once a day by n8n; amounts hidden until Show amounts) ---------- */
  function eur0(n) { return Math.round(n || 0).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function showAmountsBtn() {
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    return b;
  }
  function paymentsCard() {
    var P = data.payments; if (!P || P.error) return null;
    var c = card('Payments', '--navy', 'payments');
    var od = P.overdue || [], up = P.upcoming || [];
    c.append(el('p', 'meta-l', (P.owed && P.owed.count ? plural(P.owed.count, 'invoice', 'invoices') + ' waiting to be paid' + (od.length ? ', ' + od.length + ' overdue.' : '.') : 'Nothing waiting to be paid.') + (P.synced ? ' From Holded, synced ' + fmtDate(P.synced) + '.' : '')));
    if (od.length) {
      c.append(el('h4', 'ask-sub', 'Overdue'));
      var ul = el('ul', 'pay-list');
      od.forEach(function (x) { var li = el('li', 'late'); li.append(el('i', 'tl red'), el('span', 'pay-no', x.no), el('span', 'pay-cl', x.client), el('span', 'pay-d', plural(x.days, 'day', 'days') + ' late')); if (moneyShown) li.append(el('b', 'pay-amt', eur(x.left))); ul.append(li); });
      c.append(ul);
    }
    c.append(showAmountsBtn());
    if (moneyShown) {
      var M = P.made || {}, st = el('div', 'stats');
      st.append(stat(eur0(M.month || 0), 'made this month'), stat(eur0(M.quarter || 0), 'this quarter'), stat(eur0(M.year || 0), 'this year'));
      c.append(el('p', 'meta-l', 'Made = invoiced before IVA, by issue date.'), st);
      if (P.months && P.months.length) c.append(bars(P.months, 0, '--navy', function (w) { return w.label + ': ' + w.count.toLocaleString('es-ES') + ' €'; }));
      var ow = el('div', 'stats'); ow.append(stat(eur0((P.owed && P.owed.total) || 0), 'still owed'), stat(eur0(P.collected_year || 0), 'collected this year'));
      c.append(ow);
      if (up.length) {
        c.append(el('h4', 'ask-sub', 'Coming due'));
        var ul2 = el('ul', 'pay-list');
        up.forEach(function (x) { var li = el('li'); li.append(el('i', 'tl grey'), el('span', 'pay-no', x.no), el('span', 'pay-cl', x.client), el('span', 'pay-d', x.due ? 'due ' + fmtDate(x.due) : 'no due date'), el('b', 'pay-amt', eur(x.left))); ul2.append(li); });
        c.append(ul2);
      }
    }
    var h = el('a', 'h-link pay-pot', 'Hacienda pot →'); h.href = '#hacienda'; h.title = 'How much to keep aside for taxes';
    var p = el('p', 'meta'); p.append(h); c.append(p);
    return c;
  }
  function haciendaView() {
    var wrap = el('div', 'focus'), P = data.payments;
    var back = el('a', 'h-link', '← Clients'); back.href = '#clients'; var bp = el('p', 'meta'); bp.append(back); wrap.append(bp);
    var c = card('Hacienda pot', '--navy', 'pot');
    if (!P || P.error || !P.tax) { c.append(el('p', 'meta-l', 'No invoice data yet. It appears after the daily Holded sync.')); wrap.append(c); return wrap; }
    c.append(el('p', 'meta-l', 'Money from your invoices that is not yours to spend: IVA you charged, plus income tax (IRPF) to set aside. Estimate before expenses, not tax advice.'));
    c.append(showAmountsBtn());
    if (!moneyShown) { wrap.append(c); return wrap; }
    P.tax.forEach(function (q) {
      var box = el('div', 'pot-q');
      box.append(el('h4', 'ask-sub', q.label + ' · pay by ' + fmtDate(q.deadline) + (q.days === 0 ? ' (today)' : ' (in ' + plural(q.days, 'day', 'days') + ')')));
      var st = el('div', 'stats');
      st.append(stat(eur(q.pot), 'keep aside'), stat(eur(q.iva), 'IVA charged (model 303)'), stat(eur(q.irpf), 'IRPF set-aside (model 130)'));
      box.append(st);
      box.append(el('p', 'meta-l', plural(q.invoices, 'invoice', 'invoices') + ', ' + eur(q.base) + ' before IVA. IRPF = 20% of that minus the ' + eur(q.retention) + ' your clients already withheld.'));
      c.append(box);
    });
    c.append(el('p', 'meta-l', 'Expenses with IVA lower the 303, and expenses lower the 130 too, so the real bill is usually smaller. Check the numbers in Holded before you file.'));
    wrap.append(c);
    return wrap;
  }
  function moneyCard() {
    var c = card('Money at a glance (monthly, from My Expenses)', '--teal', 'money');
    var m = data.money;
    if (data.demo && data.demoIncome) {
      c.append(el('p', 'meta-l', 'Income by month (€).'), bars(data.demoIncome, 0, '--teal', function (w) { return w.label + ': ' + w.count.toLocaleString('es-ES') + ' €'; }));
    }
    if (!m || !m.rows || !m.rows.length) {
      c.append(el('p', 'meta-l', 'Not connected yet. The Google connection in n8n needs the Sheets permission.'));
      return c;
    }
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    c.append(b);
    if (moneyShown) {
      var t = el('table'), thead = el('tr'); thead.append(el('th'));
      m.head.forEach(function (h) { thead.append(el('th', null, h)); }); t.append(thead);
      m.rows.forEach(function (r) {
        var tr = el('tr'); tr.append(el('td', null, r.label));
        r.values.forEach(function (v) { tr.append(el('td', 'n', v)); }); t.append(tr);
      });
      c.append(t);
    }
    return c;
  }

  function calendarLine() {
    var ev = (data.calendar || []).slice(0, 3); if (!ev.length) return null;
    var d = el('div', 'cal'); d.append(el('small', null, 'Calendar:'));
    var items = el('div', 'cal-items'); d.append(items);
    ev.forEach(function (e) {
      var t = new Date(e.start), when;
      var day = t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      when = e.allDay ? day : day + ', ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      var s = el('span'); s.append(el('b', null, when), document.createTextNode(' ' + e.title)); items.append(s);
    });
    return d;
  }

  /* ---------- chat drawer + mic (talks to n8n "pleko HQ – 5 chat") ---------- */
  var chatHist = [];
  function chatOpen(first) {
    $('chat').hidden = false; document.body.classList.add('chat-open');
    if (first && !$('chatLog').childElementCount) ask({ quick: 'attention' }, 'What needs me?');
    if (!PHONE.matches) setTimeout(function () { $('chatInput').focus(); }, 50); else sheetSnap(false);
  }
  function chatClose() { $('chat').hidden = true; document.body.classList.remove('chat-open'); }
  // Phone: the chat is a bottom sheet that snaps to half or full height (19 Dec). Drag the handle, or tap it to switch.
  var PHONE = window.matchMedia('(max-width:700px)');
  function sheetSnap(full) { var c = $('chat'); c.classList.toggle('full', !!full); c.style.height = ''; var g = c.querySelector('.grab'); if (g) g.setAttribute('aria-label', full ? 'Make chat half height' : 'Make chat full height'); }
  (function () {
    var c = $('chat'), hd = c.querySelector('header'), g = el('button', 'grab'); g.type = 'button'; g.setAttribute('aria-label', 'Make chat full height');
    hd.prepend(g);
    var y0 = 0, h0 = 0, dragging = false, moved = false, onGrab = false;
    g.addEventListener('click', function (e) { if (e.detail === 0 || !PHONE.matches) sheetSnap(!c.classList.contains('full')); }); // keyboard; taps are handled on pointerup
    hd.addEventListener('pointerdown', function (e) { if (!PHONE.matches || e.target.id === 'chatClose') return; dragging = true; moved = false; onGrab = e.target === g; y0 = e.clientY; h0 = c.getBoundingClientRect().height; c.classList.add('drag'); hd.setPointerCapture(e.pointerId); });
    hd.addEventListener('pointermove', function (e) { if (!dragging) return; var dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true; c.style.height = Math.max(120, Math.min(window.innerHeight * .92, h0 - dy)) + 'px'; });
    var end = function () {
      if (!dragging) return; dragging = false; c.classList.remove('drag'); if (!moved) { c.style.height = ''; if (onGrab) sheetSnap(!c.classList.contains('full')); return; }
      var f = c.getBoundingClientRect().height / window.innerHeight;
      if (f < .3) { c.style.height = ''; c.classList.remove('full'); chatClose(); } else sheetSnap(f > .72);
    };
    hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
    $('chatInput').addEventListener('focus', function () { if (PHONE.matches) sheetSnap(true); });
  })();
  function addMsg(role, text) {
    var m = el('div', 'msg-' + role, text); $('chatLog').append(m); m.scrollIntoView({ block: 'end' }); return m;
  }
  function addCards(cards) {
    (cards || []).slice(0, 25).forEach(function (c) {
      var box = el('div', 'ccard');
      var h = el('div', 'ch'); h.append(el('b', null, c.title || ''));
      if (c.badge) h.append(el('span', 'badge b-' + String(c.badge).toLowerCase().replace(/[^a-z]/g, ''), c.badge));
      box.append(h);
      if (c.meta) box.append(el('small', null, c.meta));
      if (c.summary) box.append(el('p', null, c.summary));
      var row = el('div', 'acts');
      if (c.link && /^https:\/\//.test(c.link)) { var a = el('a', null, (c.linkLabel || 'Open') + ' ↗'); a.href = c.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a); }
      (c.actions || []).forEach(function (ac) {
        var b = el('button', null, ac.label); b.type = 'button';
        b.addEventListener('click', function () {
          row.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          api(URLS.chat, { auth: true, body: { action: { item: c.id, do: ac.id } } }).then(function (r) {
            if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
            if (r.status !== 200) { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); toast('Not done. Try again.'); return; }
            box.classList.add('done'); row.replaceChildren(el('span', 'ok', '✓ ' + (r.body.reply || 'Done.')));
            if (ac.id === 'step_done') celebrate();
            load();
          }).catch(function () { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); toast('No connection.'); });
        });
        row.append(b);
      });
      box.append(row); $('chatLog').append(box);
    });
    var last = $('chatLog').lastElementChild; if (last) last.scrollIntoView({ block: 'end' });
  }
  // "Working on it" trail (19 Dec): real stages only. Step 1 is done the moment the request leaves; step 2 is live (orange dot) with honest seconds.
  function trail(steps) {
    var box = el('div', 'ctrail'); box.setAttribute('role', 'status');
    var done = el('div', 'ct-step ok'); done.append(el('i'), el('span', null, steps[0])); 
    var live = el('div', 'ct-step live'); var lt = el('span', null, steps[1]); var secs = el('small'); live.append(el('i'), lt, secs);
    box.append(done, live); $('chatLog').append(box); box.scrollIntoView({ block: 'end' });
    var t0 = Date.now(), iv = setInterval(function () {
      var n = Math.round((Date.now() - t0) / 1000); if (n >= 3) secs.textContent = n + ' s';
      if (n === 20 && !box.querySelector('.ct-slow')) box.append(el('div', 'ct-slow', 'Still working. Bigger asks take longer.'));
    }, 1000);
    box.stop = function () { clearInterval(iv); box.remove(); };
    return box;
  }
  function ask(body, label) {
    if (label) addMsg('user', label);
    if (body.message) chatHist.push({ role: 'user', text: body.message });
    var wait = trail(body.audio ? ['Voice note sent', 'Listening back and sorting it'] : [body.quick ? 'Asked' : 'Message sent', 'Working on it']);
    if (body.message) body.history = chatHist.slice(-7, -1);
    api(URLS.chat, { auth: true, body: body }).then(function (r) {
      wait.stop();
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200) { addMsg('assistant', 'That did not work. Try again.'); return; }
      var t = String(r.body.reply || '').slice(0, 3000);
      if (t) { addMsg('assistant', t); chatHist.push({ role: 'assistant', text: t }); }
      addCards(r.body.cards);
      if (r.body.checkin || r.body.ask) celebrate(r.body.reply);
      if (r.body.ask) asks = null;
      if (body.audio) load();
    }).catch(function () { wait.stop(); addMsg('assistant', 'No connection to pleko 360.'); });
  }
  $('chatForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('chatInput').value.trim().slice(0, 500); if (!v) return;
    $('chatInput').value = ''; ask({ message: v }, v);
  });
  $('chatClose').addEventListener('click', chatClose);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('chat').hidden) chatClose(); });
  document.querySelectorAll('[data-quick]').forEach(function (b) {
    b.addEventListener('click', function () { ask({ quick: b.getAttribute('data-quick') }, b.textContent); });
  });

  var rec = null;
  function micButton() {
    var b = el('button', 'mic' + (rec ? ' on' : ''), null); b.type = 'button'; b.id = 'micBtn';
    b.setAttribute('aria-label', rec ? 'Stop recording' : 'Record a voice note'); b.title = b.getAttribute('aria-label');
    {
      var sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '20'); sv.setAttribute('height', '20'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('class', 'mic-ico');
      [['rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }]].forEach(function (d) { var n = document.createElementNS(SVGNS, d[0]); Object.keys(d[1]).forEach(function (k) { n.setAttribute(k, d[1][k]); }); sv.append(n); });
      b.append(sv);
    }
    b.addEventListener('click', toggleMic); return b;
  }
  function setMicState() { var o = $('micBtn'); if (o) o.replaceWith(micButton()); var dm = document.querySelector('.dock .dmic'); if (dm) dm.classList.toggle('on', !!rec); }
  // Phone dock: thumb-reach navigation + mic + chat (shown only on narrow screens by CSS).
  function dockIcon(paths) {
    var sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('aria-hidden', 'true');
    paths.forEach(function (d) { var n = document.createElementNS(SVGNS, d[0]); Object.keys(d[1]).forEach(function (k) { n.setAttribute(k, d[1][k]); }); sv.append(n); });
    return sv;
  }
  function renderDock(view) {
    var d = document.querySelector('.dock');
    if (!d) { d = el('div', 'dock'); d.setAttribute('role', 'navigation'); d.setAttribute('aria-label', 'Quick actions'); document.body.append(d); document.body.classList.add('has-dock'); }
    d.replaceChildren();
    var item = function (href, label, icon, on) { var a = el('a', on ? 'on' : null); a.href = href; a.append(dockIcon(icon), el('span', null, label)); if (on) a.setAttribute('aria-current', 'page'); return a; };
    d.append(item('#overview', 'Today', [['path', { d: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z' }]], view === 'overview'));
    d.append(item('#tasks', 'Plan', [['path', { d: 'M9 6h11M9 12h11M9 18h11' }], ['path', { d: 'M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' }]], view === 'tasks'));
    var m = el('button', 'dmic' + (rec ? ' on' : '')); m.type = 'button'; m.setAttribute('aria-label', 'Record a voice note');
    m.append(dockIcon([['rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }]]));
    m.addEventListener('click', toggleMic); d.append(m);
    var c = el('button', null); c.type = 'button'; c.append(dockIcon([['path', { d: 'M4 5h16v11H9l-5 4z' }]]), el('span', null, 'Chat'));
    c.addEventListener('click', function () { if ($('chat').hidden) chatOpen(true); else chatClose(); }); d.append(c);
    d.append(item('#me', 'Me', [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6' }]], view === 'me'));
  }
  function toggleMic() {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('This browser cannot record.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
      var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0] || '';
      var r = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      var chunks = [], AC = window.AudioContext || window.webkitAudioContext, ctx = AC ? new AC() : null, an = null, buf = null;
      if (ctx) { an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); buf = new Float32Array(an.fftSize); if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); }
      var start = Date.now(), lastLoud = start, heard = false, live = false;
      (function watch() {
        if (r.state !== 'recording') return;
        var now = Date.now();
        if (an) {
          an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          var lvl = Math.sqrt(sum / buf.length); if (lvl > 0) live = true;
          if (lvl > 0.015) { heard = true; lastLoud = now; }
          // Auto-stop only when the level meter really works (iPhone can return silence here); pauses to think are fine up to 3.5 s.
          if (live && heard && now - lastLoud > 3500) { r.stop(); return; }
          if (live && !heard && now - start > 20000) { r.stop(); return; }
        }
        if (now - start > 180000) { r.stop(); return; }
        setTimeout(watch, 100);
      })();
      r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      r.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); }); if (ctx) ctx.close();
        rec = null; setMicState();
        var blob = new Blob(chunks, { type: (r.mimeType || mime || 'audio/webm') });
        if (blob.size < 2000) { toast('I did not hear anything.'); return; }
        var fr = new FileReader();
        fr.onload = function () {
          var data64 = String(fr.result).split(',')[1] || '';
          chatOpen(false); ask({ audio: { mime: blob.type, data: data64 } }, 'Voice note');
        };
        fr.readAsDataURL(blob);
      };
      rec = r; r.start(250); setMicState(); toast('Listening… tap the mic again to stop.');
    }).catch(function () { toast('Microphone blocked. Allow it in the address bar.'); });
  }

  /* ---------- out days (Monday plan + this week's planned days): wording from n8n after login ---------- */
  var outd = null, OUT_KEY = 'pleko-hq-outd';
  function outLater(wk) { try { localStorage.setItem(OUT_KEY, wk); } catch (e) {} }
  function outSkipped(wk) { try { return localStorage.getItem(OUT_KEY) === wk; } catch (e) { return false; } }
  function outdLoad(body, then) {
    var done = function () { if (then) { then(); then = null; } };
    api(URLS.chat, { auth: true, body: body || { quick: 'outdays' } }).then(function (r) {
      done();
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200 || !r.body) { if (body) toast('That did not save. Try again.'); return; }
      outd = r.body.outdays || null; outdRender();
      if (body && r.body.celebrate) celebrate(r.body.reply);
    }).catch(function () { done(); if (body) toast('No connection to pleko 360.'); });
  }
  function outdRender() {
    var box = $('outd'); box.replaceChildren();
    var view = currentView();
    var o = outd;
    if (!o || view !== 'overview') { box.hidden = true; return; }
    var f = o.form && Array.isArray(o.form.days) && o.form.days.length ? o.form : null;
    var day = String(o.week || madridNow().day).slice(0, 10); if (f && outSkipped(day)) f = null;
    var planned = Array.isArray(o.planned) ? o.planned : [];
    if (!f && !planned.length) { box.hidden = true; return; }
    box.hidden = false;
    box.append(el('b', 'outd-t', String(o.title || '').slice(0, 60)));
    if (planned.length) {
      var ul = el('ul', 'outd-list');
      planned.slice(0, 7).forEach(function (p) {
        var li = el('li', p.today ? 'today' : p.past ? 'past' : null);
        li.append(el('span', 'outd-d', String(p.day || '')), el('span', null, String(p.place || '')));
        if (p.today && o.todayLabel) li.append(el('em', null, String(o.todayLabel)));
        ul.append(li);
      });
      box.append(ul);
    }
    if (!f) return;
    if (f.intro) box.append(el('p', 'meta-l', String(f.intro).slice(0, 200)));
    var labels = Array.isArray(f.dayLabel) ? f.dayLabel.slice(0, 2) : ['Day 1'];
    var picks = labels.map(function () { return { day: '', place: '' }; });
    labels.forEach(function (lb, ix) {
      var w = el('div', 'eve-f'); w.append(el('label', null, String(lb).slice(0, 30)));
      var dr = el('div', 'eve-chips');
      f.days.slice(0, 6).forEach(function (d) {
        var b = el('button', null, String(d.label || '').slice(0, 12)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; dr.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(on)); picks[ix].day = on ? String(d.value) : ''; });
        dr.append(b);
      });
      var pr = el('div', 'eve-chips'); var inp = el('input'); inp.type = 'text'; inp.maxLength = 60; inp.autocomplete = 'off'; inp.placeholder = String(f.placeholder || ''); inp.setAttribute('aria-label', String(f.placeholder || ''));
      (Array.isArray(f.places) ? f.places : []).slice(0, 5).forEach(function (pl) {
        var b = el('button', null, String(pl).slice(0, 20)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; pr.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(on)); inp.value = on ? String(pl) : ''; picks[ix].place = inp.value; });
        pr.append(b);
      });
      inp.addEventListener('input', function () { picks[ix].place = inp.value; });
      w.append(dr, pr, inp); box.append(w);
    });
    var go = el('div', 'eve-go');
    var sb = el('button', 'eve-save', String(f.save || 'Save').slice(0, 24)); sb.type = 'button';
    var lt = el('button', 'eve-later', String(f.later || 'Later').slice(0, 24)); lt.type = 'button';
    lt.addEventListener('click', function () { outLater(day); outdRender(); });
    sb.addEventListener('click', function () {
      var days = picks.filter(function (p) { return p.day; }).map(function (p) { return { day: p.day, place: p.place.trim().slice(0, 60) }; });
      if (!days.length) { toast('Pick a day first.'); return; }
      sb.disabled = true; outdLoad({ outdays: { days: days } });
    });
    go.append(sb, lt); box.append(go);
    if (o.tip) box.append(el('p', 'meta-l', String(o.tip).slice(0, 160)));
  }

  /* ---------- evening card: wording comes from n8n after login ---------- */
  var EVE_KEY = 'pleko-hq-eve';
  function madridNow() {
    var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + '-' + p.month + '-' + p.day, mins: (+p.hour % 24) * 60 + (+p.minute) };
  }
  function eveSkipped(day) { try { return localStorage.getItem(EVE_KEY) === day; } catch (e) { return false; } }
  function eveSkip(day) { try { localStorage.setItem(EVE_KEY, day); } catch (e) {} var b = $('eve'); b.hidden = true; b.replaceChildren(); }
  function maybeEvening(force) {
    var n = madridNow(), box = $('eve');
    if (!force && (eveSkipped(n.day) || !box.hidden || Date.now() - (maybeEvening.at || 0) < 10 * 60 * 1000)) return;
    maybeEvening.at = Date.now();
    api(URLS.chat, { auth: true, body: { quick: 'evening' } }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200 || !r.body || !r.body.form || !Array.isArray(r.body.form.fields)) { if (r.status === 200 && n.mins < 20 * 60 + 30) { eveWait(n); return; } if (force) toast('Already done for today.'); return; }
      evening(r.body.form, n.day);
    }).catch(function () {});
  }
  // Before 20:30 the check-in isn't open yet: after 17:00 say so quietly (so it doesn't look broken), and open it by itself at 20:30 if HQ is still open.
  function eveWait(n) {
    var box = $('eve'); clearTimeout(eveWait.t);
    if (n.mins >= 17 * 60) { var w = el('p', 'eve-wait', 'Evening check-in opens at 20:30.'); box.replaceChildren(w); box.classList.add('waiting'); box.hidden = false; }
    eveWait.t = setTimeout(function () { box.hidden = true; box.replaceChildren(); box.classList.remove('waiting'); maybeEvening.at = 0; maybeEvening(); }, ((20 * 60 + 30) - n.mins) * 60000 + 30000);
  }
  function evening(f, day) {
    var box = $('eve'), val = {};
    clearTimeout(eveWait.t); box.classList.remove('waiting'); box.replaceChildren(); box.hidden = false;
    var h = el('div', 'eve-h'); h.append(el('b', null, String(f.title || '').slice(0, 80)));
    var x = el('button', 'eve-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', String(f.later || 'Close')); x.addEventListener('click', function () { eveSkip(day); });
    h.append(x); box.append(h);
    if (f.intro) box.append(el('p', 'eve-intro', String(f.intro).slice(0, 160)));
    f.fields.slice(0, 12).forEach(function (fd) {
      var k = String(fd.key || ''); if (!/^[a-z]{1,20}$/.test(k)) return;
      if (k === 'outplan' && outd && Array.isArray(outd.planned) && outd.planned.length >= 2) return;
      var w = el('div', 'eve-f'); w.append(el('label', null, String(fd.label || '').slice(0, 80)));
      if (fd.type === 'scale') {
        var row = el('div', 'eve-scale');
        for (var i = fd.min || 1; i <= (fd.max || 5); i++) (function (v) {
          var b = el('button', null, String(v)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () { val[k] = v; row.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); });
          row.append(b);
        })(i);
        w.append(row);
        if (fd.low || fd.high) { var lh = el('div', 'eve-lh'); lh.append(el('span', null, String(fd.low || '')), el('span', null, String(fd.high || ''))); w.append(lh); }
      } else if (fd.type === 'chips') {
        var cr = el('div', 'eve-chips'); var one = fd.single === true; val[k] = one ? '' : [];
        (fd.options || []).slice(0, 12).forEach(function (o) {
          var b = el('button', null, String(o).slice(0, 30)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            var on = b.getAttribute('aria-pressed') !== 'true';
            if (one) { cr.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(on)); val[k] = on ? String(o) : ''; return; }
            b.setAttribute('aria-pressed', String(on)); val[k] = on ? val[k].concat([String(o)]) : val[k].filter(function (z) { return z !== String(o); });
          });
          cr.append(b);
        });
        w.append(cr);
      } else if (fd.type === 'step') {
        var open = (data && data.steps || []).filter(function (s) { return !s.done; }).slice(0, 6);
        if (!open.length) return;
        var sr = el('div', 'eve-chips');
        open.forEach(function (s) {
          var b = el('button', null, s.title.slice(0, 50)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; sr.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(on)); val[k] = on ? s.id : ''; });
          sr.append(b);
        });
        w.append(sr);
      } else {
        var inp = el('input'); inp.type = 'text'; inp.maxLength = Math.min(+fd.max || 200, 500); inp.autocomplete = 'off';
        inp.addEventListener('input', function () { val[k] = inp.value; }); w.append(inp);
      }
      box.append(w);
    });
    var go = el('div', 'eve-go');
    var sb = el('button', 'eve-save', String(f.submit || 'Save').slice(0, 20)); sb.type = 'button';
    var lt = el('button', 'eve-later', String(f.later || 'Later').slice(0, 20)); lt.type = 'button';
    lt.addEventListener('click', function () { eveSkip(day); });
    sb.addEventListener('click', function () {
      var req = f.fields.filter(function (fd) { return fd.required && (val[fd.key] == null || val[fd.key] === ''); });
      if (req.length) { toast('Pick a number first.'); return; }
      var stepId = val.step || ''; var out = {}; Object.keys(val).forEach(function (q) { if (q !== 'step') out[q] = val[q]; }); out.form = String(f.id || '').slice(0, 40);
      sb.disabled = true;
      api(URLS.chat, { auth: true, body: { checkin: out } }).then(function (r) {
        if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
        if (r.status !== 200 || !r.body || !r.body.ok) { sb.disabled = false; toast((r.body && r.body.reply) || 'Not saved. Try again.'); return; }
        eveSkip(day); celebrate(r.body.reply);
        if (stepId) api(URLS.chat, { auth: true, body: { action: { item: stepId, do: 'step_tomorrow' } } }).then(function () { load(); });
      }).catch(function () { sb.disabled = false; toast('No connection to pleko 360.'); });
    });
    go.append(sb, lt); box.append(go);
  }

  /* ---------- waiting for your OK (19 Dec 2026) ----------
     Things an agent prepared that only Alex can release. Data from n8n: data.approvals = { outreach: [...], questions: [...], telegram }.
     Outreach: Alex sends the message, then taps I sent it / Not now / Skip (same answers as the Telegram card, which shrinks too).
     Client questions: the approval form lives in Telegram, so HQ only links there. One orange dot on the label, nothing else orange. */
  function okSection(view) {
    var box = $('oks'); if (!box) return; box.replaceChildren();
    var A = data.approvals || {};
    var outreach = (A.outreach || []).filter(function (o) { return !o.gone; }), questions = (A.questions || []);
    var decisions = (A.decisions || []).filter(function (d) { return !d.gone; });
    if (view !== 'overview') { box.hidden = true; return; }
    var items = []; // one card open at a time, the rest wait as quiet chips
    var tg = /^https:\/\/t\.me\/[A-Za-z0-9_]{5,}$/.test(A.telegram || '') ? A.telegram : '';
    outreach.forEach(function (o) {
      var c = el('article', 'okc');
      var top = el('div', 'okc-top'); top.append(el('b', null, 'Message to ' + o.person));
      var meta = el('span', 'okc-meta'); if (o.channel) meta.append(el('span', 'pill', o.channel)); meta.append(el('span', 'pill', 'Outreach agent')); top.append(meta);
      c.append(top);
      if (o.why) c.append(el('p', 'okc-why', o.why));
      if (o.draft) { var pv = el('div', 'okc-prev'); o.draft.split(/\n{2,}/).forEach(function (para) { pv.append(el('p', null, para)); }); c.append(pv); }
      var acts = el('div', 'okc-acts');
      var copy = el('button', 'okc-btn line', 'Copy draft'); copy.type = 'button';
      copy.addEventListener('click', function () { try { navigator.clipboard.writeText(o.draft || '').then(function () { toast('Draft copied. Send it, then tap I sent it.'); }, function () { toast('Could not copy. Select the text instead.'); }); } catch (e) { toast('Could not copy. Select the text instead.'); } });
      var sent = el('button', 'okc-btn main', 'I sent it ✓'); sent.type = 'button';
      var later = el('button', 'okc-btn line', 'Not now'); later.type = 'button'; later.title = 'Back in a week';
      var skip = el('button', 'okc-quiet', 'Skip 30 days'); skip.type = 'button';
      [[sent, 's', 'Logged in your asks. Nice.'], [later, 'l', 'Okay, back in a week.'], [skip, 'k', 'Skipped for 30 days.']].forEach(function (b) {
        b[0].addEventListener('click', function () {
          o.gone = true; render();
          if (b[1] === 's') celebrate(b[2]); else toast(b[2]);
          send({ kind: 'outreach', id: o.id, act: b[1] }, function () { o.gone = false; });
        });
      });
      acts.append(sent, copy, later, skip); c.append(acts); items.push(['Message to ' + o.person, c]);
    });
    if (questions.length) {
      var q = el('article', 'okc');
      var qt = el('div', 'okc-top'); qt.append(el('b', null, questions.length === 1 ? 'A client question waits for you' : questions.length + ' client questions wait for you'));
      var qm = el('span', 'okc-meta'); qm.append(el('span', 'pill', 'Question desk')); qt.append(qm); q.append(qt);
      var ul = el('ul', 'okc-list');
      questions.slice(0, 5).forEach(function (x) { var li = el('li'); li.append(el('span', null, x.subject || '(no subject)')); if (x.at) li.append(el('small', null, agoText(x.at))); ul.append(li); });
      q.append(ul);
      q.append(el('p', 'okc-why', 'Nothing goes to the client until you choose in Telegram.'));
      var qa = el('div', 'okc-acts');
      if (tg) { var go = el('a', 'okc-btn main', 'Review in Telegram ↗'); go.href = tg; go.target = '_blank'; go.rel = 'noopener noreferrer'; qa.append(go); }
      q.append(qa); items.push([questions.length === 1 ? 'Client question' : questions.length + ' client questions', q]);
    }
    /* Decisions waiting on Alex (23 Dec 2026): rows of Kind Decision in Notion "pleko HQ". One at a time, the rest behind a quiet link.
       "Not today" only moves it to the back for this browser session; "Decided" ticks the row like a step. */
    if (decisions.length) {
      var skip = 0; try { skip = parseInt(sessionStorage.getItem('hq-dec-skip') || '0', 10) || 0; } catch (e) { skip = 0; }
      var d = decisions[skip % decisions.length];
      var dc = el('article', 'okc');
      var dt = el('div', 'okc-top'); dt.append(el('b', null, d.title));
      var dm = el('span', 'okc-meta'); if (d.lane) dm.append(el('span', 'pill', d.lane)); dm.append(el('span', 'pill', 'Your call')); dt.append(dm); dc.append(dt);
      if (d.note) dc.append(el('p', 'okc-why', d.note));
      var da = el('div', 'okc-acts');
      var okUrl = function (u) { return /^https:\/\/(claude\.ai|app\.notion\.com|www\.notion\.so|github\.com|360\.pleko\.es|pleko\.es)\//.test(u || ''); };
      if (okUrl(d.link)) { var open = el('a', 'okc-btn main', 'Open it ↗'); open.href = d.link; open.target = '_blank'; open.rel = 'noopener noreferrer'; da.append(open); }
      var dec = el('button', 'okc-btn line', 'Decided ✓'); dec.type = 'button';
      dec.addEventListener('click', function () {
        d.gone = true; render(); celebrate('Decided. One less open loop.');
        send({ kind: 'step', id: d.id, done: true }, function () { d.gone = false; });
      });
      da.append(dec);
      if (decisions.length > 1) {
        var nt = el('button', 'okc-btn line', 'Not today'); nt.type = 'button'; nt.title = 'Show another one';
        nt.addEventListener('click', function () { try { sessionStorage.setItem('hq-dec-skip', String(skip + 1)); } catch (e) {} render(); });
        var more = el('button', 'okc-quiet', (decisions.length - 1) + ' more waiting'); more.type = 'button';
        var ul2 = el('ul', 'okc-list'); ul2.hidden = true;
        decisions.forEach(function (x) { if (x === d) return; var li = el('li'); if (okUrl(x.link)) { var a = el('a', null, x.title); a.href = x.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); } else li.append(el('span', null, x.title)); if (x.lane) li.append(el('small', null, x.lane)); ul2.append(li); });
        more.addEventListener('click', function () { ul2.hidden = !ul2.hidden; });
        da.append(nt, more); dc.append(da, ul2);
      } else dc.append(da);
      items.push([decisions.length === 1 ? 'Your call' : decisions.length + ' calls to make', dc]);
    }
    function simple(title, pill, why, list, btn, href, fn) {
      var c = el('article', 'okc');
      var t = el('div', 'okc-top'); t.append(el('b', null, title)); var m = el('span', 'okc-meta'); m.append(el('span', 'pill', pill)); t.append(m); c.append(t);
      if (list && list.length) { var ul = el('ul', 'okc-list'); list.slice(0, 5).forEach(function (x) { var li = el('li'); li.append(el('span', null, x[0])); if (x[1]) li.append(el('small', null, x[1])); ul.append(li); }); c.append(ul); }
      if (why) c.append(el('p', 'okc-why', why));
      var a = el('div', 'okc-acts'), b;
      if (href) { b = el('a', 'okc-btn main', btn); b.href = href; } else { b = el('button', 'okc-btn main', btn); b.type = 'button'; b.addEventListener('click', fn); }
      a.append(b); c.append(a); return c;
    }
    var pod = (data.payments && data.payments.overdue) || [];
    if (pod.length) items.push([plural(pod.length, 'invoice', 'invoices') + ' overdue', simple(plural(pod.length, 'invoice', 'invoices') + ' overdue', 'Money', 'A short, friendly reminder usually does it.', null, 'Open Clients →', '#clients')]);
    var bad = (data.resources || []).filter(function (x) { return x.status === 'Broken' || x.status === 'Attention'; });
    if (bad.length) {
      var brk = bad.filter(function (x) { return x.status === 'Broken'; }).length;
      var bt = brk ? plural(brk, 'thing', 'things') + ' broken' + (bad.length > brk ? ', ' + (bad.length - brk) + ' to check' : '') : plural(bad.length, 'thing', 'things') + ' to check';
      items.push([bt, simple(bt, 'Tools', null, bad.map(function (x) { return [x.title, x.status === 'Broken' ? 'Broken' : 'Check']; }), 'Open Tools →', '#resources')]);
    }
    if (data.inbox) items.push([plural(data.inbox, 'note', 'notes') + ' to sort', simple(plural(data.inbox, 'note', 'notes') + ' in your inbox', 'Inbox', 'Voice notes and ideas that have no home yet.', null, 'Sort them in chat', '', function () { chatOpen(false); ask({ quick: 'attention' }, 'What needs me?'); })]);
    var ty = ((data.orbit || {}).thanks || []).filter(function (x) { return !x.gone; });
    if (ty.length) items.push([plural(ty.length, 'thank-you', 'thank-yous'), simple(plural(ty.length, 'thank-you', 'thank-yous') + ' to send', 'People', null, ty.map(function (x) { return [x.person, x.occasion || '']; }), 'Open People →', '#people')]);
    /* Suggestions (24 Dec 2026): ideas an assistant left in Notion "pleko HQ" (Kind Suggestion). One chip, one card at a time, last in the stack.
       Only Alex's tap promotes one: Keep turns the row into a normal step, Bin ticks it done. Nothing piles up and nothing is counted against anyone. */
    var sugs = (Array.isArray(data.suggestions) ? data.suggestions : []).filter(function (x) { return !x.gone; });
    if (sugs.length) {
      var sk = 0; try { sk = parseInt(sessionStorage.getItem('hq-sug-skip') || '0', 10) || 0; } catch (e) { sk = 0; }
      var sg = sugs[sk % sugs.length], sc = el('article', 'okc');
      var stp = el('div', 'okc-top'); stp.append(el('b', null, sg.title));
      var sm = el('span', 'okc-meta'); if (sg.source) sm.append(el('span', 'pill', 'From ' + sg.source)); sm.append(el('span', 'pill', 'Suggestion')); stp.append(sm); sc.append(stp);
      if (sg.note) sc.append(el('p', 'okc-why', sg.note));
      var sa = el('div', 'okc-acts');
      var keep = el('button', 'okc-btn main', 'Keep as a step'); keep.type = 'button';
      keep.addEventListener('click', function () { sg.gone = true; render(); toast('Kept. It is on your plan now.'); send({ kind: 'suggest_keep', id: sg.id }, function () { sg.gone = false; }); });
      var bin = el('button', 'okc-btn line', 'Bin it'); bin.type = 'button';
      bin.addEventListener('click', function () { sg.gone = true; render(); toast('Binned. Nothing else to do.'); send({ kind: 'step', id: sg.id, done: true }, function () { sg.gone = false; }); });
      sa.append(keep, bin);
      if (sugs.length > 1) { var sl = el('button', 'okc-quiet', 'Show another'); sl.type = 'button'; sl.addEventListener('click', function () { try { sessionStorage.setItem('hq-sug-skip', String(sk + 1)); } catch (e) {} render(); }); sa.append(sl); }
      sc.append(sa);
      items.push([plural(sugs.length, 'suggestion', 'suggestions'), sc]);
    }
    if (!items.length) { box.hidden = true; return; }
    box.hidden = false;
    var at = 0; try { at = parseInt(sessionStorage.getItem('hq-need-i') || '0', 10) || 0; } catch (e) { at = 0; }
    if (at >= items.length) at = 0;
    var head = el('div', 'ok-head'); var lab = el('p', 'ok-k'); lab.append(el('i'), document.createTextNode('Needs you'));
    head.append(lab, el('span', 'ok-n', String(items.length))); box.append(head);
    box.append(items[at][1]);
    if (items.length > 1) {
      var rest = el('div', 'need-rest'); rest.append(el('small', null, 'After that:'));
      items.forEach(function (it, i) {
        if (i === at) return;
        var b = el('button', 'chip need-chip', it[0]); b.type = 'button';
        b.addEventListener('click', function () { try { sessionStorage.setItem('hq-need-i', String(i)); } catch (e) {} fxSwap = 'need'; render(); });
        rest.append(b);
      });
      box.append(rest);
    }
  }
  /* Security notices (29 Dec 2026): account-safety emails (new sign-in, passkey, password changed) used to ping Telegram.
     Now the email agent files them as category Security and this quiet box lists the last 7 days, folded, on Today only.
     "Got it" hides what is shown now, in this browser only; a newer notice brings the box back. No red, no counting against anyone. */
  function securityBox() {
    var all = (Array.isArray(data.security) ? data.security : []);
    var seen = ''; try { seen = localStorage.getItem('pleko-360-sec-seen') || ''; } catch (e) { seen = ''; }
    var list = all.filter(function (x) { return x && x.at && x.at > seen; });
    if (!list.length) return null;
    var d = el('details', 'secbox'), sm = el('summary'), k = el('span', 'secbox-k', 'Security notices');
    sm.append(k, el('small', null, plural(list.length, 'notice', 'notices') + ' this week, nothing to do unless it was not you'));
    d.append(sm);
    var ul = el('ul', 'okc-list');
    list.forEach(function (x) {
      var li = el('li'); li.append(el('span', null, x.what || x.title || 'Security notice'));
      var meta = [x.from, agoText(x.at)].filter(Boolean).join(' · ');
      if (meta) li.append(el('small', null, meta));
      if (x.link && /^https:\/\/mail\.google\.com\//.test(x.link)) { var a = el('a', 'secbox-a', 'Open in Gmail ↗'); a.href = x.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); }
      ul.append(li);
    });
    d.append(ul);
    var got = el('button', 'okc-btn line', 'Got it, hide these'); got.type = 'button';
    got.addEventListener('click', function () { try { localStorage.setItem('pleko-360-sec-seen', list[0].at); } catch (e) {} render(); toast('Hidden until a new one arrives.'); });
    d.append(got);
    return d;
  }
  function agoText(iso) {
    var m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (!isFinite(m)) return '';
    return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago';
  }

  /* ---------- v82 (24 Dec 2026): one queue, three doors. Six tabs, the header band only on Today, one "Needs you" stack. ---------- */
  var NAV = [['overview', 'Today'], ['tasks', 'Plan'], ['clients', 'Clients'], ['people', 'People'], ['me', 'Me'], ['more', 'More']];
  var ALIAS = { personal: 'me', live: 'resources', more: 'calendar' }; // old links keep working
  var TAB_OF = { overview: 'overview', tasks: 'tasks', pleko: 'tasks', home: 'tasks', clients: 'clients', hacienda: 'clients', people: 'people', me: 'me', calendar: 'more', resources: 'more', money: 'more' };
  function currentView() {
    var v = (location.hash || '#overview').slice(1);
    if (ALIAS[v]) v = ALIAS[v];
    return TAB_OF[v] ? v : 'overview';
  }
  function subNav(items, view, label) {
    var n = el('div', 'subnav'); n.setAttribute('role', 'navigation'); n.setAttribute('aria-label', label);
    items.forEach(function (v) { var a = el('a', null, v[1]); a.href = '#' + v[0]; if (view === v[0]) a.setAttribute('aria-current', 'page'); if (v[2]) a.prepend(v[2]); n.append(a); });
    return n;
  }
  function nowSkips() { try { var o = JSON.parse(sessionStorage.getItem('hq-now-skip') || '{}'); return o.day === data.today && Array.isArray(o.ids) ? o.ids : []; } catch (e) { return []; } }
  function nowStep() {
    var open = data.steps.filter(function (s) { return !s.done; }), sk = nowSkips();
    return open.filter(function (s) { return sk.indexOf(s.id) < 0; })[0] || open[0] || null;
  }
  var nowTick = null;
  function nowCard(box, nx) {
    if (nx && nightNow()) { closedCard(box, nx); return; }
    var tk = nx ? takeover() : null; if (tk) { takeCard(box, tk); return; }
    box.append(el('small', null, 'Now'));
    if (!nx) { box.append(el('b', null, 'Every step ticked. Ask Claude for the next list.')); return; }
    var nid = String(nx.id || '').replace(/-/g, ''), page = /^[0-9a-f]{32}$/.test(nid) ? 'https://www.notion.so/' + nid : '';
    var act = /^https:\/\//.test(nx.link || '') ? nx.link : page;
    if (page) { var a = el('a', 'next-link'); a.href = page; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = 'Open in Notion'; a.append(el('b', null, nx.title + ' ↗')); var q = quickTag(nx); if (q) a.append(q); box.append(a); }
    else box.append(el('b', null, nx.title));
    var sp = el('span');
    if (nx.when) { var lt = lateness(nx); sp.append(el('em', lt || null, nx.when + (lt === 'late' ? ' · overdue' : lt === 'due' ? ' · now' : ''))); }
    var st = null; try { st = JSON.parse(sessionStorage.getItem('hq-now-start') || 'null'); } catch (e) { st = null; }
    if (st && st.id === nx.id && Date.now() - st.t < 36e5) {
      var tm = el('span', 'now-timer'); tm.setAttribute('role', 'timer');
      var draw = function () {
        if (!tm.isConnected && nowTick) { clearInterval(nowTick); nowTick = null; return; }
        var left = 300 - Math.floor((Date.now() - st.t) / 1000);
        if (left <= 0) { tm.textContent = 'Five minutes in. Keep going, or tick it.'; if (nowTick) { clearInterval(nowTick); nowTick = null; } }
        else tm.textContent = 'First 5 minutes: ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      };
      draw(); sp.append(tm); later(function () { if (!nowTick && tm.isConnected) nowTick = setInterval(draw, 1000); });
    } else if (!nx.when) sp.append(document.createTextNode('First 5 minutes only.'));
    box.append(sp);
    var acts = el('div', 'now-acts');
    if (act) {
      var go = el('a', 'okc-btn main', 'Start ↗'); go.href = act; go.target = '_blank'; go.rel = 'noopener noreferrer'; go.title = 'Opens it and starts a 5 minute timer';
      go.addEventListener('click', function () { try { sessionStorage.setItem('hq-now-start', JSON.stringify({ id: nx.id, t: Date.now() })); } catch (e) {} setTimeout(render, 50); });
      acts.append(go);
    }
    var dn = el('button', 'okc-btn line', 'Done ✓'); dn.type = 'button'; dn.title = 'Tick this step (Undo for 7 seconds)'; dn.addEventListener('click', function () { fxDone(dn, nx); }); acts.append(dn); // Alex 14 Dec: "Done" here must tick the step
    if (data.steps.filter(function (s) { return !s.done; }).length > 1) {
      var nt = el('button', 'okc-quiet', 'Not today'); nt.type = 'button'; nt.title = 'Show the next step instead. It stays in your plan.';
      nt.addEventListener('click', function () { var ids = nowSkips(); ids.push(nx.id); try { sessionStorage.setItem('hq-now-skip', JSON.stringify({ day: data.today, ids: ids })); } catch (e) {} fxSwap = 'next'; render(); toast('Okay. Here is the next one.'); });
      acts.append(nt);
    }
    var pl = el('a', 'all-link', 'Plan →'); pl.href = '#tasks'; acts.append(pl);
    box.append(acts);
  }
  /* v86 (24 Dec 2026): the Now card follows the clock. From 20:30 to 05:00 (Madrid) it stops offering work: "Day closed", what comes next, and the check-in.
     "Show it now" brings the step back for this visit (sessionStorage hq-now-night, 6 hours). Same wording as the Telegram "Day closed" message. */
  function nightNow() {
    var m = madridNow().mins; if (!(m >= 20 * 60 + 30 || m < 5 * 60)) return false;
    var t = 0; try { t = +sessionStorage.getItem('hq-now-night') || 0; } catch (e) { t = 0; }
    return Date.now() - t > 6 * 36e5;
  }
  function closedCard(box, nx) {
    box.append(el('small', null, 'Day closed'));
    box.append(el('b', null, 'Enough for today.'));
    var sp = el('span'); sp.append(document.createTextNode('Next up when you are back: ' + nx.title)); box.append(sp);
    var acts = el('div', 'now-acts'), mn = madridNow();
    if (!eveSkipped(mn.day) && mn.mins >= 20 * 60 + 30) {
      var ci = el('button', 'okc-btn main', 'Evening check-in'); ci.type = 'button'; ci.title = 'One minute, then you are done';
      ci.addEventListener('click', function () { maybeEvening(true); var e = $('eve'); if (e && e.scrollIntoView) later(function () { e.scrollIntoView({ block: 'start', behavior: fxCalm() ? 'auto' : 'smooth' }); }); });
      acts.append(ci);
    }
    var sh = el('button', 'okc-quiet', 'Show it now'); sh.type = 'button'; sh.title = 'Bring the step back for this visit';
    sh.addEventListener('click', function () { try { sessionStorage.setItem('hq-now-night', String(Date.now())); } catch (e) {} fxSwap = 'next'; render(); });
    acts.append(sh);
    var pl = el('a', 'all-link', 'Plan →'); pl.href = '#tasks'; acts.append(pl);
    box.append(acts);
  }
  /* v87 (Alex chose "Afternoon ask and Friday review"): two more takeovers of the Now card. Friday from 16:00 = weekly review of parked ideas;
     weekdays from 15:00 = the one ask of the day (until the week's goal is met). Each has "done for today" (localStorage pleko-360-take) and "Show my step" (this visit only). */
  function takeGone(key, store) { try { var o = JSON.parse(store.getItem('pleko-360-take') || 'null'); return !!(o && o.day === madridNow().day && o.keys.indexOf(key) >= 0); } catch (e) { return false; } }
  function takeHide(key, store) { try { var d = madridNow().day, o = JSON.parse(store.getItem('pleko-360-take') || 'null'); if (!o || o.day !== d) o = { day: d, keys: [] }; o.keys.push(key); store.setItem('pleko-360-take', JSON.stringify(o)); } catch (e) {} }
  function takeover() {
    var mn = madridNow(), wd = new Date(mn.day + 'T12:00:00').getDay(), free = function (k) { return !takeGone(k, localStorage) && !takeGone(k, sessionStorage); };
    if (wd === 5 && mn.mins >= 16 * 60 && free('review')) {
      var lot = (data.links || []).filter(function (l) { return /park/i.test(l.title || '') && /^https:\/\//.test(l.url || ''); })[0], n = Number(data.parked) || 0;
      return { key: 'review', label: 'Friday review', title: 'Look back at the week, then pick from the parking lot.', sub: n + (n === 1 ? ' parked idea is' : ' parked ideas are') + ' waiting. Pick one at most, leave the rest parked.', go: lot ? 'Open the parking lot ↗' : 'Open the plan', href: lot ? lot.url : '#tasks', out: !!lot, done: 'Reviewed ✓', cheer: 'Week reviewed. Enjoy the weekend.' };
    }
    if (wd >= 1 && wd <= 5 && mn.mins >= 15 * 60 && free('ask') && !(asks && Number(asks.count) >= (Number(asks.goal) || 5))) {
      return { key: 'ask', label: 'Afternoon ask', title: 'Send one ask before you close the day.', sub: 'A follow-up, a warm contact or a catch-up. One message counts.' + (asks ? ' (' + Math.max(0, Number(asks.count) || 0) + '/' + (Number(asks.goal) || 5) + ' this week)' : ''), go: 'Pick who →', href: '#clients', out: false, done: 'Sent ✓', cheer: 'Sent. That counts, whatever they say.' };
    }
    return null;
  }
  function takeCard(box, tk) {
    box.append(el('small', null, tk.label)); box.append(el('b', null, tk.title));
    var sp = el('span'); sp.append(document.createTextNode(tk.sub)); box.append(sp);
    var acts = el('div', 'now-acts');
    var go = el('a', 'okc-btn main', tk.go); go.href = tk.href; if (tk.out) { go.target = '_blank'; go.rel = 'noopener noreferrer'; } acts.append(go);
    var dn = el('button', 'okc-btn line', tk.done); dn.type = 'button'; dn.title = 'Hide this card for today';
    dn.addEventListener('click', function () { takeHide(tk.key, localStorage); fxSwap = 'next'; render(); celebrate(tk.cheer); }); acts.append(dn);
    var sh = el('button', 'okc-quiet', 'Show my step'); sh.type = 'button'; sh.title = 'Bring the step back for this visit';
    sh.addEventListener('click', function () { takeHide(tk.key, sessionStorage); fxSwap = 'next'; render(); }); acts.append(sh);
    box.append(acts);
  }
  /* v86: fresh start. When five or more steps carry an old date, one quiet line offers a sweep: one step at a time, three answers.
     Uses actions the chat flow already has (step_tomorrow, step_hide) plus the normal tick, so nothing new runs in n8n. */
  var fresh = null;
  function lateSteps() { return data.steps.filter(function (s) { return !s.done && lateness(s) === 'late'; }); }
  function freshLine() {
    var n = lateSteps().length; if (n < 5 || nightNow()) return null;
    var r = el('div', 'cal extra'); r.append(el('small', null, 'Fresh start:'));
    var it = el('div', 'cal-items'), b = el('button', 'okc-quiet fresh-go', n + ' steps have an old date. Sort them in a minute →'); b.type = 'button';
    b.addEventListener('click', function () { fresh = { ids: lateSteps().map(function (s) { return s.id; }), i: 0, moved: 0 }; fxSwap = 'next'; render(); });
    it.append(b); r.append(it); return r;
  }
  function freshCard(box) {
    var s = null;
    while (fresh.i < fresh.ids.length) { s = data.steps.filter(function (x) { return x.id === fresh.ids[fresh.i] && !x.done; })[0]; if (s) break; fresh.i++; }
    if (!s) { var mv = fresh.moved; fresh = null; nowCard(box, nowStep()); later(function () { if (mv) celebrate('Fresh start done. An old date now means one late thing again.'); else toast('Okay. Nothing changed.'); if (!DEMO) load(); }); return; }
    box.append(el('small', null, 'Fresh start'));
    box.append(el('b', null, s.title));
    var sp = el('span'); sp.append(el('em', null, (s.when || 'No date') + ' · ' + (fresh.i + 1) + ' of ' + fresh.ids.length)); box.append(sp);
    var acts = el('div', 'now-acts');
    function step(label, cls, tip, fn) { var b = el('button', cls, label); b.type = 'button'; b.title = tip; b.addEventListener('click', function () { fn(); fresh.i++; fxSwap = 'next'; render(); }); acts.append(b); }
    function act(what) { if (DEMO) { if (!send.told) { toast('Demo mode: changes are not saved.'); send.told = true; } return; } api(URLS.chat, { auth: true, body: { action: { item: s.id, do: what } } }).then(function (r) { if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); } else if (r.status !== 200) toast('Not saved. Try again.'); }).catch(function () { toast('Not saved: no connection.'); }); }
    step('Tomorrow', 'okc-btn main', 'New date: tomorrow, 9:30', function () { var t = new Date(data.today + 'T12:00:00'); t.setDate(t.getDate() + 1); s.when = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getDay()] + ' ' + t.getDate() + ' ' + MONTHS[t.getMonth()] + ', 9:30'; fresh.moved++; act('step_tomorrow'); });
    step('Done already', 'okc-btn line', 'Tick it', function () { s.done = true; fresh.moved++; send({ kind: 'step', id: s.id, done: true }, function () { s.done = false; }); });
    step('Off my list', 'okc-quiet', 'Hide it here. It stays in Notion.', function () { var i = data.steps.indexOf(s); if (i >= 0) data.steps.splice(i, 1); fresh.moved++; act('step_hide'); });
    step('Keep', 'okc-quiet', 'Leave it as it is', function () {});
    var st = el('button', 'okc-quiet fresh-stop', 'Stop'); st.type = 'button'; st.addEventListener('click', function () { fresh.i = fresh.ids.length; fxSwap = 'next'; render(); }); acts.append(st);
    box.append(acts);
  }
  /* Then today: at most three quiet rows under the Now card (gym, people you wait on, one ask, a birthday). */
  function thenRows() {
    var rows = [], mn = madridNow(), t = new Date(data.today + 'T12:00:00'), wd = t.getDay(), weekday = wd >= 1 && wd <= 5;
    function row(label, text, href) {
      var r = el('div', 'cal extra'); r.append(el('small', null, label)); var it = el('div', 'cal-items');
      var a = el('a', 'nudge-link'); a.href = href; a.append(el('span', null, text + ' →')); it.append(a); r.append(it); return r;
    }
    var gym = (data.habits || []).filter(function (h) { return /^gym$/i.test(String(h.title || '').trim()); })[0];
    var close = weekday ? 15 * 60 : 20 * 60; // never after 20:00 (Alex 13 Dec)
    if (gym && gym.count < gym.target && !gym.today && mn.mins >= 10 * 60 + 30 && mn.mins < close) {
      var gt = mn.mins < 11 * 60 ? 'Gym at 11:00. Bag ready? Leave in 20 minutes.' : mn.mins < 12 * 60 ? 'Gym time. Shoes on, 5 minutes.' : (weekday ? 'Gym is open until 15:00. Shoes on, 5 minutes.' : 'Gym is still open today. Shoes on, 5 minutes.');
      rows.push(row('Gym:', gt + ' (' + gym.count + '/' + gym.target + ' this week)', '#me'));
    }
    /* Weigh-in (24 Dec 2026): mornings only, because a later reading does not compare. n8n decides if one is due. */
    var hw = data.health && data.health.weight;
    if (hw && hw.due && !hw.today && mn.mins >= 5 * 60 && mn.mins < 11 * 60) rows.unshift(row('Weigh-in:', 'Scale first, before breakfast. (' + (hw.week || 0) + '/' + (hw.want || 2) + ' this week)', '#me'));
    (data.checkins || []).slice(0, 2).forEach(function (ck) {
      var r = el('div', 'cal checkin'); r.append(el('small', null, 'Waiting on them:'));
      var it = el('div', 'cal-items'), sd = stepDate(ck), dd = sd ? Math.round((sd - t) / 864e5) : null;
      var when = dd === null ? '' : dd <= 0 ? 'Today' : dd === 1 ? 'Tomorrow' : fmtDate(sd.getFullYear() + '-' + String(sd.getMonth() + 1).padStart(2, '0') + '-' + String(sd.getDate()).padStart(2, '0'));
      var sp = el('span'); if (when) sp.append(el('b', null, when + ' '));
      if (/^https:\/\//.test(ck.link || '')) { var a = el('a', 'nudge-link'); a.href = ck.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(el('span', null, ck.title + ' ↗')); sp.append(a); } else sp.append(document.createTextNode(ck.title));
      var ok = el('button', 'bd-btn', '✓'); ok.type = 'button'; ok.setAttribute('data-tip', 'Done'); ok.setAttribute('aria-label', 'Mark done: ' + ck.title);
      ok.addEventListener('click', function () { var all = data.checkins, i = all.indexOf(ck); if (i < 0) return; all.splice(i, 1); render(); send({ kind: 'step', id: ck.id, done: true }, function () { all.splice(i, 0, ck); }); celebrate(null, function () { if (all.indexOf(ck) < 0) all.splice(Math.min(i, all.length), 0, ck); render(); send({ kind: 'step', id: ck.id, done: false }, function () {}); toast('Undone. Back on your list.'); }); });
      it.append(sp, ok); r.append(it); rows.push(r);
    });
    if (weekday) {
      var tail = asks ? ' (' + Math.max(0, Number(asks.count) || 0) + '/' + (Number(asks.goal) || 5) + ' this week)' : '';
      rows.push(row('Ask:', 'Send 1 ask today: a follow-up, a warm contact or a Christmas catch-up.' + tail, '#clients'));
      if (!asks && !asksTried) { asksTried = true; api(URLS.chat, { auth: true, body: { quick: 'asks' } }).then(function (r) { if (r.status === 200 && r.body && r.body.asks) { asks = r.body.asks; render(); } }).catch(function () {}); }
    }
    (data.birthdays || []).filter(function (b) { var n = daysTo(b.date); return n >= 0 && n <= 1; }).slice(0, 1).forEach(function (b) {
      rows.push(row('Birthday:', b.name + (daysTo(b.date) === 0 ? ' today' : ' tomorrow'), '#people'));
    });
    return rows.slice(0, 3);
  }
  /* This week: everything that used to sit open on the first screen, folded until asked for. */
  function weekFold(lanes, wk, closed, done, total) {
    var d = el('details', 'fold'); var open = false; try { open = localStorage.getItem('pleko-360-week') === '1'; } catch (e) { open = false; }
    d.open = open;
    d.addEventListener('toggle', function () { try { localStorage.setItem('pleko-360-week', d.open ? '1' : '0'); } catch (e) {} });
    var s = el('summary'); s.append(el('b', null, 'This week'), el('span', null, (closed === 3 ? 'All three rings closed' : closed + ' of 3 rings closed') + ' · ' + done + ' of ' + total + ' steps done'));
    d.append(s);
    var g = el('div', 'lanes');
    [['pleko', 'pleko development', '--teal', '#pleko'], ['clients', 'Clients and growth', '--navy', '#clients'], ['personal', 'Personal', '--orange', '#me']].forEach(function (t) {
      var L = lanes[t[0]];
      var a = el('a', 'tile'); a.href = t[3]; a.style.setProperty('--c', 'var(' + t[2] + ')');
      a.append(ring(72, L.total ? L.done / L.total : 0, t[1] + ' progress', t[2]));
      var x = el('div');
      x.append(el('h2', null, t[1]), el('p', null, L.done + ' of ' + L.total + (t[0] === 'personal' ? ' this week' : ' done (whole plan)')), el('p', null, L.next ? 'Next: ' + L.next : 'All done'));
      a.append(x); g.append(a);
    });
    d.append(g);
    var hc = headingCard(); if (hc) d.append(hc);
    var soon = data.dates.filter(function (x) { return daysTo(x.date) <= 21; }).slice(0, 4);
    if (soon.length) {
      var row = el('div', 'chips');
      soon.forEach(function (x) {
        var n = daysTo(x.date), ok = /^https:\/\/(app\.notion\.com|www\.notion\.so|docs\.google\.com|drive\.google\.com)\//.test(x.link || '');
        var c = el('a', 'chip'); if (ok) { c.href = x.link; c.target = '_blank'; c.rel = 'noopener'; c.title = 'Open in Notion'; } else c.href = '#calendar';
        c.append(el('i'), document.createTextNode(x.title + ', ' + fmtDate(x.date) + (n === 0 ? ' (today)' : n === 1 ? ' (tomorrow)' : ' (in ' + n + ' days)') + (ok ? ' ↗' : '')));
        row.append(c);
      });
      d.append(row);
    }
    d.append(el('p', 'meta-l', 'Parking lot: ' + data.parked + ' ' + (data.parked === 1 ? 'idea' : 'ideas') + ' waiting for Friday.'));
    return d;
  }
  function homeView() {
    var wrap = el('div', 'focus'); wrap.style.setProperty('--c', 'var(--orange)');
    var main = el('div', 'focus-cols'), a = el('div', 'col'), b = el('div', 'col');
    a.append(homeCard());
    var dc = datesCard('Personal', '--orange'); if (dc) b.append(dc);
    main.append(a, b); wrap.append(main);
    return wrap;
  }
  function peopleView() {
    var wrap = el('div', 'focus'); wrap.style.setProperty('--c', 'var(--orange)');
    var orb = orbitSection();
    if (orb) wrap.append(orb); else wrap.append(el('p', 'loading', 'Nobody to show yet.'));
    return wrap;
  }
  function moneyView() {
    var wrap = el('div', 'focus'); wrap.style.setProperty('--c', 'var(--teal)');
    wrap.append(moneyCard());
    var hb = billsCard(); if (hb) wrap.append(hb);
    if (data.payments && !data.payments.error) { var h = el('a', 'all-link', 'Hacienda pot →'); h.href = '#hacienda'; wrap.append(h); }
    return wrap;
  }

  function render() {
    if (!data) return;
    var view = currentView(), tab = TAB_OF[view], today = view === 'overview';
    if (tab !== useTab) { useTab = tab; useNote(tab); }
    if (nowTick) { clearInterval(nowTick); nowTick = null; }

    var lanes = { pleko: stepLane(LANES[0]), clients: stepLane(LANES[1]), personal: personalLane() };
    var total = data.steps.length, done = data.steps.filter(function (s) { return s.done; }).length;
    var wk = [['pleko', 'pleko', '--teal'], ['Clients', 'Clients', '--navy']].map(function (l) {
      var ws = weekSteps(l[0]), d = ws.filter(function (s) { return s.done; }).length;
      return { name: l[1], color: l[2], done: d, total: ws.length, frac: ws.length ? d / ws.length : 1 };
    });
    var gym = data.habits[0];
    wk.push(gym ? { name: gym.title, color: '--orange', done: Math.min(gym.count, gym.target), total: gym.target, frac: Math.min(gym.count, gym.target) / gym.target }
                : { name: 'Me', color: '--orange', done: 0, total: 0, frac: 1 });
    var closed = wk.filter(function (w) { return w.frac >= 1; }).length;

    /* header band: Today only, and only what is true right now */
    var top = document.querySelector('.top'); if (top) top.hidden = !today;
    var hero = $('hero'), chips = $('chips'); hero.replaceChildren(); chips.replaceChildren();
    if (today) {
      var rg = demoGesture(rings(96, wk, 'This week: ' + wk.map(function (w) { return w.name + ' ' + w.done + ' of ' + w.total; }).join(', ')));
      var im = document.createElementNS(SVGNS, 'image'); im.setAttribute('href', 'logo-p.svg?v=2'); im.setAttribute('x', 35.5); im.setAttribute('y', 35.5); im.setAttribute('width', 29); im.setAttribute('height', 29); rg.append(im);
      hero.append(rg);
      var ht = el('div');
      var h1 = el('h1', null, 'pleko 360'); h1.setAttribute('aria-label', 'pleko 360'); var dg = el('span', 'deg'); dg.setAttribute('aria-hidden', 'true'); h1.append(dg);
      ht.append(demoGesture(h1, esToggle));
      var now = new Date(data.today + 'T12:00:00');
      ht.append(el('p', 'wk-title', now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })));
      var leg = el('ul', 'legend');
      var legHref = { '--teal': '#pleko', '--navy': '#clients', '--orange': '#me' };
      wk.forEach(function (w) {
        var li = el('li'); li.style.setProperty('--c', 'var(' + w.color + ')');
        var a = el('a'); a.href = legHref[w.color] || '#tasks';
        a.append(el('i'), document.createTextNode(w.name + ': ' + (w.total ? w.done + '/' + w.total : 'nothing due') + (w.frac >= 1 ? ' ✓' : '')));
        li.append(a); leg.append(li);
      });
      ht.append(leg); hero.append(ht);

      if (data.demo) chips.append(el('span', 'chip demo-chip', 'Demo data'));
      var late = data.steps.filter(function (s) { return lateness(s) === 'late'; }).length;
      if (late) { var lc = el('a', 'chip'); lc.href = '#tasks'; lc.append(el('i', 'tl red'), document.createTextNode(late + (late === 1 ? ' step' : ' steps') + ' overdue')); chips.append(lc); }
    }

    var nav = $('nav'); nav.replaceChildren();
    if (!today) { var br = el('a', 'brand', 'pleko 360'); br.href = '#overview'; br.setAttribute('aria-label', 'pleko 360, back to Today'); var bd = el('span', 'deg'); bd.setAttribute('aria-hidden', 'true'); br.append(bd); nav.append(br); }
    var tabs = el('span', 'tabs');
    NAV.forEach(function (v) {
      var a = el('a', null, v[1]); a.href = '#' + v[0]; if (tab === v[0]) a.setAttribute('aria-current', 'page');
      if (v[0] === 'more') { var lv = liveLevel(); if (lv === 'red' || lv === 'amber') { var li = el('i', 'tl ' + lv); li.setAttribute('aria-hidden', 'true'); a.prepend(li); a.classList.add('live-tab'); a.title = lv === 'red' ? 'Something is down' : 'Something is pending'; } }
      tabs.append(a);
    });
    nav.append(tabs);
    var tools = el('span', 'navtools');
    var sk = el('button', 'kbtn'); sk.type = 'button'; sk.title = 'Find anything, or ask pleko (Ctrl K or ⌘ K)'; sk.setAttribute('aria-label', 'Ask or tell pleko');
    sk.append(document.createTextNode('Ask or tell pleko'), el('kbd', null, /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K')); sk.addEventListener('click', cmdkOpen);
    tools.append(sk, micButton()); nav.append(tools);
    renderDock(tab);

    var nextEl = $('next'); nextEl.replaceChildren(); nextEl.hidden = !today;
    if (today) {
      if (fresh) freshCard(nextEl); else nowCard(nextEl, nowStep());
      if (!fresh) {
        var rows = thenRows(), cl = calendarLine(), fl = freshLine();
        if (rows.length || cl || fl) nextEl.append(el('small', 'then-k', 'Then today'));
        rows.forEach(function (r) { nextEl.append(r); });
        if (cl) nextEl.append(cl);
        if (fl) nextEl.append(fl);
      }
    }
    outdRender();
    okSection(view);

    var app = $('app'); app.replaceChildren(); app.className = '';
    if (today) {
      var secB = null; try { secB = securityBox(); } catch (e) { secB = null; } if (secB) app.append(secB);
      app.append(weekFold(lanes, wk, closed, done, total));
    } else if (tab === 'tasks') {
      app.append(subNav([['tasks', 'All'], ['pleko', 'pleko'], ['home', 'Home']], view, 'Plan'));
      app.append(view === 'pleko' ? focusSteps(LANES[0]) : view === 'home' ? homeView() : allTasksView());
    } else if (view === 'hacienda') {
      app.append(haciendaView());
    } else if (view === 'clients') {
      app.append(focusSteps(LANES[1]));
    } else if (view === 'people') {
      app.append(peopleView());
    } else if (view === 'me') {
      app.append(meView());
    } else {
      var lv2 = liveLevel(), ld = el('i', 'tl ' + lv2); ld.setAttribute('aria-hidden', 'true');
      var sn = subNav([['calendar', 'Calendar'], ['resources', 'Tools', ld], ['money', 'Money']], view, 'More');
      var ml = data.mail || {}, okM = function (u, h) { return /^https:\/\/mail\.google\.com\//.test(u || '') ? u : 'https://mail.google.com/mail/u/0/' + h; };
      [['Email ↗', okM(ml.inbox, '#inbox'), 'Open Gmail inbox'], ['Drafts ↗', okM(ml.drafts, '#drafts'), 'Open Gmail drafts']].forEach(function (m) {
        var a = el('a', 'out', m[0]); a.href = m[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = m[2]; sn.append(a);
      });
      app.append(sn);
      if (view === 'resources') { app.append(liveView(), resourcesView()); }
      else if (view === 'money') app.append(moneyView());
      else app.append(calendarView());
    }

    var foot = $('foot'); foot.replaceChildren();
    foot.append(el('span', null, 'pleko 360'));
    var so = el('button', null, 'Sign out'); so.type = 'button'; so.addEventListener('click', signOutWithToken); foot.append(so);
    fxAfter(view);
  }

  // ---- Notes on Alex's own iPhone (only inside the native app es.pleko.hq; see _app/360) ----
  // Made by the phone itself: no server, no paid Apple account. Re-planned every time 360 loads.
  // Two quiet notes a day for the next 14 days: morning (09:17) and evening (20:30). No guilt wording.
  // Turn off: iPhone Settings > pleko 360 > Notifications, or localStorage 'pleko-360-notes' = 'off'.
  function appNotes() {
    if (DEMO) return;
    var C = window.Capacitor, LN = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.LocalNotifications;
    if (!LN) return;
    try { if (localStorage.getItem('pleko-360-notes') === 'off') { LN.cancel({ notifications: ids() }); return; } } catch (e) {}
    function ids() { var a = []; for (var i = 0; i < 28; i++) a.push({ id: 3600 + i }); return a; }
    LN.checkPermissions().then(function (p) { return p.display === 'granted' ? p : LN.requestPermissions(); }).then(function (p) {
      if (p.display !== 'granted') return;
      var nx = nowStep(), title = nx && nx.title ? String(nx.title).slice(0, 80) : '', list = [], now = new Date();
      for (var d = 0; d < 14; d++) {
        var m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 9, 17), e = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 20, 30);
        var body = title ? 'Your one step for today is ready: ' + title : 'Nothing waiting for you. Open it when you want.';
        if (d > 0 || m <= now) body = 'Your one step for today is ready.';
        if (m > now) list.push({ id: 3600 + d * 2, title: 'pleko 360', body: body, schedule: { at: m, allowWhileIdle: true } });
        if (e > now) list.push({ id: 3601 + d * 2, title: 'pleko 360', body: 'Check-in is open when you want it.', schedule: { at: e, allowWhileIdle: true } });
      }
      return LN.cancel({ notifications: ids() }).then(function () { return LN.schedule({ notifications: list }); });
    }).catch(function () {});
  }

  // ---- Native touches inside the app (26 Dec 2026): a tiny tap under the finger, and no "web page" feel. Does nothing in a browser. ----
  function inApp() { var C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); }
  function appBuzz(kind) {
    try {
      if (!inApp() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      var H = window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics; if (!H) return;
      if (kind === 'success') H.notification({ type: 'SUCCESS' }); else H.impact({ style: 'LIGHT' });
    } catch (e) {}
  }
  if (inApp()) {
    document.documentElement.classList.add('in-app');
    document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('button, nav a, .dock a, .box')) appBuzz('light'); }, true);
  }
  /* ---------- ⌘K quick search (19 Dec): jump to a view, task, person or resource. Hidden until called. ---------- */
  var cmdk = null, cmdkSel = 0, cmdkList = [], cmdkBack = null;
  function fold(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function goView(h, find) {
    if (location.hash !== h) history.pushState(null, '', h);
    render(); window.scrollTo(0, 0);
    if (!find) return;
    later(function () {
      var hit = null;
      document.querySelectorAll('#app strong, #app b, #app h3, #app h4, #app li, #app a').forEach(function (n) { if (!hit && fold(n.textContent).indexOf(fold(find)) === 0) hit = n; });
      if (typeof find === 'string' && !hit && find.charAt(0) === '#') hit = document.querySelector(find);
      if (!hit) return;
      hit.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
      var row = hit.closest('li, .card, section') || hit; row.classList.remove('found'); row.offsetWidth; row.classList.add('found');
    });
  }
  function cmdkItems() {
    if (!data) return [];
    var out = [], LV = { pleko: '#pleko', Clients: '#clients', Personal: '#me' };
    [['overview', 'Today'], ['tasks', 'Plan'], ['pleko', 'Plan: pleko'], ['home', 'Plan: Home'], ['clients', 'Clients'], ['people', 'People'], ['me', 'Me'], ['calendar', 'Calendar'], ['resources', 'Tools and live status'], ['money', 'Money']].forEach(function (v) {
      out.push({ t: v[1], k: 'Page', go: function () { goView('#' + v[0]); } });
    });
    out.push({ t: 'Open chat', k: 'Action', go: function () { chatOpen(true); } });
    if (data.payments && !data.payments.error) out.push({ t: 'Hacienda pot', k: 'Page', go: function () { goView('#hacienda'); } });
    data.steps.filter(function (x) { return !x.done; }).forEach(function (x) {
      out.push({ t: x.title, k: 'Task', sub: [x.lane, x.when].filter(Boolean).join(' · '), go: function () { goView(LV[x.lane] || '#tasks', x.title); } });
    });
    (data.home || []).filter(function (x) { return !x.done; }).forEach(function (x) { out.push({ t: x.title, k: 'Home', go: function () { goView('#home', x.title); } }); });
    (data.resources || []).concat(data.links || []).forEach(function (r) {
      if (!/^https?:\/\//.test(r.url || '')) return;
      out.push({ t: r.title, k: 'Link', sub: r.group || r.lane || '', go: function () { window.open(r.url, '_blank', 'noopener,noreferrer'); } });
    });
    ((data.orbit || {}).people || []).forEach(function (p) { out.push({ t: p.name, k: 'Person', go: function () { goView('#people', p.name); } }); });
    (data.birthdays || []).forEach(function (b) { out.push({ t: b.name, k: 'Birthday', sub: fmtDate(b.date), go: function () { goView('#people', b.name); } }); });
    return out;
  }
  function cmdkDraw() {
    var q = fold(cmdk.querySelector('input').value.trim()), ul = cmdk.querySelector('ul');
    var all = cmdkItems(), hits;
    if (!q) hits = all.filter(function (i) { return i.k === 'Page' || i.k === 'Action'; }).slice(0, 8);
    else {
      hits = all.map(function (i) { var f = fold(i.t), at = f.indexOf(q); if (at < 0) { at = fold(i.sub).indexOf(q); if (at < 0) return null; at += 50; } return [at === 0 ? 0 : f.split(/\s+/).some(function (w) { return w.indexOf(q) === 0; }) ? 1 : 2 + at, i]; })
        .filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 8).map(function (x) { return x[1]; });
    }
    cmdkList = hits; cmdkSel = Math.min(cmdkSel, Math.max(0, hits.length - 1)); ul.replaceChildren();
    var raw = cmdk.querySelector('input').value.trim().slice(0, 500);
    if (raw.length > 2) hits = hits.slice(0, 7).concat([{ t: 'Ask pleko: ' + raw, k: 'Chat', go: function () { chatOpen(false); ask({ message: raw }, raw); } }]);
    cmdkList = hits; cmdkSel = Math.min(cmdkSel, Math.max(0, hits.length - 1));
    if (!hits.length) { ul.append(el('li', 'cmdk-none', 'Type a word to find it, or a full sentence to ask pleko.')); return; }
    hits.forEach(function (h, i) {
      var li = el('li'); li.id = 'cmdk-o' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === cmdkSel ? 'true' : 'false');
      li.append(el('span', 'cmdk-k', h.k), el('b', null, h.t)); if (h.sub) li.append(el('small', null, h.sub));
      li.addEventListener('mousemove', function () { if (cmdkSel !== i) { cmdkSel = i; cmdkMark(); } });
      li.addEventListener('click', function () { cmdkPick(i); });
      ul.append(li);
    });
    cmdk.querySelector('input').setAttribute('aria-activedescendant', 'cmdk-o' + cmdkSel);
  }
  function cmdkMark() {
    cmdk.querySelectorAll('li[role=option]').forEach(function (li, i) { li.setAttribute('aria-selected', i === cmdkSel ? 'true' : 'false'); if (i === cmdkSel) li.scrollIntoView({ block: 'nearest' }); });
    cmdk.querySelector('input').setAttribute('aria-activedescendant', 'cmdk-o' + cmdkSel);
  }
  function cmdkPick(i) { var h = cmdkList[i]; if (!h) return; cmdkClose(true); h.go(); }
  function cmdkOpen() {
    if (!data || !$('login').hidden) return;
    if (!cmdk) {
      cmdk = el('div', 'cmdk'); cmdk.hidden = true;
      var box = el('div', 'cmdk-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Quick search');
      var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Find a step, person or page. Or ask pleko anything…'; inp.setAttribute('aria-label', 'Search pleko 360');
      inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-controls', 'cmdk-list'); inp.setAttribute('aria-expanded', 'true'); inp.autocomplete = 'off';
      var ul = el('ul'); ul.id = 'cmdk-list'; ul.setAttribute('role', 'listbox');
      var hint = el('p', 'cmdk-hint', '↑ ↓ to move · Enter to open · Esc to close');
      box.append(inp, ul, hint); cmdk.append(box); document.body.append(cmdk);
      inp.addEventListener('input', function () { cmdkSel = 0; cmdkDraw(); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); if (cmdkList.length) { cmdkSel = (cmdkSel + 1) % cmdkList.length; cmdkMark(); } }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (cmdkList.length) { cmdkSel = (cmdkSel - 1 + cmdkList.length) % cmdkList.length; cmdkMark(); } }
        else if (e.key === 'Enter') { e.preventDefault(); cmdkPick(cmdkSel); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cmdkClose(); }
      });
      cmdk.addEventListener('mousedown', function (e) { if (e.target === cmdk) cmdkClose(); });
    }
    cmdkBack = document.activeElement; cmdkSel = 0;
    var i2 = cmdk.querySelector('input'); i2.value = ''; cmdkDraw(); cmdk.hidden = false; i2.focus();
  }
  function cmdkClose(moving) { if (!cmdk || cmdk.hidden) return; cmdk.hidden = true; if (!moving && cmdkBack && cmdkBack.focus) cmdkBack.focus(); }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (cmdk && !cmdk.hidden) cmdkClose(); else cmdkOpen(); }
  });

  window.addEventListener('hashchange', render);
  // iPhone home-screen app: in-page # links don't always fire hashchange, so switch views ourselves.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    var h = a.getAttribute('href'); if (!h || h.length < 2) return;
    e.preventDefault();
    if (location.hash !== h) history.pushState(null, '', h);
    render(); window.scrollTo(0, 0);
  });
  window.addEventListener('popstate', render);
  if (WIDE.addEventListener) WIDE.addEventListener('change', render);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && data && Date.now() - loadedAt > 5 * 60 * 1000) load();
  });

  load();
})();
