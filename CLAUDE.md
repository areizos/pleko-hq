# pleko-hq (pleko 360)

Static dashboard on GitHub Pages (360.pleko.es). This repository is public: no personal data, names or private links in any file.

## Script: edit the parts, not hq.js

- `hq.js` is built. Its source is the 11 files in `/src`, joined in name order by `python3 _build/build.py`. The parts share one function, so a part does not run alone.
- After editing a part: run `python3 _build/build.py`, then `python3 _build/build.py --check`. Commit the parts and `hq.js` together.
- Never edit `hq.js` by hand: the next build would erase the change.

## Versions

- Bump together on every change: `BUILD` in `src/01-core.js`, `version.json` and `?v=N` (twice) in `index.html`. Mini app files in `/tg/` have their own `?v=N`.

## Rules for new code

- New fields that show names must be scrubbed in `demoize()` (`src/02-sign-in-demo.js`).
- New on-screen words need a Spanish entry in `ES_EXACT` or `ES_RX` (`src/03-spanish.js`).
- Every animation sits inside `prefers-reduced-motion: no-preference`.
- Always light theme. Overdue is bright red `#E60000`, due today is orange.

## pleko Fit (/fit/)

- `/fit/` is a separate little app (workout screen, own Home Screen icon), not part of pleko 360 and not built from `/src`. Edit its files directly.
- Its engine is the n8n flow "Workout app" plus a Google Sheet. The app fetches everything once (action `data`), works out sessions itself and saves entries in the background.
- On every change bump together: `BUILD` in `fit/fit.js`, `fit/version.json` and the three `?v=N` in `fit/index.html`. The app reloads itself when `version.json` is newer.
- Exercise drawings live in `fit/fig.js`, keyed by the exercise ID from the Sheet: two poses per exercise, knees and elbows are worked out automatically. Style B: teal figure, orange working muscle, grey equipment. All 72 exercises are drawn (since v3); a new exercise without a drawing falls back to its picture link. Check drawings side by side before publishing (start and end pose).
- Some exercises also have a front view (`FR` in `fit/fig.js`, since v4), shown next to the side view and moving on the same clock. Add one where width matters: stance, grip, elbows. `view: 'Above'` draws it without the ground line (bench presses). In a front pose, `b` must repeat every value that differs from the standing default, or it keeps `a`'s.
- Body types (26 Dec 2026): `BUILDS` in `fit/fig.js` and a fourth argument to `FIG.front(id, t, label, build)` and `FIG.frame(id, t, label, build)`. Without it the figure is drawn as before, so the apps are unchanged. Alex picked `athletic` and a woman to match (`athleticw`: a waist and a bob, `BOB`). `now` is today's figure. The types not chosen (slimmer, slim, fuller) and the compare page `/fit/lab/build/` were removed on 26 Dec 2026; their numbers are kept in Notion ("pleko Fit: body types not chosen (archive)"). Both now have hair so they read as a pair (he: short, `CROP`; a last number in the `BUILDS` row says which), hair is left off behind the head in floor poses, and a figure with hair is shrunk a little when the hair would leave the picture. Without a body type nothing changes. Alex OK'd the pair on 26 Dec 2026 and wants every exercise drawn as a man or a woman, picked once in the set-up: the side view takes the same body types (`'athletic'` = man, `'athleticw'` = woman; hair from the side is `SIDE` and turns with the body), and `fit()` keeps side and front the same size. See all of them on `/fit/all/` (Today, Man, Woman; link option `?b=athleticw`).
- `/fit/all/` is a hidden overview page (noindex, not linked): every exercise on one long screen, one row each, with all its drawings. Its names and cues are a copy of the Sheet in `fit/all/exercises.js`; refresh that file when the Sheet's exercises change. It needs no key and shows no logs.
- Drawing style since v9 (Alex chose "C · Outlined", 26 Dec 2026): body parts are tapered capsules with a dark outline and a light streak (`ln` and `dot` in `fit/fig.js`); equipment and thin lines stay flat (`lnFlat`, `dotFlat`). `fit/fig.js` is also loaded by `/fit/beta/` and copied into the phone apps, so bump its `?v=` there too.
- Jumps (IDs 73 to 79, since v10): an exercise with `arc: N` in `fit/fig.js` is lifted by up to N units halfway between its two poses, so the figure leaves the ground. Rows with "Friends only" = yes in the Sheet are left out of this app and, for the owner only, of `/fit/beta/` (`mine()` in both) (`mine()` in `fit/fit.js`), because Alex does not want jumps in their own sessions; the friends' version shows them.
- Since v11 this app draws every exercise as the athletic man (`WHO` in `fit/fit.js`, passed to `FIG.frame` and `FIG.front`). No question here: it is one person's app.
- The personal key never goes in the repository: it arrives in the link (`?k=`) and stays on the phone.

