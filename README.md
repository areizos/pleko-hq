# pleko HQ

Alex's private browser home page at https://360.pleko.es.

**This repository holds no personal data.** The page is only a shell: after an
email-code sign-in, everything (plan steps, links, habits, dates) is loaded from
n8n, which reads the Notion database "pleko HQ".

## How it works

| Piece | Where |
|---|---|
| Page (this repo) | GitHub Pages, custom domain `360.pleko.es` |
| Sign-in step 1, email a code | n8n workflow "pleko HQ – 1 request code" (`/webhook/hq-auth-request`) |
| Sign-in step 2, check the code | n8n workflow "pleko HQ – 2 verify code" (`/webhook/hq-auth-verify`) |
| Load the board | n8n workflow "pleko HQ – 3 data" (`/webhook/hq-data`) |
| Tick a step, gym dots, sign out | n8n workflow "pleko HQ – 4 update" (`/webhook/hq-update`) |
| Session check | n8n sub-workflow "pleko HQ – check session" |
| Steps, links, habits, dates | Notion database "pleko HQ" (under pleko.es) |
| Code hashes, session hashes, habit counts | n8n data tables `hq_otp`, `hq_sessions`, `hq_habit_week` |

Safety in short: only one email address may sign in (set inside n8n, not here);
codes and session tokens are random and only their SHA-256 hashes are stored;
3 codes per 5 minutes and 10 per day; 5 tries per code; sessions last 30 days;
every n8n webhook accepts calls from `https://360.pleko.es` only and checks the
session before it reads or writes anything; n8n keeps no execution data for
these flows. Sign out everywhere: empty the `hq_sessions` table in n8n.

## Change what HQ shows

Edit the Notion database "pleko HQ": add a row, pick Lane and Kind, tick Show.
Kinds: Step (tick box), Link (button to a page), Habit (weekly dots, set
"Target per week"), Date (chip with countdown), Parked idea (counted in the
footer). No code change needed.

## Change the page

Plain HTML, CSS and JS. The script is written as 11 parts in `/src` (core,
sign-in, Spanish, data, plan, people, money, chat, day cards, today, search)
and joined into `hq.js`, the one file the page loads:

    python3 _build/build.py          # write hq.js from the parts
    python3 _build/build.py --check  # confirm hq.js matches the parts

Edit the parts, never `hq.js` itself. After a change, bump `BUILD` in
`src/01-core.js`, `version.json` and `?v=N` on `hq.css` and `hq.js` in
`index.html` together (GitHub Pages caches for about 10 minutes).
