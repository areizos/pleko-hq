/* pleko HQ. This file holds no personal data: everything shown comes from n8n after sign-in. */
(function () {
  'use strict';

  var N8N = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/';
  var URLS = {
    request: N8N + 'hq-auth-request',
    verify: N8N + 'hq-auth-verify',
    data: N8N + 'hq-data',
    update: N8N + 'hq-update'
  };
  var KEY = 'pleko-hq-session';
  var WIDE = window.matchMedia('(min-width:1100px)');
  var VIEWS = ['overview', 'pleko', 'clients', 'personal'];
  var LANES = [
    { id: 'pleko', lane: 'pleko', icon: '🏗', name: 'pleko development', sub: 'Make it safe to take a client', color: '--teal' },
    { id: 'clients', lane: 'Clients', icon: '🤝', name: 'Clients and growth', sub: 'Proof is the real gap', color: '--navy' }
  ];
  var SVGNS = 'http://www.w3.org/2000/svg';

  var data = null;
  var loadedAt = 0;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  function api(url, opts) {
    opts = opts || {};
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

  /* ---------- data ---------- */
  function load() {
    if (!token()) { showLogin(''); return; }
    $('login').hidden = true;
    $('board').hidden = false;
    if (!data) { $('app').replaceChildren(el('p', 'loading', 'Loading your HQ…')); }
    api(URLS.data, { method: 'GET', auth: true }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200 || !r.body || !Array.isArray(r.body.steps)) { toast('Could not load HQ. Try again in a minute.'); return; }
      data = r.body; loadedAt = Date.now(); render();
    }).catch(function () { toast('No connection to HQ.'); });
  }

  function send(body, undo) {
    api(URLS.update, { auth: true, body: body }).then(function (r) {
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200) { undo(); render(); toast('Not saved. Try again.'); }
    }).catch(function () { undo(); render(); toast('Not saved: no connection.'); });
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
    s.append(t, p, tx); return s;
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function stepDate(s) {
    var m = /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.exec(s.when || '');
    if (!m) return null;
    var t = new Date(data.today + 'T12:00:00'), mo = MONTHS.indexOf(m[2]), y = t.getFullYear();
    if (mo - t.getMonth() < -6) y += 1; else if (mo - t.getMonth() > 6) y -= 1;
    return new Date(y, mo, +m[1], 12);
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
      var r = 44 - i * 12, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, it.frac));
      var t = document.createElementNS(SVGNS, 'circle'); t.setAttribute('class', 't'); t.setAttribute('cx', 50); t.setAttribute('cy', 50); t.setAttribute('r', r);
      t.style.setProperty('--c', 'var(' + it.color + ')');
      var p = document.createElementNS(SVGNS, 'circle'); p.setAttribute('class', 'p'); p.setAttribute('cx', 50); p.setAttribute('cy', 50); p.setAttribute('r', r);
      p.style.setProperty('--c', 'var(' + it.color + ')');
      p.setAttribute('transform', 'rotate(-90 50 50)'); p.setAttribute('stroke-dasharray', c); p.setAttribute('stroke-dashoffset', c * (1 - f));
      if (f === 0) p.setAttribute('stroke-opacity', '0');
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
    var hd = el('div'); hd.append(el('h2', null, def.icon + ' ' + def.name), el('p', null, d + ' of ' + n + ' done in the whole plan. ' + def.sub));
    h.append(hd); sec.append(h);
    var ul = el('ul');
    steps.forEach(function (s) {
      var li = el('li'); var b = el('button', 'row' + (s.done ? ' on' : '')); b.type = 'button';
      b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(!!s.done));
      b.style.setProperty('--c', 'var(' + def.color + ')');
      var box = el('span', 'box'); box.append(tick());
      var lab = el('span', 'label'); lab.append(el('strong', null, s.title)); if (s.when) lab.append(el('em', null, s.when));
      b.append(box, lab);
      b.addEventListener('click', function () {
        s.done = !s.done; render();
        send({ kind: 'step', id: s.id, done: s.done }, function () { s.done = !s.done; });
      });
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
    var hd = el('div'); hd.append(el('h2', null, '🌱 Personal'), el('p', null, 'This week (' + data.week_label + ')'));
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
            var before = hb.count; hb.count = (hb.count === k) ? k - 1 : k;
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

  function render() {
    if (!data) return;
    var view = (location.hash || '#overview').slice(1);
    if (VIEWS.indexOf(view) < 0) view = 'overview';

    var lanes = { pleko: stepLane(LANES[0]), clients: stepLane(LANES[1]), personal: personalLane() };
    var total = data.steps.length, done = data.steps.filter(function (s) { return s.done; }).length;

    var hero = $('hero'); hero.replaceChildren();
    var wk = [['pleko', 'pleko', '--teal'], ['Clients', 'Clients', '--navy']].map(function (l) {
      var ws = weekSteps(l[0]), d = ws.filter(function (s) { return s.done; }).length;
      return { name: l[1], color: l[2], done: d, total: ws.length, frac: ws.length ? d / ws.length : 1 };
    });
    var gym = data.habits[0];
    wk.push(gym ? { name: gym.title, color: '--orange', done: Math.min(gym.count, gym.target), total: gym.target, frac: Math.min(gym.count, gym.target) / gym.target }
                : { name: 'Me', color: '--orange', done: 0, total: 0, frac: 1 });
    var closed = wk.filter(function (w) { return w.frac >= 1; }).length;
    hero.append(rings(140, wk, 'This week: ' + wk.map(function (w) { return w.name + ' ' + w.done + ' of ' + w.total; }).join(', ')));
    var ht = el('div');
    ht.append(el('h1', null, 'pleko HQ'));
    ht.append(el('p', 'wk-title', 'This week (' + data.week_label + '): ' + (closed === 3 ? 'all three rings closed. Well played.' : closed + ' of 3 rings closed.')));
    var leg = el('ul', 'legend');
    wk.forEach(function (w) {
      var li = el('li'); li.style.setProperty('--c', 'var(' + w.color + ')');
      li.append(el('i'), document.createTextNode(w.name + ': ' + (w.total ? w.done + ' of ' + w.total : 'nothing due') + (w.frac >= 1 ? ' ✓' : '')));
      leg.append(li);
    });
    ht.append(leg, el('p', 'plan', 'Whole plan: ' + done + ' of ' + total + ' steps done.'));
    hero.append(ht);

    var chips = $('chips'); chips.replaceChildren();
    data.dates.slice(0, 1).forEach(function (d) {
      var n = daysTo(d.date);
      var c = el('span', 'chip'); c.append(el('i'), document.createTextNode(d.title + ', ' + fmtDate(d.date) + (n === 0 ? ' (today)' : n === 1 ? ' (tomorrow)' : ' (in ' + n + ' days)')));
      chips.append(c);
    });

    var nav = $('nav'); nav.replaceChildren();
    [['overview', 'Overview'], ['pleko', 'pleko'], ['clients', 'Clients'], ['personal', 'Personal']].forEach(function (v) {
      var a = el('a', null, v[1]); a.href = '#' + v[0]; if (view === v[0]) a.setAttribute('aria-current', 'page'); nav.append(a);
    });

    var nx = data.steps.filter(function (s) { return !s.done; })[0];
    var nextEl = $('next'); nextEl.replaceChildren();
    if (nx) nextEl.append(el('small', null, 'Next up'), el('b', null, nx.title), el('span', null, (nx.when ? nx.when + '. ' : '') + 'First 5 minutes only.'));
    else nextEl.append(el('small', null, 'Next up'), el('b', null, 'Every step ticked. Ask Claude for the next list.'));

    var app = $('app'); app.replaceChildren();
    if (view === 'overview' && WIDE.matches) {
      [['pleko', lanes.pleko], ['clients', lanes.clients], ['personal', lanes.personal]].forEach(function (t) {
        var f = el('a', 'focus', 'Focus →'); f.href = '#' + t[0];
        t[1].el.querySelector('header').append(f);
        app.append(t[1].el);
      });
      app.className = 'lanes wide';
    } else if (view === 'overview') {
      [['pleko', '🏗 pleko development', '--teal'], ['clients', '🤝 Clients and growth', '--navy'], ['personal', '🌱 Personal', '--orange']].forEach(function (t) {
        var L = lanes[t[0]];
        var a = el('a', 'tile'); a.href = '#' + t[0]; a.style.setProperty('--c', 'var(' + t[2] + ')');
        a.append(ring(88, L.total ? L.done / L.total : 0, t[1] + ' progress', t[2]));
        var d = el('div');
        d.append(el('h2', null, t[1]), el('p', null, L.done + ' of ' + L.total + (t[0] === 'personal' ? ' this week' : ' done (whole plan)')), el('p', null, L.next ? 'Next: ' + L.next : 'All done'), el('span', 'go', 'Open →'));
        a.append(d); app.append(a);
      });
      app.className = 'lanes';
    } else {
      app.append(lanes[view].el);
      app.className = 'lanes single';
    }

    var foot = $('foot'); foot.replaceChildren();
    var later = data.dates.slice(1).map(function (d) { return fmtDate(d.date) + ' ' + d.title; }).join(' · ');
    foot.append(el('span', null, 'Parking lot: ' + data.parked + ' ' + (data.parked === 1 ? 'idea' : 'ideas') + ' waiting for Friday.'));
    if (later) foot.append(el('span', null, later));
    var so = el('button', null, 'Sign out'); so.type = 'button'; so.addEventListener('click', signOutWithToken); foot.append(so);
  }

  window.addEventListener('hashchange', render);
  if (WIDE.addEventListener) WIDE.addEventListener('change', render);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && data && Date.now() - loadedAt > 5 * 60 * 1000) load();
  });

  load();
})();
