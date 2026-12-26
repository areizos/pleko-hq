/* Runs first, only inside the iPhone and Android app (make-web.mjs puts it there).
   The app is already on the phone, so the "save it to your Home Screen" screen must not show. */
(function () {
  'use strict';
  try { Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }); } catch (e) {}
})();
