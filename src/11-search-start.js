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
