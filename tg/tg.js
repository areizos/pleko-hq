/* pleko Telegram Mini App · Today. No personal data lives here: everything comes from n8n after it has checked Telegram's signature. */
(function () {
  'use strict';
  var API = 'https://n8n-t5ly.srv2030958.hstgr.cloud/webhook/hq-tg';
  var tg = (window.Telegram && window.Telegram.WebApp) || null;
  var DEMO = /[?&]demo=1\b/.test(location.search);
  var initData = (tg && tg.initData) || '';
  var $ = function (id) { return document.getElementById(id); };
  var busy = false, toastTimer = 0;

  function theme() {
    var dark = tg && tg.colorScheme ? tg.colorScheme === 'dark' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    if (/[?&]theme=dark\b/.test(location.search)) dark = true;
    if (/[?&]theme=light\b/.test(location.search)) dark = false;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var bg = dark ? '#0C3344' : '#FAF8F5';
    try { if (tg && tg.setHeaderColor) tg.setHeaderColor(bg); if (tg && tg.setBackgroundColor) tg.setBackgroundColor(bg); } catch (e) {}
  }
  function buzz(kind) { try { if (tg && tg.HapticFeedback) tg.HapticFeedback.notificationOccurred(kind); } catch (e) {} }
  function toast(text) {
    var t = $('toast'); t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3500);
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function show(id, on) { $(id).hidden = !on; }
  function state(text, spinning) {
    show('state', !!text); $('stateText').textContent = text || '';
    $('state').className = 'state' + (spinning ? '' : ' stop');
  }

  function madridDay(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d); }
  function dueLabel(iso) {
    if (!iso) return null;
    var day = String(iso).slice(0, 10), today = madridDay(new Date());
    if (day < today) return { text: 'Overdue', late: true };
    if (day === today) return { text: 'Due today', late: true };
    var d = new Date(day + 'T12:00:00Z');
    return { text: 'Due ' + new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d), late: false };
  }

  function call(body) {
    if (DEMO) return demo(body);
    body.initData = initData;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) {
        if (r.status === 401) throw new Error('auth');
        if (!r.ok) throw new Error('server');
        return r.json();
      });
  }

  function openLink(url) {
    if (!/^https:\/\/(mail\.google\.com|n8n-t5ly\.srv2030958\.hstgr\.cloud)\//.test(url || '')) return;
    if (tg && tg.openLink && initData) tg.openLink(url); else window.open(url, '_blank', 'noopener');
  }

  function act(card, kind, id, doneText) {
    if (busy) return;
    busy = true;
    var buttons = card.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) buttons[i].disabled = true;
    call({ kind: kind, id: id }).then(function (res) {
      if (!res || res.ok !== true) throw new Error('server');
      buzz('success'); toast(doneText);
      card.classList.add('gone');
      setTimeout(function () { card.remove(); recount(); }, 260);
    }).catch(function (e) {
      buzz('error');
      for (var j = 0; j < buttons.length; j++) buttons[j].disabled = false;
      toast(e.message === 'auth' ? 'Session expired. Close and reopen from the bot.' : 'That did not save. Try again.');
    }).then(function () { busy = false; });
  }

  function emailCard(m) {
    var c = el('article', 'card');
    var meta = el('div', 'meta'); meta.appendChild(el('span', 'from', m.from || 'Unknown sender'));
    var due = dueLabel(m.due); if (due) meta.appendChild(el('span', 'due' + (due.late ? ' late' : ''), due.text));
    c.appendChild(meta);
    c.appendChild(el('h3', '', m.subject || '(no subject)'));
    if (m.summary) c.appendChild(el('p', 'sum', m.summary));
    if (m.action) c.appendChild(el('p', 'act', 'Next: ' + m.action));
    var row = el('div', 'row');
    var done = el('button', 'primary', '✓ Done'); done.type = 'button';
    done.addEventListener('click', function () { act(c, 'email_done', m.id, 'Done. Archived in Gmail.'); });
    var ign = el('button', 'ghost', '✕ Ignore'); ign.type = 'button';
    ign.addEventListener('click', function () { act(c, 'email_ignore', m.id, 'Ignored. Archived in Gmail.'); });
    row.appendChild(done); row.appendChild(ign);
    if (m.link) { var open = el('button', 'ghost link', 'Open'); open.type = 'button'; open.addEventListener('click', function () { openLink(m.link); }); row.appendChild(open); }
    c.appendChild(row);
    return c;
  }
  function thanksCard(t) {
    var c = el('article', 'card');
    c.appendChild(el('h3', '', 'Thank ' + (t.person || 'them')));
    if (t.occasion) c.appendChild(el('p', 'sum', t.occasion));
    var row = el('div', 'row');
    var done = el('button', 'primary', '✓ Done'); done.type = 'button';
    done.addEventListener('click', function () { act(c, 'thanks_done', t.id, 'Lovely. Marked as sent.'); });
    var skip = el('button', 'ghost', 'No need'); skip.type = 'button';
    skip.addEventListener('click', function () { act(c, 'thanks_skip', t.id, 'OK, no reminder.'); });
    row.appendChild(done); row.appendChild(skip);
    if (t.draft_url) { var d = el('button', 'ghost link', 'Drafts'); d.type = 'button'; d.addEventListener('click', function () { openLink(t.draft_url); }); row.appendChild(d); }
    c.appendChild(row);
    return c;
  }
  /* Done burst (24 Dec 2026): dots fly out from the button, same idea as pleko 360. Off under "reduce motion". */
  function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function burst(from) {
    if (calm() || !from || !from.animate) return;
    var r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, cols = ['var(--teal)', 'var(--mint)', 'var(--teal)', 'var(--orange)'];
    for (var i = 0; i < 12; i++) (function (i) {
      var d = el('i', 'spark'), a = (i / 12) * Math.PI * 2 + Math.random() * .4, far = 46 + Math.random() * 44;
      d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = i === 3 ? cols[3] : cols[i % 3];
      document.body.appendChild(d);
      d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * far + 'px), calc(-50% + ' + Math.sin(a) * far + 'px)) scale(.2)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = function () { d.remove(); };
    })(i);
  }
  /* Pocket Today (24 Dec 2026): the same Now step as pleko 360, first on the screen. One step, two buttons. */
  function nowCard(n, open) {
    var box = $('now'); box.textContent = '';
    if (!n) { show('now', false); return; }
    var c = el('article', 'card now');
    c.appendChild(el('p', 'k', 'Now'));
    c.appendChild(el('h3', '', n.title || 'Next step'));
    c.appendChild(el('p', 'act', n.when ? n.when : 'First 5 minutes only.'));
    var row = el('div', 'row');
    if (/^https:\/\//.test(n.link || '')) {
      var go = el('button', 'primary', 'Start'); go.type = 'button';
      go.addEventListener('click', function () { if (tg && tg.openLink && initData) tg.openLink(n.link); else window.open(n.link, '_blank', 'noopener'); });
      row.appendChild(go);
    }
    var done = el('button', row.children.length ? 'ghost' : 'primary', '✓ Done'); done.type = 'button';
    done.addEventListener('click', function () {
      if (busy) return; busy = true; done.disabled = true;
      call({ kind: 'step_done', id: n.id }).then(function (res) {
        if (!res || res.ok !== true) throw new Error('server');
        buzz('success'); toast('Done. Next one coming.'); burst(done); c.classList.add('gone'); setTimeout(function () { busy = false; load(); }, calm() ? 0 : 420);
      }).catch(function (e) { busy = false; done.disabled = false; buzz('error'); toast(e.message === 'auth' ? 'Session expired. Close and reopen from the bot.' : 'That did not save. Try again.'); });
    });
    row.appendChild(done); c.appendChild(row);
    if (open > 1) c.appendChild(el('p', 'muted small', (open - 1) + ' more in your plan. One at a time.'));
    box.appendChild(c); show('now', true);
  }
  function recount() {
    var e = $('emailList').children.length, t = $('thanksList').children.length;
    $('emailCount').textContent = e ? String(e) : ''; $('thanksCount').textContent = t ? String(t) : '';
    show('emails', e > 0); show('thanks', t > 0); show('clear', e + t === 0 && $('now').hidden);
  }
  function render(data) {
    var el1 = $('emailList'), tl = $('thanksList'); el1.textContent = ''; tl.textContent = '';
    (data.emails || []).forEach(function (m) { el1.appendChild(emailCard(m)); });
    (data.thanks || []).forEach(function (t) { tl.appendChild(thanksCard(t)); });
    nowCard(data.now, data.open || 0);
    state('', false); recount();
  }
  function load() {
    show('now', false); show('emails', false); show('thanks', false); show('clear', false);
    state(DEMO ? 'Loading…' : "Checking it's you…", true);
    call({ kind: 'today' }).then(render).catch(function (e) {
      state(e.message === 'auth' ? 'This only opens for Alex, from the pleko bot in Telegram.' : 'Could not load right now. Tap Refresh in a moment.', false);
    });
  }

  function demo(body) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (body.kind !== 'today') return resolve({ ok: true });
        var today = madridDay(new Date());
        resolve({ ok: true, now: { id: 'n1', title: 'Send the proposal to Acme Studio', when: 'Today, 9:30', link: 'https://example.com/' }, open: 6, emails: [
          { id: 'd1', from: 'Sample Client', subject: 'Proposal: can we start in January?', summary: 'They are happy with the scope and ask for a start date and the first invoice.', action: 'Reply with a start date', due: today, link: '' },
          { id: 'd2', from: 'Example Accounting', subject: 'Missing receipt for November', summary: 'One receipt is missing before they can close the month.', action: 'Send the receipt', due: '2020-01-01', link: '' },
          { id: 'd3', from: 'Demo Supplier', subject: 'Renewal reminder', summary: 'The yearly plan renews next week. No action if you want to keep it.', action: '', due: '', link: '' }
        ], thanks: [{ id: 't1', person: 'Sam', occasion: 'Dinner on Friday', draft_url: '' }] });
      }, 350);
    });
  }

  theme();
  if (tg) { try { tg.ready(); tg.expand(); if (tg.onEvent) tg.onEvent('themeChanged', theme); } catch (e) {} }
  $('date').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(new Date());
  show('demoNote', DEMO);
  $('refresh').addEventListener('click', function () { if (!busy) load(); });
  if (!DEMO && !initData) { state('Open this from the pleko bot in Telegram.', false); show('refresh', false); return; }
  load();
})();
