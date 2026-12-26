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
      render(); outdLoad(null, maybeEvening); appNotes(); appWidget();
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


