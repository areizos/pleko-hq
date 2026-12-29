/* pleko HQ. This file holds no personal data: everything shown comes from n8n after sign-in. */
/* BUILT FILE. The source is in /src (11 parts, in order). Edit the parts, then run: python3 _build/build.py */
(function () {
  'use strict';

  var BUILD = 98; // keep equal to version.json and the ?v= in index.html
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

