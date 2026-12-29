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

