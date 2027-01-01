# How Orcanizer counts time

The rules every screen follows. Tests check these; the reviewer agent reviews against them. If the app and this page disagree, one of them is a bug.

## 1. Every minute counts once

- Time comes from a timer, a typed time ("1h 5m"), or the answer to "how long did it take?". Skipping that question counts Orca's estimate.
- Each task remembers how many minutes it added to each day. **Undo** takes back exactly what finishing added, on those days. **Remove** on a logged task takes all of its time off the days it was counted on, not just the day it was finished.
- Saying a task **took less** than its timer counted takes the difference off the days the timer counted it on, latest first. Saying it took **more** adds the extra to the day it was done.
- Correcting a task's time only changes the minutes it counted itself, never minutes its block or another timer already counted.
- A **timer left running** for more than 4 hours asks before counting. A timer over midnight counts on the day it started.
- **Reset** starts from nothing, and also erases the demo week (it has your name in it); old-data repairs never run on new data. If the device won't let it erase everything, it says so.

## 2. Blocks (Work, Study)

- Tasks inside Work (a meeting, emails) are part of Work's time, not extra.
- If Work is ticked off while a task inside is still open, the task joins the list. The time it already had stays in Work.
- Ticking such a task off **the same day** adds nothing: Work's time already covers it, and it shows inside Work. Until then it takes no room in the tank either. Only a timer run on it after Work, or doing it another day, is time of its own.
- Undoing Work brings such a task back inside, if nothing happened to it since.
- Removing a ticked-off Work puts the tasks that were inside it back on the list as ordinary tasks. The time of those already ticked off then counts on its own.
- What's inside never adds up to more than Work itself: if it was said to take longer, each task shows its share of Work's time.
- A task that already has time on it can't be moved into a block.

## 3. Orca mode (two things at once)

- Time that several timers share counts once. Who counts it:
  1. An ordinary timer always counts its own time.
  2. An Orca-mode timer counts only the time when no ordinary timer, and no Orca-mode timer started before it, was running.
  So with an ordinary timer and two Orca-mode timers all running, the ordinary one counts the shared time; with only Orca-mode timers, the one started first does.
- On its own, an Orca-mode task counts like any task.
- A meeting inside Work isn't counted again on top of Work, and isn't counted against an Orca-mode timer either.
- Orca mode can't be switched on or off while its timer runs (pause first).
- The "other thing" (a podcast in the shower) shows under its own activity as "🐋 Alongside Shower", but the total counts the time once.

## 4. What fills a day

A day is about 16 awake hours. Orca sets aside, from **Your Days**:

| Set aside | How much |
|---|---|
| Work or study, and getting there | weekdays only, your hours |
| Regular things (gym, music…) | spread over the week, to the nearest 15 minutes |
| Meals & getting ready | 2h 30m, or your own time (30m to 5h) |
| Chores & errands | your choice: None (default), up to 2h |

What's left is your own time: part **for your plans**, part **for rest & fun** (the bar you drag, 40% rest by default; never less than an hour while there's room). Chores don't happen every day, so no time is kept for them unless you choose it: you add them when you have them, and they use the time for your plans like anything else. Time kept for chores comes out of your own time before it's split, like meals.

After a few tracked days, "for your plans" follows your real pace instead (weekdays and weekends separately). It can get smaller that way, but never bigger than **Your Days** leaves for plans: busy days never use up the rest you chose.

## 5. Time for plans (the tank, Your Day, Your Week)

One measure everywhere:

- **Room** = time for your plans + the chores allowance, if you keep one.
- **Used** = time on plans and chores, **plus** whatever a regular thing (shower, gym, work) took beyond its usual time. Only the extra: the usual time is set aside already. Only against a real usual time (a routine's, a guess), never Orca's default. For Work and Study that's at least the hours set in **Your Days**, even if the block was planned shorter.
- **Still to go** = open plans and chores. Regular things and Orca mode tasks don't count.
- "Time spent" in Your Day is everything you did; the line under it is only the time for plans.

## 6. What's a chore, a regular thing, or a plan

- **Regular things**: meals, shower, getting ready, and your routines by name. Their time is set aside.
- **Chores**: upkeep that has to happen (laundry, cleaning, groceries, everyday cooking, errands). They use the chores allowance first, if you keep one; otherwise they're planned like anything else.
- **Plans**: everything you chose to do (baking for fun, a gift to buy, a project).
- Moving a task to **Home** in "Where your time went" makes it a chore; moving it out makes it a plan. Your choice beats Orca's guess from the name.
