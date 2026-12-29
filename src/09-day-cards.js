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