### /fit/beta/ (pleko Fit with sign-in)

- `/fit/beta/` is the version for invited friends, hidden (noindex, unlinked) until Alex approves the wording. It uses `../fig.js` and `../fit.css`; its own files are `app.js`, `app.css`, `index.html`, `version.json`. On every change bump together: `BUILD` in `app.js`, `version.json` and the `?v=N` of `app.css` and `app.js`.
- On a phone, the sign-in only shows in the saved app; a browser tab shows "First, save it to your Home Screen" (`saveFirst()`), with a small way past it. Reason: an iPhone gives the saved app its own memory, so a sign-in done in Safari is lost. Computers sign in straight away.
- Never add a manifest for iPhone or iPad: its `start_url` would replace the saved link and drop the invite. Android and computers get `app.webmanifest`, and the invite waits in the phone's memory (`fit2-inv`) until it is used.
- A pass lasts 90 days and renews itself each day it is used (n8n flow "the door", step "Good for 90 more days").
- Its server is four n8n flows in the folder "pleko Fit": send a code, check the code, the door, nightly clean-up. The pass (session token) lives on the phone only and travels in the `Authorization` header, never in a link.
- Google sign-in (since v5) is a fifth login flow, "pleko Fit – 6 Google sign-in" (`/webhook/fit-google`). `GOOGLE` in `app.js` holds the client ID, which is public by design; empty means no Google button. The client secret lives only in the n8n credential. The phone keeps a secret (`fit2-g`) and Google sends back a one-time slip that only works with it. Never load a Google script on this page, and never read the slip without checking `state`. The same email means the same person; addresses Google does not vouch for (not Gmail, not a company Google account) still need an email code. If the page moves, change `GBACK`, the return address in the flow and the one in Google together.
- Who is asking is decided by the server from the pass. The app never sends a person ID. Which stretch tiles a person sees also comes from the server.
- This page shares its web address with pleko 360, so escape every value with `esc()` and never loosen the page's Content-Security-Policy.
- Never store or ask for the reason somebody hides an exercise (it could be health data).
- Usage (Settings, owner only) shows totals about friends. The server counts them and refuses everybody else; it never sends names, emails or IDs, so don't add per-person rows without Alex's OK and a line in the privacy note.
- Healthy weight range (age, height, weight, how much you train): four questions after the set-up and under Settings (`bodyIntro`, `bodyAsk`, `bodyResult`), wording approved by Alex 26 Dec 2026. The answers live in `fit2-body` on the phone, are wiped on sign-out and delete, and must never reach the server (not in the profile, a log or a report). No sex question (the range is the same), no range under 18 or without a height, no labels such as "overweight". Class names start with `w-`. The mock-up `/fit/lab/weight/` stays until Alex OKs removing it.
- Since v7: rest timer, "How did that feel?", Adapt today, and three set-up questions (goal, areas, machines or free weights).
  - A log is `[day, exercise, kg, sets, reps, entry, felt]`. Sending the same `entry` again replaces the row (table `felt`, Sheet columns "Felt" and "Entry"), so never reuse an entry for another exercise.
  - `aimOf()` has three step sizes (same, small, bigger). How it felt picks one, Adapt today moves it by one. `RANGE` holds the rep range per goal.
  - Adapt today (`AD`) lives on the phone for one session. Never send it, never ask why. "Quiet" uses the "Noisy" column in the Sheet and only shows where it would leave something out. Mark new loud exercises there and in `fit/all/exercises.js`.
  - `areasIn()` and `allAreas()` guess the body areas from the exercise's words. Check a new exercise in both.
  - Goal, areas and kind are checked against fixed lists in the n8n door too. A new option needs both.
- Since v10: Progress (`progress.js`, `window.PlekoProgress`), warm-up and cool-down, "Made by pleko · Free for friends forever".
  - Progress has three tabs: Muscles (last 7 days), Bests, Months. Everything is worked out on the phone from the logs; nothing new is sent. No streaks, no missed days, a lower month is only a number.
  - Muscles: sets per muscle, a helper muscle counts half, full colour needs at least 6 sets (`FULL`). `musclesOf()` reads the Sheet's "Muscle group" and "Feel it in" words: check a new exercise there. It shows the 3D body (`../muscle3d.js`), else the flat figure, else only the list. Man or Woman is the person's pick, kept in `fit2-look`, wiped on sign-out, never sent.
  - A best is more kilos, or more reps with the same kilos (`beats()`); the same rule counts "new best" when a session ends.
  - Warm-up (`WARM`, `warmMoves`, setting `fit2-warm`) and cool-down (`coolMoves`) are never logged or sent. Their two drawings are `EX.march` and `EX.arms` in `fit/fig.js`.
  - The "made by" line (`made()`) links to `https://pleko.es/v/en/fit/`. Slogan wording is Alex's: "free for friends forever".
