# Orcanizer 🐋

Orcanizer is a free, privacy-first app that takes care of your time. Add what you'd like to do and see what fits
in your day, time things with one tap, and see where your time went, day by day and week by week.

![Orcanizer: Today, Your Week, Logbook and Your Orca](docs/screens.png)

No account, no ads, no tracking. See the [privacy page](public/privacy.html).

## What's inside

<table>
<tr>
<td width="33%" valign="top"><img src="docs/snap-today.png" alt="Today: tasks with time estimates and play buttons"><br>
<b>Plan your day</b><br>Add what you'd like to do and see how long each thing usually takes you, and whether it all fits. Tap ▶ to time it.</td>
<td width="33%" valign="top"><img src="docs/snap-time.png" alt="Where your time went: a bar for each activity"><br>
<b>See where your time went</b><br>Every activity gets a bar, for any week, month or stretch of days, with Orca's take on it.</td>
<td width="33%" valign="top"><img src="docs/snap-tank.png" alt="Your Orca: a tank of water showing time left"><br>
<b>Time left for your plans</b><br>Orca's tank fills with the time you have left for your plans, today or this week.</td>
</tr>
</table>

Little extras: **Work** and **Study** keep meetings and emails together in one place, and **Orca mode 🐋** is for doing two things at once,
like a podcast in the shower.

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
