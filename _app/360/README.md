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

## Widget (Home Screen and Lock Screen: the one next step)
- `ios/App/PlekoWidget/` (SwiftUI). The widget asks the n8n flow "pleko 360 – 11 widget next step" (`/webhook/widget-next`) by itself, with a key in the header `X-Widget-Key`. Wrong key = 401. It reads only the title of the next open step and how many more are open. No shared box with the app: a free Apple account cannot have an App Group.
- The key lives in `PlekoWidget/Secrets.swift` (git-ignored, only on Alex's Mac). Copy `Secrets.example.swift`, fill in the key. Never commit it.
- One time only: `ruby add-widget.rb` adds the widget target to the Xcode project (needs the `xcodeproj` gem). Build with the team ID on the command line (never in a file).

## Notifications
Done in the web page (`src/10b-app-notes.js`): 09:17 and 20:30, planned by the phone. Plugin: `@capacitor/local-notifications`.

## iPad and Mac
- iPad: the same app (`TARGETED_DEVICE_FAMILY = "1,2"`). Install it on an iPad the same way as on the iPhone.
- Mac (Apple chip): runs the iPad app as "Designed for iPad" (free, no extra code). In Xcode pick the destination "My Mac (Designed for iPad)". A truly native Mac build (Mac Catalyst) can come later if wanted.

## Native touches (26 Dec 2026)
- Haptics: a light tap on buttons and tab links, a success tap when something is celebrated (`appBuzz` in `src/10b-app-notes.js`, plugin `@capacitor/haptics`).
- Pull down to refresh: `ios/App/App/PlekoBridgeViewController.swift`. One time: `ruby add-native-touches.rb` adds that file to the Xcode project, then `npm run sync`.
- No "web page" feel inside the app (`.in-app` rules at the end of `hq.css`): no long-press callouts, no text selection on buttons, no grey tap flash.
- Not done yet: native bottom tab bar (the page has its own dock), status bar check.
