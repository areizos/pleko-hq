/* pleko feedback: one small screen any pleko app can open, so people can send an idea or report a problem,
   typed or as a short voice note. The app itself decides how it is sent, so its own sign-in is used.
   How to add it to an app: README.md in this folder. */
(function () {
  'use strict';
  var MAX_SECS = 60, MAX_CHARS = 2000;
  // Every word on the screen. An app can replace any of them (other language, other name) with open({ words: {...} }).
  var WORDS = {
    title: 'What is on your <em>mind</em>?',
    close: 'Close',
    kinds: 'What kind of message',
    problem: 'Something is not working',
    idea: 'I have an idea',
    other: 'Something else',
    label: 'Your message',
    hint: 'What happened, or what would make this better?',
    record: 'Record a voice note',
    stop: 'Stop',
    clip: 'Voice note',
    play: 'Play',
    playing: 'Stop',
    remove: 'Delete',
    note: 'This goes to Alex with your first name, the screen you were on and your type of phone. Keep it about the app: no health details, please.',
    voiceNote: 'A voice note is turned into text by an AI service (OpenAI). The recording is not kept.',
    send: 'Send to Alex',
    sending: 'Sending…',
    thanks: 'Sent. <em>Thank you</em>',
    thanksLine: 'Alex reads every one, usually with a coffee.',
    back: 'Back to the app',
    errEmpty: 'Type a few words or record a voice note first.',
    errMic: 'I could not use the microphone. Check that this app is allowed to use it, or type instead.',
    errShort: 'That was too short to hear. Try again.',
    errFull: 'That is plenty for one day, thank you. Try again tomorrow.',
    errVoice: 'I could not make out the voice note. Try again, or type it.',
    errSend: 'That did not go through. Try again in a moment.',
    errOffline: 'No connection. Your message is still here: try again in a moment.'
  };
  var dlg = null, o = null, W = WORDS, draft = { kind: 'problem', text: '' };
  var rec = null, stream = null, chunks = [], clip = null, t0 = 0, timer = null, AC = null, src = null, busy = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return dlg ? dlg.querySelector('#pf-' + id) : null; }
  function say(t) { var e = $('err'); if (e) e.textContent = t || ''; }
  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function canRecord() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
  function pickType() {
    var c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < c.length; i++) { try { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} }
    return '';
  }
  // Only the kind of device, never the full technical fingerprint of the browser.
  function device() {
    var u = navigator.userAgent || '', m, d = 'Other device';
    if ((m = /iPhone OS (\d+)[_.](\d+)/.exec(u))) d = 'iPhone, iOS ' + m[1] + '.' + m[2];
    else if ((m = /iPad.*OS (\d+)[_.](\d+)/.exec(u))) d = 'iPad, iPadOS ' + m[1] + '.' + m[2];
    else if ((m = /Android (\d+)/.exec(u))) d = 'Android ' + m[1];
    else if (/Macintosh/.test(u)) d = 'Mac';
    else if (/Windows/.test(u)) d = 'Windows';
    var b = /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'browser';
    var home = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    return d + ', ' + (home ? 'Home Screen app' : b + ' tab');
  }

  function stopSound() { try { if (src) src.stop(); } catch (e) {} src = null; var p = $('play'); if (p) p.textContent = W.play; }
  function stopMic() {
    if (timer) { clearInterval(timer); timer = null; }
    try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    stream = null;
  }
  function showClip() {
    var r = $('rec'), c = $('clip');
    if (!r) return;
    r.hidden = !!clip || !canRecord(); r.classList.remove('pf-live'); $('rec-t').textContent = W.record;
    c.hidden = !clip; if (clip) $('len').textContent = W.clip + ', ' + mmss(clip.secs);
    $('vnote').hidden = !canRecord();
  }
  function startRec() {
    say(''); stopSound();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      if (!dlg) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; chunks = [];
      var type = pickType(), opt = { audioBitsPerSecond: 32000 }; if (type) opt.mimeType = type;
      try { rec = new MediaRecorder(s, opt); } catch (e) { rec = new MediaRecorder(s); }
      rec.addEventListener('dataavailable', function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); });
      rec.addEventListener('stop', function () {
        var secs = Math.round((Date.now() - t0) / 1000), kept = rec && rec.keep, blob = new Blob(chunks, { type: (rec && rec.mimeType) || type || 'audio/mp4' });
        stopMic(); rec = null; chunks = [];
        if (!dlg || !kept) return;
        if (secs < 1 || blob.size < 800) { clip = null; say(W.errShort); } else clip = { blob: blob, secs: Math.min(secs, MAX_SECS), type: blob.type };
        showClip();
      });
      rec.keep = true; rec.start(); t0 = Date.now();
      var r = $('rec'); r.classList.add('pf-live');
      var paint = function () {
        var s2 = Math.floor((Date.now() - t0) / 1000);
        if ($('rec-t')) $('rec-t').textContent = W.stop + ' · ' + mmss(s2) + ' / ' + mmss(MAX_SECS);
        if (s2 >= MAX_SECS) stopRec(true);
      };
      paint(); timer = setInterval(paint, 250);
    }).catch(function () { stopMic(); say(W.errMic); });
  }
  function stopRec(keep) { if (timer) { clearInterval(timer); timer = null; } if (rec && rec.state !== 'inactive') { rec.keep = keep; try { rec.stop(); } catch (e) { stopMic(); } } else stopMic(); }
  // Playback goes through the Web Audio API, so the page's Content-Security-Policy needs no extra permission.
  function play() {
    if (src) { stopSound(); return; }
    if (!clip) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      var fr = new FileReader();
      fr.onload = function () {
        AC.decodeAudioData(fr.result, function (buf) {
          if (!dlg || !clip) return;
          src = AC.createBufferSource(); src.buffer = buf; src.connect(AC.destination);
          src.onended = function () { src = null; var p = $('play'); if (p) p.textContent = W.play; };
          src.start(); $('play').textContent = W.playing;
        }, function () { $('play').hidden = true; });
      };
      fr.readAsArrayBuffer(clip.blob);
    } catch (e) { $('play').hidden = true; }
  }
  function toBase64(blob) {
    return new Promise(function (ok, no) {
      var fr = new FileReader();
      fr.onload = function () { ok(String(fr.result).split(',')[1] || ''); };
      fr.onerror = no; fr.readAsDataURL(blob);
    });
  }
  function send() {
    if (busy) return;
    if (rec) { say(''); stopRec(true); return; }
    var text = $('t').value.trim().slice(0, MAX_CHARS);
    if (!text && !clip) { say(W.errEmpty); $('t').focus(); return; }
    var ctx = o.context || {}, p = { kind: draft.kind, text: text, where: String(ctx.where || '').slice(0, 120), version: String(ctx.version || '').slice(0, 20), device: device() };
    busy = true; say(''); stopSound(); var b = $('send'); b.disabled = true; b.textContent = W.sending;
    var done = function (err) { busy = false; if (!dlg) return; b.disabled = false; b.textContent = W.send; say(err); };
    (clip ? toBase64(clip.blob).then(function (a) { p.audio = a; p.mime = clip.type; p.secs = clip.secs; }) : Promise.resolve())
      .then(function () { return o.send(p); })
      .then(function (r) {
        if (!dlg) { busy = false; return; }
        if (r && r.ok) { busy = false; draft.text = ''; clip = null; thanks(); return; }
        var e = r && r.error; done(e === 'full' ? W.errFull : e === 'voice' ? W.errVoice : e === 'empty' ? W.errEmpty : W.errSend);
      })
      .catch(function () { done(W.errOffline); });
  }
  function thanks() {
    dlg.querySelector('.pf-box').innerHTML = '<h1 class="pf-h" id="pf-h" tabindex="-1">' + W.thanks + '</h1><p class="pf-lead">' + esc(W.thanksLine) + '</p><button type="button" class="pf-btn pf-big" id="pf-back">' + esc(W.back) + '</button>';
    $('back').addEventListener('click', close); $('h').focus();
  }
  function close() {
    if (!dlg) return;
    var t = $('t'); if (t) draft.text = t.value;
    if (rec) stopRec(false); else stopMic();
    stopSound(); busy = false;
    var d = dlg, cb = o && o.onClose; dlg = null;
    try { if (d.open && d.close) d.close(); } catch (e) {}
    if (d.parentNode) d.parentNode.removeChild(d);
    document.documentElement.classList.remove('pf-open');
    if (cb) try { cb(); } catch (e) {}
  }
  function open(opts) {
    if (dlg) close();
    o = opts || {}; if (typeof o.send !== 'function') throw new Error('PlekoFeedback.open needs a send function');
    W = {}; Object.keys(WORDS).forEach(function (k) { W[k] = (o.words && o.words[k]) || WORDS[k]; });
    if (o.kind) draft.kind = o.kind;
    dlg = document.createElement('dialog'); dlg.className = 'pf'; dlg.setAttribute('aria-labelledby', 'pf-h');
    var kinds = ['problem', 'idea', 'other'].map(function (k) { return '<button type="button" class="pf-chip" data-k="' + k + '" aria-pressed="' + (draft.kind === k) + '">' + esc(W[k]) + '</button>'; }).join('');
    dlg.innerHTML = '<div class="pf-top"><button type="button" class="pf-link" id="pf-x">' + esc(W.close) + '</button></div><div class="pf-box">' +
      '<h1 class="pf-h" id="pf-h">' + W.title + '</h1>' +
      '<div class="pf-chips" role="group" aria-label="' + esc(W.kinds) + '">' + kinds + '</div>' +
      '<label class="pf-label" for="pf-t">' + esc(W.label) + '</label>' +
      '<textarea class="pf-text" id="pf-t" rows="5" maxlength="' + MAX_CHARS + '" placeholder="' + esc(W.hint) + '"></textarea>' +
      '<button type="button" class="pf-btn pf-ghost pf-rec" id="pf-rec" hidden><i class="pf-dot" aria-hidden="true"></i><span id="pf-rec-t">' + esc(W.record) + '</span></button>' +
      '<div class="pf-clip" id="pf-clip" hidden><span id="pf-len"></span><button type="button" class="pf-link" id="pf-play">' + esc(W.play) + '</button><button type="button" class="pf-link" id="pf-del">' + esc(W.remove) + '</button></div>' +
      '<p class="pf-note">' + esc(W.note) + '<span id="pf-vnote" hidden> ' + esc(W.voiceNote) + '</span></p>' +
      '<p class="pf-err" id="pf-err" role="alert"></p>' +
      '<button type="button" class="pf-btn pf-big" id="pf-send">' + esc(W.send) + '</button></div>';
    document.body.appendChild(dlg);
    $('t').value = draft.text;
    $('x').addEventListener('click', close);
    dlg.addEventListener('cancel', function (ev) { ev.preventDefault(); close(); });
    dlg.querySelectorAll('.pf-chip').forEach(function (b) {
      b.addEventListener('click', function () { draft.kind = b.dataset.k; dlg.querySelectorAll('.pf-chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); });
    });
    $('rec').addEventListener('click', function () { if (rec) stopRec(true); else startRec(); });
    $('play').addEventListener('click', play);
    $('del').addEventListener('click', function () { stopSound(); clip = null; showClip(); });
    $('send').addEventListener('click', send);
    if (o.voice === false) { $('rec').hidden = true; $('vnote').hidden = true; } else showClip();
    document.documentElement.classList.add('pf-open');
    try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
  }
  window.PlekoFeedback = { open: open, close: close, canRecord: canRecord, isOpen: function () { return !!dlg; } };
})();
