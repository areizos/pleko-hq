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

