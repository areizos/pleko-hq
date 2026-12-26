  // ---- Notes on Alex's own iPhone (only inside the native app es.pleko.hq; see _app/360) ----
  // Made by the phone itself: no server, no paid Apple account. Re-planned every time 360 loads.
  // Two quiet notes a day for the next 14 days: morning (09:17) and evening (20:30). No guilt wording.
  // Turn off: iPhone Settings > pleko 360 > Notifications, or localStorage 'pleko-360-notes' = 'off'.
  function appNotes() {
    if (DEMO) return;
    var C = window.Capacitor, LN = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.LocalNotifications;
    if (!LN) return;
    try { if (localStorage.getItem('pleko-360-notes') === 'off') { LN.cancel({ notifications: ids() }); return; } } catch (e) {}
    function ids() { var a = []; for (var i = 0; i < 28; i++) a.push({ id: 3600 + i }); return a; }
    LN.checkPermissions().then(function (p) { return p.display === 'granted' ? p : LN.requestPermissions(); }).then(function (p) {
      if (p.display !== 'granted') return;
      var nx = nowStep(), title = nx && nx.title ? String(nx.title).slice(0, 80) : '', list = [], now = new Date();
      for (var d = 0; d < 14; d++) {
        var m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 9, 17), e = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 20, 30);
        var body = title ? 'Your one step for today is ready: ' + title : 'Nothing waiting for you. Open it when you want.';
        if (d > 0 || m <= now) body = 'Your one step for today is ready.';
        if (m > now) list.push({ id: 3600 + d * 2, title: 'pleko 360', body: body, schedule: { at: m, allowWhileIdle: true } });
        if (e > now) list.push({ id: 3601 + d * 2, title: 'pleko 360', body: 'Check-in is open when you want it.', schedule: { at: e, allowWhileIdle: true } });
      }
      return LN.cancel({ notifications: ids() }).then(function () { return LN.schedule({ notifications: list }); });
    }).catch(function () {});
  }

  // Tells the Home Screen widget (Swift, _app/360/ios/App/PlekoWidget) what the one next step is.
  function appWidget() {
    if (DEMO) return;
    var C = window.Capacitor; if (!(C && C.isNativePlatform && C.isNativePlatform())) return;
    var nx = nowStep(), open = data.steps.filter(function (s) { return !s.done; }).length;
    var o = { title: nx && nx.title ? String(nx.title).slice(0, 120) : '', more: Math.max(0, open - 1) };
    try { var f = C.Plugins && C.Plugins.PlekoStep ? C.Plugins.PlekoStep.set : null; (f ? C.Plugins.PlekoStep.set(o) : C.nativePromise('PlekoStep', 'set', o)).catch(function () {}); } catch (e) {}
  }
