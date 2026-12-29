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
