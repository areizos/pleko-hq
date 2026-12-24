  /* ---------- household bills (Postgres via n8n; amounts hidden until Show amounts) ---------- */
  var billRange = 12, billEdit = null, billsAll = false;
  var BILLC = { Electricity: '--teal', Water: '--navy' };
  function eur(n) { return (Math.round(n * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €'; }
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  // Spread each bill over the months it covers (by days), so 2-monthly water bills show as a monthly cost.
  function billMonths(bills, n) {
    var now = new Date(), months = [];
    for (var k = n - 1; k >= 0; k--) { var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)); months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), year: d.getUTCFullYear(), by: {}, notes: [] }); }
    var idx = {}; months.forEach(function (m, i) { idx[m.key] = i; });
    bills.forEach(function (b) {
      var s0 = ymd(b.start), e0 = ymd(b.end); if (!isFinite(s0) || !isFinite(e0) || e0 < s0) { s0 = e0 = ymd(b.issued); } if (!isFinite(s0)) return;
      var total = Math.round((e0 - s0) / 864e5) + 1, cur = s0;
      while (cur <= e0) {
        var d = new Date(cur), mk = d.toISOString().slice(0, 7), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1), endM = Math.min(e0, next - 864e5);
        var days = Math.round((endM - cur) / 864e5) + 1;
        if (idx[mk] != null) { var m = months[idx[mk]]; m.by[b.category] = (m.by[b.category] || 0) + b.amount * days / total; }
        cur = next;
      }
      var ek = String(b.end || b.issued).slice(0, 7); if (b.note && idx[ek] != null) months[idx[ek]].notes.push(b.note);
    });
    return months;
  }
  function billChart(months, cats) {
    var max = 1; months.forEach(function (m) { var t = 0; cats.forEach(function (c) { t += m.by[c] || 0; }); m.total = t; max = Math.max(max, t); });
    var W = 600, H = 120, gap = Math.max(2, Math.round(W / months.length * 0.3)), bw = W / months.length - gap;
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + (H + 18)); s.setAttribute('class', 'bill-chart'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Monthly household bills');
    months.forEach(function (m, i) {
      var x = i * (bw + gap), y = H;
      cats.forEach(function (c) {
        var v = m.by[c] || 0; if (!v) return; var h = v / max * (H - 4);
        var r = document.createElementNS(SVGNS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y - h); r.setAttribute('width', bw); r.setAttribute('height', Math.max(1, h)); r.setAttribute('rx', 2); r.setAttribute('fill', 'var(' + (BILLC[c] || '--orange') + ')'); s.append(r); y -= h;
      });
      var t = document.createElementNS(SVGNS, 'title'); t.textContent = m.label + ' ' + m.year + ': ' + eur(m.total) + (m.notes.length ? ' · ' + m.notes.join(' · ') : '');
      var hit = document.createElementNS(SVGNS, 'rect'); hit.setAttribute('x', x - gap / 2); hit.setAttribute('y', 0); hit.setAttribute('width', bw + gap); hit.setAttribute('height', H); hit.setAttribute('fill', 'transparent'); hit.append(t); s.append(hit);
      if (m.notes.length) { var dt = document.createElementNS(SVGNS, 'circle'); dt.setAttribute('cx', x + bw / 2); dt.setAttribute('cy', y - 6); dt.setAttribute('r', 2.2); dt.setAttribute('fill', 'var(--orange)'); s.append(dt); }
      var step = months.length > 24 ? 6 : 3;
      if (i % step === (months.length - 1) % step) { var tx = document.createElementNS(SVGNS, 'text'); tx.setAttribute('x', x + bw / 2); tx.setAttribute('y', H + 13); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('class', 'bc-lab'); tx.textContent = m.label + (m.label === 'Jan' || i === 0 ? ' ' + String(m.year).slice(2) : ''); s.append(tx); }
    });
    return s;
  }
  function billNoteEditor(bl, host) {
    var f = el('form', 'bill-note-form'); var inp = el('input'); inp.type = 'text'; inp.maxLength = 300; inp.autocomplete = 'off'; inp.value = bl.note || ''; inp.placeholder = 'One line: why it went up or down?'; inp.setAttribute('aria-label', 'Comment on this bill');
    var sv = el('button', 'go', 'Save'); sv.type = 'submit'; var cn = el('button', null, 'Cancel'); cn.type = 'button';
    cn.addEventListener('click', function () { billEdit = null; render(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var old = { note: bl.note, needs: bl.needs }; bl.note = inp.value.trim().slice(0, 300); bl.needs = false; billEdit = null; render();
      send({ kind: 'bill_note', id: bl.id, note: bl.note }, function () { bl.note = old.note; bl.needs = old.needs; });
      toast('Comment saved.');
    });
    f.append(inp, sv, cn); host.append(f); setTimeout(function () { inp.focus(); }, 0);
  }
  function billsCard() {
    var all = Array.isArray(data.bills) ? data.bills.slice() : null; if (!all || !all.length) return null;
    all.sort(function (a, b) { return String(a.end || a.issued).localeCompare(String(b.end || b.issued)) || a.id - b.id; });
    var c = card('Household bills', '--orange', 'bills');
    var cats = []; all.forEach(function (b) { if (cats.indexOf(b.category) < 0) cats.push(b.category); });
    // New bills waiting for a one-line comment (shown even with amounts hidden)
    all.filter(function (b) { return b.needs && !b.note; }).forEach(function (bl) {
      var nb = el('div', 'bill-new'); nb.append(el('b', null, 'New bill: ' + bl.provider + (moneyShown ? ', ' + eur(bl.amount) : '')));
      if (billEdit === bl.id) billNoteEditor(bl, nb);
      else { var ab = el('button', 'chip', 'Add a comment'); ab.type = 'button'; ab.addEventListener('click', function () { billEdit = bl.id; render(); }); nb.append(ab); }
      c.append(nb);
    });
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    c.append(b);
    if (!moneyShown) return c;
    // 1. latest bill per category + change vs the previous one
    var lt = el('div', 'bill-latest');
    cats.forEach(function (cat) {
      var list = all.filter(function (x) { return x.category === cat; }); var L = list[list.length - 1], P = list[list.length - 2];
      var box = el('div', 'bill-tile'); box.style.setProperty('--c', 'var(' + (BILLC[cat] || '--orange') + ')');
      box.append(el('small', null, cat + ' · ' + L.provider), el('b', null, eur(L.amount)));
      var per = fmtDate(L.start) + ' to ' + fmtDate(L.end); box.append(el('span', 'meta-l', per));
      if (P) { var d = L.amount - P.amount, pc = P.amount ? Math.round(d / P.amount * 100) : 0; box.append(el('span', 'bill-delta', (d > 0 ? '▲ +' : d < 0 ? '▼ ' : '= ') + eur(d).replace(/^-/, '−') + (P.amount ? ' (' + (pc > 0 ? '+' : '') + pc + '%)' : '') + ' vs previous')); }
      if (L.discount) box.append(el('span', 'bill-tag', 'Discount'));
      lt.append(box);
    });
    c.append(lt);
    // 2. monthly trend
    var seg = el('div', 'seg bill-seg');
    [12, 24, 36].forEach(function (n) { var sb = el('button', billRange === n ? 'on' : null, n + ' months'); sb.type = 'button'; sb.setAttribute('aria-pressed', String(billRange === n)); sb.addEventListener('click', function () { billRange = n; render(); }); seg.append(sb); });
    var hd = el('div', 'bill-head'); hd.append(el('h4', 'ask-sub', 'Monthly cost'), seg); c.append(hd);
    c.append(billChart(billMonths(all, billRange), cats));
    var lg = el('div', 'trend-legend'); cats.forEach(function (cat) { var k = el('span', 'trend-key'); var i = el('i'); i.style.background = 'var(' + (BILLC[cat] || '--orange') + ')'; k.append(i, document.createTextNode(cat)); lg.append(k); });
    var nk = el('span', 'trend-key'); var ni = el('i', 'dotk'); nk.append(ni, document.createTextNode('has a comment')); lg.append(nk);
    c.append(lg, el('p', 'meta-l', 'Water comes every 2 months, so each bill is spread over the months it covers. Hover a bar for the total and comments.'));
    // 3 + 4. bills with comments and discount tags
    c.append(el('h4', 'ask-sub', 'All bills'));
    var from = new Date(); from.setMonth(from.getMonth() - billRange); var fromS = from.toISOString().slice(0, 10);
    var ul = el('ul', 'bill-list');
    var shown = all.slice().reverse().filter(function (x) { return String(x.end || x.issued) >= fromS; });
    var more = shown.length > 8 && !billsAll ? shown.length : 0; if (more) shown = shown.slice(0, 8);
    shown.forEach(function (bl) {
      var li = el('li'); li.style.setProperty('--c', 'var(' + (BILLC[bl.category] || '--orange') + ')');
      var top = el('div', 'bill-row'); top.append(el('i', 'bill-dot'), el('span', 'bill-when', fmtDate(bl.end || bl.issued)), el('span', 'bill-prov', bl.category + ' · ' + bl.provider + (bl.usage != null ? ' · ' + bl.usage + ' ' + bl.unit : '')));
      if (bl.discount) { var tg = el('span', 'bill-tag', 'Discount'); if (bl.discountNote) tg.title = bl.discountNote; top.append(tg); }
      top.append(el('b', 'bill-amt', eur(bl.amount)));
      li.append(top);
      if (billEdit === bl.id) billNoteEditor(bl, li);
      else {
        var nt = el('button', 'bill-note' + (bl.note ? '' : ' empty'), bl.note ? bl.note + ' ✎' : 'Add a comment ✎'); nt.type = 'button'; nt.title = 'Edit comment';
        nt.addEventListener('click', function () { billEdit = bl.id; render(); }); li.append(nt);
      }
      ul.append(li);
    });
    c.append(ul);
    if (more) { var sm = el('button', 'show-more', 'Show all ' + more); sm.type = 'button'; sm.addEventListener('click', function () { billsAll = true; render(); }); c.append(sm); }
    return c;
  }
  /* ---------- payments (Holded → Notion mirror, synced once a day by n8n; amounts hidden until Show amounts) ---------- */
  function eur0(n) { return Math.round(n || 0).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function showAmountsBtn() {
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    return b;
  }
  function paymentsCard() {
    var P = data.payments; if (!P || P.error) return null;
    var c = card('Payments', '--navy', 'payments');
    var od = P.overdue || [], up = P.upcoming || [];
    c.append(el('p', 'meta-l', (P.owed && P.owed.count ? plural(P.owed.count, 'invoice', 'invoices') + ' waiting to be paid' + (od.length ? ', ' + od.length + ' overdue.' : '.') : 'Nothing waiting to be paid.') + (P.synced ? ' From Holded, synced ' + fmtDate(P.synced) + '.' : '')));
    if (od.length) {
      c.append(el('h4', 'ask-sub', 'Overdue'));
      var ul = el('ul', 'pay-list');
      od.forEach(function (x) { var li = el('li', 'late'); li.append(el('i', 'tl red'), el('span', 'pay-no', x.no), el('span', 'pay-cl', x.client), el('span', 'pay-d', plural(x.days, 'day', 'days') + ' late')); if (moneyShown) li.append(el('b', 'pay-amt', eur(x.left))); ul.append(li); });
      c.append(ul);
    }
    c.append(showAmountsBtn());
    if (moneyShown) {
      var M = P.made || {}, st = el('div', 'stats');
      st.append(stat(eur0(M.month || 0), 'made this month'), stat(eur0(M.quarter || 0), 'this quarter'), stat(eur0(M.year || 0), 'this year'));
      c.append(el('p', 'meta-l', 'Made = invoiced before IVA, by issue date.'), st);
      if (P.months && P.months.length) c.append(bars(P.months, 0, '--navy', function (w) { return w.label + ': ' + w.count.toLocaleString('es-ES') + ' €'; }));
      var ow = el('div', 'stats'); ow.append(stat(eur0((P.owed && P.owed.total) || 0), 'still owed'), stat(eur0(P.collected_year || 0), 'collected this year'));
      c.append(ow);
      if (up.length) {
        c.append(el('h4', 'ask-sub', 'Coming due'));
        var ul2 = el('ul', 'pay-list');
        up.forEach(function (x) { var li = el('li'); li.append(el('i', 'tl grey'), el('span', 'pay-no', x.no), el('span', 'pay-cl', x.client), el('span', 'pay-d', x.due ? 'due ' + fmtDate(x.due) : 'no due date'), el('b', 'pay-amt', eur(x.left))); ul2.append(li); });
        c.append(ul2);
      }
    }
    var h = el('a', 'h-link pay-pot', 'Hacienda pot →'); h.href = '#hacienda'; h.title = 'How much to keep aside for taxes';
    var p = el('p', 'meta'); p.append(h); c.append(p);
    return c;
  }
  function haciendaView() {
    var wrap = el('div', 'focus'), P = data.payments;
    var back = el('a', 'h-link', '← Clients'); back.href = '#clients'; var bp = el('p', 'meta'); bp.append(back); wrap.append(bp);
    var c = card('Hacienda pot', '--navy', 'pot');
    if (!P || P.error || !P.tax) { c.append(el('p', 'meta-l', 'No invoice data yet. It appears after the daily Holded sync.')); wrap.append(c); return wrap; }
    c.append(el('p', 'meta-l', 'Money from your invoices that is not yours to spend: IVA you charged, plus income tax (IRPF) to set aside. Estimate before expenses, not tax advice.'));
    c.append(showAmountsBtn());
    if (!moneyShown) { wrap.append(c); return wrap; }
    P.tax.forEach(function (q) {
      var box = el('div', 'pot-q');
      box.append(el('h4', 'ask-sub', q.label + ' · pay by ' + fmtDate(q.deadline) + (q.days === 0 ? ' (today)' : ' (in ' + plural(q.days, 'day', 'days') + ')')));
      var st = el('div', 'stats');
      st.append(stat(eur(q.pot), 'keep aside'), stat(eur(q.iva), 'IVA charged (model 303)'), stat(eur(q.irpf), 'IRPF set-aside (model 130)'));
      box.append(st);
      box.append(el('p', 'meta-l', plural(q.invoices, 'invoice', 'invoices') + ', ' + eur(q.base) + ' before IVA. IRPF = 20% of that minus the ' + eur(q.retention) + ' your clients already withheld.'));
      c.append(box);
    });
    c.append(el('p', 'meta-l', 'Expenses with IVA lower the 303, and expenses lower the 130 too, so the real bill is usually smaller. Check the numbers in Holded before you file.'));
    wrap.append(c);
    return wrap;
  }
  function moneyCard() {
    var c = card('Money at a glance (monthly, from My Expenses)', '--teal', 'money');
    var m = data.money;
    if (data.demo && data.demoIncome) {
      c.append(el('p', 'meta-l', 'Income by month (€).'), bars(data.demoIncome, 0, '--teal', function (w) { return w.label + ': ' + w.count.toLocaleString('es-ES') + ' €'; }));
    }
    if (!m || !m.rows || !m.rows.length) {
      c.append(el('p', 'meta-l', 'Not connected yet. The Google connection in n8n needs the Sheets permission.'));
      return c;
    }
    var b = el('button', 'show', moneyShown ? 'Hide amounts' : 'Show amounts'); b.type = 'button';
    b.setAttribute('aria-expanded', String(moneyShown));
    b.addEventListener('click', function () { moneyShown = !moneyShown; render(); });
    c.append(b);
    if (moneyShown) {
      var t = el('table'), thead = el('tr'); thead.append(el('th'));
      m.head.forEach(function (h) { thead.append(el('th', null, h)); }); t.append(thead);
      m.rows.forEach(function (r) {
        var tr = el('tr'); tr.append(el('td', null, r.label));
        r.values.forEach(function (v) { tr.append(el('td', 'n', v)); }); t.append(tr);
      });
      c.append(t);
    }
    return c;
  }

  function calendarLine() {
    var ev = (data.calendar || []).slice(0, 3); if (!ev.length) return null;
    var d = el('div', 'cal'); d.append(el('small', null, 'Calendar:'));
    var items = el('div', 'cal-items'); d.append(items);
    ev.forEach(function (e) {
      var t = new Date(e.start), when;
      var day = t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      when = e.allDay ? day : day + ', ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      var s = el('span'); s.append(el('b', null, when), document.createTextNode(' ' + e.title)); items.append(s);
    });
    return d;
  }

