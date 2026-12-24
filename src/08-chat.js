  /* ---------- chat drawer + mic (talks to n8n "pleko HQ – 5 chat") ---------- */
  var chatHist = [];
  function chatOpen(first) {
    $('chat').hidden = false; document.body.classList.add('chat-open');
    if (first && !$('chatLog').childElementCount) ask({ quick: 'attention' }, 'What needs me?');
    if (!PHONE.matches) setTimeout(function () { $('chatInput').focus(); }, 50); else sheetSnap(false);
  }
  function chatClose() { $('chat').hidden = true; document.body.classList.remove('chat-open'); }
  // Phone: the chat is a bottom sheet that snaps to half or full height (19 Dec). Drag the handle, or tap it to switch.
  var PHONE = window.matchMedia('(max-width:700px)');
  function sheetSnap(full) { var c = $('chat'); c.classList.toggle('full', !!full); c.style.height = ''; var g = c.querySelector('.grab'); if (g) g.setAttribute('aria-label', full ? 'Make chat half height' : 'Make chat full height'); }
  (function () {
    var c = $('chat'), hd = c.querySelector('header'), g = el('button', 'grab'); g.type = 'button'; g.setAttribute('aria-label', 'Make chat full height');
    hd.prepend(g);
    var y0 = 0, h0 = 0, dragging = false, moved = false, onGrab = false;
    g.addEventListener('click', function (e) { if (e.detail === 0 || !PHONE.matches) sheetSnap(!c.classList.contains('full')); }); // keyboard; taps are handled on pointerup
    hd.addEventListener('pointerdown', function (e) { if (!PHONE.matches || e.target.id === 'chatClose') return; dragging = true; moved = false; onGrab = e.target === g; y0 = e.clientY; h0 = c.getBoundingClientRect().height; c.classList.add('drag'); hd.setPointerCapture(e.pointerId); });
    hd.addEventListener('pointermove', function (e) { if (!dragging) return; var dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true; c.style.height = Math.max(120, Math.min(window.innerHeight * .92, h0 - dy)) + 'px'; });
    var end = function () {
      if (!dragging) return; dragging = false; c.classList.remove('drag'); if (!moved) { c.style.height = ''; if (onGrab) sheetSnap(!c.classList.contains('full')); return; }
      var f = c.getBoundingClientRect().height / window.innerHeight;
      if (f < .3) { c.style.height = ''; c.classList.remove('full'); chatClose(); } else sheetSnap(f > .72);
    };
    hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
    $('chatInput').addEventListener('focus', function () { if (PHONE.matches) sheetSnap(true); });
  })();
  function addMsg(role, text) {
    var m = el('div', 'msg-' + role, text); $('chatLog').append(m); m.scrollIntoView({ block: 'end' }); return m;
  }
  function addCards(cards) {
    (cards || []).slice(0, 25).forEach(function (c) {
      var box = el('div', 'ccard');
      var h = el('div', 'ch'); h.append(el('b', null, c.title || ''));
      if (c.badge) h.append(el('span', 'badge b-' + String(c.badge).toLowerCase().replace(/[^a-z]/g, ''), c.badge));
      box.append(h);
      if (c.meta) box.append(el('small', null, c.meta));
      if (c.summary) box.append(el('p', null, c.summary));
      var row = el('div', 'acts');
      if (c.link && /^https:\/\//.test(c.link)) { var a = el('a', null, (c.linkLabel || 'Open') + ' ↗'); a.href = c.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.append(a); }
      (c.actions || []).forEach(function (ac) {
        var b = el('button', null, ac.label); b.type = 'button';
        b.addEventListener('click', function () {
          row.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          api(URLS.chat, { auth: true, body: { action: { item: c.id, do: ac.id } } }).then(function (r) {
            if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
            if (r.status !== 200) { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); toast('Not done. Try again.'); return; }
            box.classList.add('done'); row.replaceChildren(el('span', 'ok', '✓ ' + (r.body.reply || 'Done.')));
            if (ac.id === 'step_done') celebrate();
            load();
          }).catch(function () { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); toast('No connection.'); });
        });
        row.append(b);
      });
      box.append(row); $('chatLog').append(box);
    });
    var last = $('chatLog').lastElementChild; if (last) last.scrollIntoView({ block: 'end' });
  }
  // "Working on it" trail (19 Dec): real stages only. Step 1 is done the moment the request leaves; step 2 is live (orange dot) with honest seconds.
  function trail(steps) {
    var box = el('div', 'ctrail'); box.setAttribute('role', 'status');
    var done = el('div', 'ct-step ok'); done.append(el('i'), el('span', null, steps[0])); 
    var live = el('div', 'ct-step live'); var lt = el('span', null, steps[1]); var secs = el('small'); live.append(el('i'), lt, secs);
    box.append(done, live); $('chatLog').append(box); box.scrollIntoView({ block: 'end' });
    var t0 = Date.now(), iv = setInterval(function () {
      var n = Math.round((Date.now() - t0) / 1000); if (n >= 3) secs.textContent = n + ' s';
      if (n === 20 && !box.querySelector('.ct-slow')) box.append(el('div', 'ct-slow', 'Still working. Bigger asks take longer.'));
    }, 1000);
    box.stop = function () { clearInterval(iv); box.remove(); };
    return box;
  }
  function ask(body, label) {
    if (label) addMsg('user', label);
    if (body.message) chatHist.push({ role: 'user', text: body.message });
    var wait = trail(body.audio ? ['Voice note sent', 'Listening back and sorting it'] : [body.quick ? 'Asked' : 'Message sent', 'Working on it']);
    if (body.message) body.history = chatHist.slice(-7, -1);
    api(URLS.chat, { auth: true, body: body }).then(function (r) {
      wait.stop();
      if (r.status === 401) { setToken(''); showLogin('Please sign in again.'); return; }
      if (r.status !== 200) { addMsg('assistant', 'That did not work. Try again.'); return; }
      var t = String(r.body.reply || '').slice(0, 3000);
      if (t) { addMsg('assistant', t); chatHist.push({ role: 'assistant', text: t }); }
      addCards(r.body.cards);
      if (r.body.checkin || r.body.ask) celebrate(r.body.reply);
      if (r.body.ask) asks = null;
      if (body.audio) load();
    }).catch(function () { wait.stop(); addMsg('assistant', 'No connection to pleko 360.'); });
  }
  $('chatForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('chatInput').value.trim().slice(0, 500); if (!v) return;
    $('chatInput').value = ''; ask({ message: v }, v);
  });
  $('chatClose').addEventListener('click', chatClose);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('chat').hidden) chatClose(); });
  document.querySelectorAll('[data-quick]').forEach(function (b) {
    b.addEventListener('click', function () { ask({ quick: b.getAttribute('data-quick') }, b.textContent); });
  });

  var rec = null;
  function micButton() {
    var b = el('button', 'mic' + (rec ? ' on' : ''), null); b.type = 'button'; b.id = 'micBtn';
    b.setAttribute('aria-label', rec ? 'Stop recording' : 'Record a voice note'); b.title = b.getAttribute('aria-label');
    {
      var sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '20'); sv.setAttribute('height', '20'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('class', 'mic-ico');
      [['rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }]].forEach(function (d) { var n = document.createElementNS(SVGNS, d[0]); Object.keys(d[1]).forEach(function (k) { n.setAttribute(k, d[1][k]); }); sv.append(n); });
      b.append(sv);
    }
    b.addEventListener('click', toggleMic); return b;
  }
  function setMicState() { var o = $('micBtn'); if (o) o.replaceWith(micButton()); var dm = document.querySelector('.dock .dmic'); if (dm) dm.classList.toggle('on', !!rec); }
  // Phone dock: thumb-reach navigation + mic + chat (shown only on narrow screens by CSS).
  function dockIcon(paths) {
    var sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('aria-hidden', 'true');
    paths.forEach(function (d) { var n = document.createElementNS(SVGNS, d[0]); Object.keys(d[1]).forEach(function (k) { n.setAttribute(k, d[1][k]); }); sv.append(n); });
    return sv;
  }
  function renderDock(view) {
    var d = document.querySelector('.dock');
    if (!d) { d = el('div', 'dock'); d.setAttribute('role', 'navigation'); d.setAttribute('aria-label', 'Quick actions'); document.body.append(d); document.body.classList.add('has-dock'); }
    d.replaceChildren();
    var item = function (href, label, icon, on) { var a = el('a', on ? 'on' : null); a.href = href; a.append(dockIcon(icon), el('span', null, label)); if (on) a.setAttribute('aria-current', 'page'); return a; };
    d.append(item('#overview', 'Today', [['path', { d: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z' }]], view === 'overview'));
    d.append(item('#tasks', 'Plan', [['path', { d: 'M9 6h11M9 12h11M9 18h11' }], ['path', { d: 'M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' }]], view === 'tasks'));
    var m = el('button', 'dmic' + (rec ? ' on' : '')); m.type = 'button'; m.setAttribute('aria-label', 'Record a voice note');
    m.append(dockIcon([['rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }], ['path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0' }], ['path', { d: 'M12 17.5V21' }]]));
    m.addEventListener('click', toggleMic); d.append(m);
    var c = el('button', null); c.type = 'button'; c.append(dockIcon([['path', { d: 'M4 5h16v11H9l-5 4z' }]]), el('span', null, 'Chat'));
    c.addEventListener('click', function () { if ($('chat').hidden) chatOpen(true); else chatClose(); }); d.append(c);
    d.append(item('#me', 'Me', [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6' }]], view === 'me'));
  }
  function toggleMic() {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('This browser cannot record.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
      var mime = types.filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0] || '';
      var r = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      var chunks = [], AC = window.AudioContext || window.webkitAudioContext, ctx = AC ? new AC() : null, an = null, buf = null;
      if (ctx) { an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); buf = new Float32Array(an.fftSize); if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); }
      var start = Date.now(), lastLoud = start, heard = false, live = false;
      (function watch() {
        if (r.state !== 'recording') return;
        var now = Date.now();
        if (an) {
          an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          var lvl = Math.sqrt(sum / buf.length); if (lvl > 0) live = true;
          if (lvl > 0.015) { heard = true; lastLoud = now; }
          // Auto-stop only when the level meter really works (iPhone can return silence here); pauses to think are fine up to 3.5 s.
          if (live && heard && now - lastLoud > 3500) { r.stop(); return; }
          if (live && !heard && now - start > 20000) { r.stop(); return; }
        }
        if (now - start > 180000) { r.stop(); return; }
        setTimeout(watch, 100);
      })();
      r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      r.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); }); if (ctx) ctx.close();
        rec = null; setMicState();
        var blob = new Blob(chunks, { type: (r.mimeType || mime || 'audio/webm') });
        if (blob.size < 2000) { toast('I did not hear anything.'); return; }
        var fr = new FileReader();
        fr.onload = function () {
          var data64 = String(fr.result).split(',')[1] || '';
          chatOpen(false); ask({ audio: { mime: blob.type, data: data64 } }, 'Voice note');
        };
        fr.readAsDataURL(blob);
      };
      rec = r; r.start(250); setMicState(); toast('Listening… tap the mic again to stop.');
    }).catch(function () { toast('Microphone blocked. Allow it in the address bar.'); });
  }

