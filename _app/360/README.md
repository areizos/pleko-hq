# pleko 360 as an iPhone app (own phone only)

A **shell**: a tiny native iPhone app whose only job is to open https://360.pleko.es/ full screen.
Because it opens the live site, every 360 change shows up straight away. No new app version needed.

## How the pieces fit (lesson notes)
- **Capacitor** = the tool that wraps a website in a native app. `capacitor.config.json` says the name, the ID (`es.pleko.hq`) and the address to open (`server.url`).
- **Xcode** = Apple's app builder on the Mac. It turns `ios/App` into the app and signs it with Alex's free Personal Team.
- **www/** = only the "can't reach the site" page. Made by `node make-web.mjs`.
- **Free signing** = the app stops opening after 7 days. Plug in the iPhone and press Run again (or pay Apple $99/yr to lift that).
- Sign-in: the app has its own browser memory, so sign in to 360 once inside it.

## Build (on the Mac, Node 24)
`npm install && npm run sync`, then open `ios/App/App.xcodeproj` in Xcode, pick the iPhone 16e, Run.
Never commit the team ID Xcode writes into `project.pbxproj`. Never commit `ios/App/CapApp-SPM/symlinks`.

## Not wired yet (waiting for Alex's OK)
Notifications and the Home Screen widget. See the thread.