- Since v11 (Alex, 26 Dec 2026): one figure per person. `figAsk()` ("Your figure": Man or Woman) comes at the end of the set-up, sits under Settings ("Figure"), and shows once before Progress for people who have no pick yet. The pick is `fit2-look` = `{ sex }`, on the phone only, never sent. `figBuild()` turns it into the body type (`'athletic'` or `'athleticw'`) for every `FIG.frame` and `FIG.front` call in `playFigure()` (exercises, warm-up, cool-down); without a pick the old figure is drawn. Progress has no switch: it shows the chosen one. The wording asks which figure to use, not the person's gender.
- `/fit/lab/progress/` is a mock-up of the Progress screen with made-up numbers, waiting for Alex's OK. Its sums are the ones to reuse on real entries.

## pleko Language coach (/coach/)

- `/coach/` is a separate little app (daily language drill, own Home Screen icon), not built from `/src`. Edit its files directly. On every change bump together: `BUILD` in `coach/coach.js`, `coach/version.json` and the two `?v=N` in `coach/index.html`.
- This repository is public, so no card, sentence or mistake ever goes in these files. Cards live in n8n data tables and arrive after sign-in through the n8n flow "pleko Language coach – the door" (`/webhook/coach`).
- It uses the pleko 360 sign-in (same `pleko-hq-session` in the phone's memory, checked by the same n8n sub-workflow). Signing out there signs out 360 on that device too.
- A card comes back after 1, 2, 4, 8, 16, 30 days when answered right (`GAP`), and tomorrow when wrong. The phone works out the next visit and sends it; unsaved sessions wait in `pleko-coach-queue`.
- No streaks, no guilt wording. Languages are told apart by colour: Spanish teal, English plum, Catalan honey (text in `#7A5A00`, honey is too faint for words).
- Since v2 (Catalan): a card with a `mistake` value is one of several questions about the same mistake. The door sends those as `items`; the app groups them into units (`shape()`), remembers progress per mistake and draws a different question each visit (`ask()`: the stored one, or Pick one, Is this right?, Fix it, made from a wrong and right pair). A list with `ord` is taught in that order.
- Later tier (`tier: later`): held back until 8 in 10 core mistakes of that language are settled (box 6), then at most two a session (`tier()`). "Advanced mistakes" on the start screen: Automatic, On now, Off (`pleko-coach-adv`, on the phone only).
- "Something wrong with this card?" sends only the card's id through the door's `word` action. The Catalan list has not been read by a native writer yet: do not show it to anyone but Alex before that.
- pleko 360 shows one small card on Me (`coachCard()` in `src/06-people.js`): counts only, from the door's `card` action.

## Feedback kit (/kit/feedback/)

- `/kit/feedback/` is a shared screen for ideas and problem reports (typed or a voice note of up to one minute), made to be reused by any pleko app. First used by `/fit/beta/` (since beta v4). How to add it to another app: `kit/feedback/README.md`.
- It is not built from `/src`: edit `feedback.js` and `feedback.css` directly, then bump their `?v=N` in every page that loads them (and that app's own version, so phones reload).
- The host app supplies the `send` function, so its own sign-in is used. The screen never sends a name or a person ID: the app's n8n door decides who is asking, then calls the shared n8n flow "pleko feedback – inbox (shared)".
- Keep it free of app-specific code. On-screen words live in `WORDS` and can be replaced per app.
- It must work under each host page's Content-Security-Policy without loosening it (no inline styles or scripts, playback through Web Audio).

### /_app/fit/ (pleko Fit as a real iPhone and Android app)

- A Capacitor shell (bundle ID `es.pleko.fit`) around the `/fit/beta/` files. The files are copied INTO the app, never loaded from the website (Apple rule 2.5.2 and 4.2), so a web change only reaches the app with a new app version.
- Never edit the copies. `make-web.mjs` makes them and applies the few differences; it stops if a line it relies on in `fit/beta/app.js` has changed. Then fix `make-web.mjs`. Run `npm run sync` in `_app/fit` (Node 24) after any change.
- Server calls go through Capacitor's own HTTP (`CapacitorHttp` in `capacitor.config.json`), so n8n's allowed address stays `https://360.pleko.es` only. Do not loosen it.
- The GitHub check "pleko Fit app check" opens the app in an iPhone simulator and builds an Android test file. No signing keys or passwords in the repository, ever.
- Workout reminders (`reminders.js`) are made by the phone itself, no server: the next four weeks are planned one by one, days with a logged workout are left out, and signing out clears them. They re-plan each time the app opens. No streaks, no guilt in the wording.
- Icons and opening screens are drawn by `node icons.cjs` from `fit/icon.svg`.

### /_app/360/ (pleko 360 on Alex's own iPhone)

- A thin Capacitor shell (`es.pleko.hq`) that opens the live https://360.pleko.es/ (`server.url`), so web changes show at once. Own phone only, never the App Store. Same rules as `/_app/fit`: Node 24, never commit the team ID or `CapApp-SPM/symlinks`. Notifications and widget only after Alex approves each one. Approved 26 Dec: a morning note (09:17) and an evening check-in note (20:30), made by the phone itself (`src/10b-app-notes.js`, only runs inside the app, plans 14 days on every load). Real server push waits for the paid Apple account.
- Native touches (26 Dec, Alex chose "add native touches"): haptics (`appBuzz`, only inside the app), pull to refresh (`PlekoBridgeViewController.swift`, added to the Xcode project by `add-native-touches.rb`), `.in-app` CSS. The page has its own dock, so a native tab bar was left out.

### fit/musclemap.js (the figure for the muscle map)

- A flat figure, front and back, where every muscle is its own shape. Look "C4", chosen by Alex on 26 Dec 2026: dark teal figure, worked muscles from honey `#F3DFAC` over `#F0A24A` to orange `#E0600A`, untouched `#2E9C97`, on a light mint card `#E9F7F1`. Don't change the colours without Alex.
- Three files: `musclemap-data.js` (the drawings, made by `_build/fit_musclemap.mjs`, never edited by hand), `musclemap.js` (code) and `musclemap.css`. The shapes come from the open-source `react-native-body-highlighter` (MIT): keep `fit/musclemap-LICENSE.txt` and the credit line in the data file.
- `PlekoMuscles.mount(el, { look: { sex, build }, load, label })` gives back `{ set, destroy }`, or `null` if the drawings did not load (show a list then). `load` has 14 keys, 0 to 1 each. Colour is set by code on the one drawing: never make a picture per muscle combination.
- `spin: true` (26 Dec 2026, try-out) shows one figure that turns slowly: the front and back drawings swap side-on, a finger stops and turns it, reduce-motion keeps it still. It gives back `spin(on)` and `face(back)` too. Side-on it is thin like a card: there is no side drawing.
- `fit/muscle3d.js` + `fit/muscle3d.bin` (26 Dec 2026; Alex: "stunning", wants two 3D figures, a man and a woman, medium build): a real 3D body that turns, same 14 keys and colours. `PlekoMuscles3D.mount(el, { src, load, label, onfail })` gives `{ set, spin, destroy }` or `null`. The `.bin` is made by `_build/fit_muscle3d.py` from open anatomy data (BodyParts3D and Z-Anatomy, CC BY-SA): never edit it by hand, keep `fit/muscle3d-LICENSE.txt` next to it, and the file stays under CC BY-SA. The page needs `connect-src 'self'` to fetch it. `fit/muscle3d-woman.bin` is the same body reshaped by the script (`woman` argument) with a bob: no complete open female muscle model exists, so never call it female anatomy.
- Eight figures: man or woman, each slim, medium, athletic or full. A build is only a row of widths in `BUILDS`, the drawing is stretched on the phone. No heights (Alex, 26 Dec 2026). Women wear a bob (`BOB`, Alex's pick).
- The look is chosen by the person from pictures, stays on the phone and is never sent or worked out from weight.
- Mock-up with made-up weeks: `/fit/lab/muscles/`.
- `/fit/lab/human/` (hidden mock-up, 26 Dec 2026): the same figure bent at shoulders, elbows, hips and knees to do an exercise (`human.js`), next to today's drawing. Front and back only: there is no side drawing. Waits for Alex's verdict; delete it if the answer is no.
- `fit/body3d.js` is the earlier 3D try that Alex rejected (not anatomical). Nothing loads it. A spinning 3D version of this look is a possible later round; ask Alex before deleting the file.
