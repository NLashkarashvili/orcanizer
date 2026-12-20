# Orcanizer

A planner for people who plan more than a day can hold. Orca 🐋, the assistant inside,
helps you plan days that actually fit you: it estimates how long things really take,
shows where your day realistically ends, and celebrates progress without guilt.

## Run it

```sh
npm install
npm run dev          # http://localhost:5173
```

Open `http://localhost:5173/?demo` to see a sample finished week (separate storage, your real data is untouched).

```sh
npm test             # unit + UI smoke tests (Vitest)
npm run typecheck
npm run build
```

## Structure

```
src/
  screens/     Today, YourWeek, Goals, Onboarding
  components/  TaskCard, AddBar, FocusOverlay, Sheets, WeekBits, TabBar
  insights/    the "intelligence": time prediction, day planning, weekly review
               engine.ts is the seam where a learned model can replace the rules
  store/       data types, saving/loading, actions, demo data
  copy/        every sentence the user reads, in one place
  lib/         small helpers (dates, formatting, confetti)
```

## Principles

- The plan adapts to the person, not the other way round.
- Never negative: no overdue lists, no streaks to lose, no "you failed".
- Talk about what the user gets, never about what the app observes.

## License

© 2026 Nineli Lashkarashvili.

Orcanizer is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License](LICENSE), version 3 or (at your option) any later version.
In short: you may use, study and change it. If you give copies to others, you must also give them
the source code (or a way to get it), under the same license. If you run a changed version that people use over a network,
you must offer those users its source code too. Running it just for yourself requires nothing.
