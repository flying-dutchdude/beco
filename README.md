# Birdseye Companion · Manukai demo

Smartphone companion to Birdseye. When a security or operations manager is away from their Birdseye workstation, the companion alerts them, gives first information in about 30 seconds (what, where, how bad, what of mine is exposed, first steps) and then gets them back to the big screen.

Two demonstration scenarios, switchable at the top of the app: **Aviation** (Corvane Executive Aviation, a fictional business jet operator) and **Baltic Corridor** (critical infrastructure). All data is simulated.

On a phone: open in Safari, Share, Add to Home Screen. On a laptop the app shows inside a phone frame. Keys: `L` lock screen with a new alert, `N` new alert while in the app, `R` reset. `?lock` in the URL always starts on the lock screen.

Build: `python3 src/build.py` writes `index.html` from `src/` (app.html, data.js, app.js, embedded font, logos and country outlines). Country outlines: Natural Earth (public domain) in the same Web Mercator frame as Birdseye. Epilogue font: SIL Open Font License, see OFL-Epilogue.txt. Cable and rail routes on the locator maps are approximate.
