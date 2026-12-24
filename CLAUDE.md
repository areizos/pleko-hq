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
