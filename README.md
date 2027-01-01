# Orcanizer 🐋

Orcanizer is a free, privacy-first app that takes care of your time.
Plan your day, time what you do, and see where your time went.

No account, no ads, no tracking. See the [privacy page](public/privacy.html).

## What's inside

<img src="docs/whats-inside.png" alt="Plan your day: see what fits today, tap play to time it. Where your time went: each activity as a bar, with Orca's insights. Time for your plans: Orca's tank shows the time you have left.">

**Little extras**

- **Work and Study**: keep meetings, emails and the rest of your workday together in one place.
- **Orca mode 🐋**: for doing two things at once, like listening to a podcast while cooking.

## Ideas for later

Not built yet, and the list may change:

- Bring in your calendar from a file (.ics)
- Smarter time estimates, still worked out on your device
- New icons
- Optional encrypted sync between your devices, with no account

## Install it

No app store needed: Orcanizer installs straight from **[orcanizer.orcanizer-app.workers.dev](https://orcanizer.orcanizer-app.workers.dev)**.

- **Android:** open the link in Chrome, tap **⋮**, then **Install app** (or **Add to Home screen**).
- **iPhone:** open the link in Safari, tap **Share**, then **Add to Home Screen**.

It opens like any other app, works offline after the first visit, and updates by itself.

**Installed it from orcanizer.pages.dev?** That address is retired: the app there still opens, but no longer updates.
To move your plans, open it and go to **Your Orca → Your Data → Save a Copy**, install from the link above,
then use **Bring Back a Copy** there. (Each address keeps its own data, so they don't move by themselves.)

## Run it yourself

```sh
npm install
npm run dev          # http://localhost:5173
```

Open `http://localhost:5173/?demo` for a sample week (separate storage; your own data is untouched).

```sh
npm test             # unit and UI tests (Vitest)
npm run typecheck
npm run lint         # oxlint
npm run build        # the app, plus its offline service worker
```

## How it's built

Vite, React and TypeScript, with no backend: the app is static files, and your data lives in the browser's storage.

```
src/
  screens/     Today, Your Week, Logbook (YourYear), Your Orca (You), Onboarding;
               Goals is resting for now (open with ?goals)
  components/  task cards, the add bar, sheets, the tank, icons, and Orca (drawn in 2D; 3D in orca3d/)
  insights/    time estimates, what fits today, activities, where your time went, Orca's findings;
               engine.ts is where a trained model can later replace the rules
  store/       the data, saving on the device, and every action (timers, finish, undo, reset)
  copy/        every sentence people read, in one place
  lib/         small helpers (dates, formatting, confetti)
vite.config.ts       also writes the offline service worker (sw.js)
docs/time-rules.md   how time is counted; the tests check these rules
```

## The Orca way 🐋

- **Orca looks after you.** Nothing to feed, collect or keep up with.
- **Your plan bends with your day.** Long meeting, slow morning? Orca works with what's left.
- **Tomorrow is fine too.** What doesn't fit today is kept safe for later.
- **Your days are yours.** They stay on your device unless you choose to share them.

## License

© 2026 Nineli Lashkarashvili.

Orcanizer is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License](LICENSE), version 3 or (at your option) any later version.
In short: you may use, study and change it. If you give copies to others, you must also give them
the source code (or a way to get it), under the same license. If you run a changed version that people use over a network,
you must offer those users its source code too. Running it just for yourself requires nothing.
