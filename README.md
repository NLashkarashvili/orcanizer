# Orcanizer 🐋

**Orca takes care of your time, so you don't have to.**

Orcanizer is a calm, free app for your days. Add what you'd like to do, and Orca shows what fits today,
how long things really take for you, and where your time went, a bit like a banking app, but for time.
No overdue lists, no streaks to lose, no guilt.

Everything stays on your phone: no account, no server, no tracking. See the [privacy page](public/privacy.html).

## What's inside

- **Today**: your list, with a line where the day realistically ends. Press ▶ to time something, or say how long it
  took when you tick it off. **Work** and **Study** hold the smaller things that happen inside them (a meeting, emails),
  counted once. **Orca mode 🐋** is for things you do alongside something else, like a podcast in the shower.
- **Your Week**: Monday to Sunday at a glance: where your time went, day by day, and how the week felt.
- **Logbook**: any month or stretch of days, by activity, with Orca's thoughts on it ("Orca Thinks…").
- **Your Orca**: how much time is left for your plans (the tank), the shape of your days, your name, backups,
  and notes to Orca.

## Install it

Open Orcanizer's link in your phone's browser, then choose **Add to Home screen** (Android) or
**Share → Add to Home Screen** (iPhone). It opens like an app and works offline after the first visit.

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

## Principles

- Orca takes care of you, not the other way round.
- The plan adapts to the person, not the other way round.
- Never negative: no overdue lists, no streaks to lose, no "you failed".
- Talk about what people get, never about what the app observes.
- Private by default: nothing leaves the device unless you choose to share it.

## License

© 2026 Nineli Lashkarashvili.

Orcanizer is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License](LICENSE), version 3 or (at your option) any later version.
In short: you may use, study and change it. If you give copies to others, you must also give them
the source code (or a way to get it), under the same license. If you run a changed version that people use over a network,
you must offer those users its source code too. Running it just for yourself requires nothing.
