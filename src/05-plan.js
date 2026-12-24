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
