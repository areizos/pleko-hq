# pleko feedback kit

A screen any pleko app can open so people can send an idea or a problem report, typed or as a voice note of up to one minute.

## The three parts

1. **The screen** (this folder): `feedback.js` and `feedback.css`. It knows nothing about the app around it.
2. **The door** (one small n8n flow per app): checks who is asking, using that app's own sign-in, then hands the report on. Example: "pleko Fit – 5 feedback".
3. **The inbox** (one shared n8n flow, "pleko feedback – inbox (shared)"): checks the content and the daily limits, turns a voice note into text (the recording is not kept), writes one row in the Notion database "pleko feedback inbox" and sends a normal push that says only that something arrived.

## Adding it to another app

1. Load the two files on the page:
   `<link rel="stylesheet" href="/kit/feedback/feedback.css?v=1">` and `<script src="/kit/feedback/feedback.js?v=1"></script>`.
2. Open it from a button:

   ```js
   PlekoFeedback.open({
     context: { where: 'Settings', version: BUILD },
     send: function (payload) {
       // post payload to this app's own door, with this app's own sign-in
       // resolve with { ok: true } or { ok: false, error: 'full' | 'voice' | 'empty' }
     }
   });
   ```

   Options: `words` (replace any on-screen text, see `WORDS` in `feedback.js`), `voice: false` (typed only), `kind` (`problem`, `idea` or `other` to start on), `onClose`.
   Also there: `PlekoFeedback.close()`, `PlekoFeedback.isOpen()`, `PlekoFeedback.canRecord()`.
3. In n8n, copy an existing door into the app's folder. Change its web address, its sign-in check and the two names in "Pack it for the inbox" (`APP`, `PUSH_APP`).
4. In the inbox flow's settings, add the new door to the flows allowed to call it.
5. In Notion, add the app's name as an option of the "App" field.
6. Give the door the failure alert and a row in `pushover_flow_map`.

## Rules

- The door decides who is asking. The screen never sends a name or a person ID, and the inbox ignores any it is sent.
- No door without a sign-in check: the inbox can spend money on turning speech into text.
- The page's Content-Security-Policy stays as it is. The screen needs only `script-src 'self'`, `style-src 'self'` and the door's address in `connect-src`. Playback uses Web Audio, so no `media-src`.
- Limits live in the inbox: 10 reports a day per person and app, 150 a day in total, 40 voice notes a day, 2,000 characters, one minute.
- The app's privacy note must say that reports are kept and that voice notes pass through an AI service.
- The screen asks people to keep health details out. Do not add fields that invite them.
- Bump `?v=N` on both files in every app that loads them when either file changes.
