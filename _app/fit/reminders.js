/* Workout reminders, only in the iPhone and Android app. The phone makes them itself: nothing is sent to a server.
   make-web.mjs connects this file to the app: a row in Settings, and a fresh plan whenever workouts or settings change. */
(function () {
  'use strict';
  var KEY = 'fit2-rem', WEEKS = 4, LINES = [
    'A workout day, if you fancy it. Your next session is ready.',
    'Got a little time? Say how long, and pleko Fit picks the exercises.',
    'Your next session is ready when you are.'
  ];
  var DAYS = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]];
  var kit = null, turn = Promise.resolve();

  function phone(method, options) { return window.Capacitor.nativePromise('LocalNotifications', method, options || {}); }
  function clean(r) {
    r = r || {};
    return {
      on: r.on === true,
      days: Array.isArray(r.days) ? r.days.filter(function (d) { return d >= 0 && d <= 6 && d % 1 === 0; }) : [],
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : '18:00'
    };
  }
  function read() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return clean(); } }
  function write(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} }
  function dayKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  // The next four weeks, one by one, so that a day with a logged workout can be left out.
  // Nobody opens the app for four weeks? Then the reminders stop by themselves.
  function list(r, now, logged) {
    var out = [], hm = r.time.split(':');
    if (!r.on) return out;
    for (var i = 0; i < WEEKS * 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, +hm[0], +hm[1]);
      if (r.days.indexOf(d.getDay()) < 0 || d <= now || logged[dayKey(d)]) continue;
      out.push({ id: 7000 + i, title: 'pleko Fit', body: LINES[out.length % LINES.length], schedule: { at: d, allowWhileIdle: true }, isExactNotification: false, smallIcon: 'ic_stat_fit', iconColor: '#14787A' });
    }
    return out;
  }
  // One at a time, so that two quick changes cannot leave a mix of old and new reminders.
  function inTurn(job) { turn = turn.then(job, job); return turn; }
  function clear() {
    return phone('getPending').then(function (p) {
      var ids = (p.notifications || []).map(function (n) { return { id: n.id }; });
      return ids.length ? phone('cancel', { notifications: ids }) : null;
    });
  }
  function plan() {
    return inTurn(function () {
      return clear().then(function () {
        if (!kit || !kit.signedIn()) return null;
        var logged = {}; kit.logs().forEach(function (l) { logged[l[0]] = 1; });
        var todo = list(read(), new Date(), logged);
        return todo.length ? phone('schedule', { notifications: todo }) : null;
      });
    });
  }

  function summary() {
    var r = read(); if (!r.on || !r.days.length) return 'off';
    return DAYS.filter(function (d) { return r.days.indexOf(d[1]) >= 0; }).map(function (d) { return d[0]; }).join(', ') + ' · ' + r.time;
  }
  function screen() {
    var r = read(), first = !r.days.length, days = first ? [1, 3, 5] : r.days;
    kit.shell('<header class="top"><button class="link" id="back">‹ Settings</button></header><h1>Workout <em>reminders</em></h1>' +
      '<p class="lead">Pick your days and a time. If you have already trained that day, your phone stays quiet.</p>' +
      '<p class="group">Days</p><div class="nums">' + DAYS.map(function (d) { return '<button type="button" class="chip" data-d="' + d[1] + '" aria-pressed="' + (days.indexOf(d[1]) >= 0) + '">' + d[0] + '</button>'; }).join('') + '</div>' +
      '<label for="rt">Time</label><input class="field" id="rt" type="time" value="' + r.time + '">' +
      '<div class="stick"><p class="err" id="err" role="alert"></p><button class="btn big" id="ok">' + (r.on ? 'Save' : 'Turn on reminders') + '</button></div>' +
      (r.on ? '<div class="stack"><button class="btn ghost" id="off">Turn off reminders</button></div>' : ''));
    kit.on('#back', kit.settings);
    kit.on('[data-d]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
    kit.on('#off', function () { r.on = false; write(r); plan().then(kit.settings, kit.settings); });
    kit.on('#ok', function (b) {
      var picked = [].map.call(document.querySelectorAll('[data-d][aria-pressed=true]'), function (x) { return +x.dataset.d; }), t = document.getElementById('rt').value;
      if (!picked.length) { kit.say('Pick at least one day.'); return; }
      if (!/^\d\d:\d\d/.test(t)) { kit.say('Pick a time.'); return; }
      b.disabled = true; kit.say('');
      phone('requestPermissions').then(function (p) {
        if (p.display !== 'granted') { b.disabled = false; kit.say('Your phone is blocking them. Open its Settings, find pleko Fit, allow notifications, then try again here.'); return null; }
        write({ on: true, days: picked, time: t.slice(0, 5) });
        return plan().then(kit.settings);
      }).catch(function () { b.disabled = false; kit.say('That did not work. Try again.'); });
    });
  }

  window.PlekoReminders = {
    attach: function (k) { kit = k; document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') plan().catch(function () {}); }); plan().catch(function () {}); },
    changed: function () { plan().catch(function () {}); },
    summary: summary, screen: screen, list: list
  };
})();
