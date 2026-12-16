# How Orcanizer counts time

The rules every screen follows. Tests check these; the reviewer agent reviews against them. If the app and this page disagree, one of them is a bug.

## 1. Every minute counts once

- Time comes from a timer, a typed time ("1h 5m"), or the answer to "how long did it take?". Skipping that question counts Orca's estimate.
- **Undo** takes back everything finishing added. **Remove** on a logged task takes its time off the day too.
- A **timer left running** for more than 4 hours asks before counting. A timer over midnight counts on the day it started.
- **Reset** starts from nothing; old-data repairs never run on new data.

## 2. Blocks (Work, Study)

- Tasks inside Work (a meeting, emails) are part of Work's time, not extra.
- If Work is ticked off while a task inside is still open, the task joins the list. The time it already had stays in Work. Only time after that is its own.
- Undoing Work brings such a task back inside, if nothing happened to it since.
- A task that already has time on it can't be moved into a block.

## 3. Orca mode (two things at once)

- A task in Orca mode that runs alongside another timer takes no time of its own: the other timer counts it.
- On its own, it counts like any task.
- The "other thing" (a podcast in the shower) shows under its own activity as "🐋 Alongside Shower", but the total counts the time once.

## 4. What fills a day

A day is about 16 awake hours. Orca sets aside, from **Your Days**:

| Set aside | How much |
|---|---|
| Work or study, and getting there | weekdays only, your hours |
| Regular things (gym, music…) | spread over the week |
| Meals & getting ready | 2h 30m |
| Chores & errands | your choice: None, 30m, 1h, 1h 30m (default), 2h |

What's left is your own time: part **for your plans**, part **for rest & fun** (the slider, 40% rest by default). With chores set to None, the chores time goes to your plans, and chores are planned like anything else.

After a few tracked days, "for your plans" follows your real pace instead (weekdays and weekends separately).

## 5. Time for plans (the tank, Your Day, Your Week)

One measure everywhere:

- **Room** = time for your plans + the chores allowance.
- **Used** = time on plans and chores, **plus** whatever a regular thing (shower, gym, work) took beyond its usual time. Only the extra: the usual time is set aside already. Only against a real usual time (a routine's, a guess), never Orca's default.
- **Still to go** = open plans and chores. Regular things and Orca mode tasks don't count.
- "Time spent" in Your Day is everything you did; the line under it is only the time for plans.

## 6. What's a chore, a regular thing, or a plan

- **Regular things**: meals, shower, getting ready, and your routines by name. Their time is set aside.
- **Chores**: upkeep that has to happen (laundry, cleaning, groceries, everyday cooking, errands). They use the chores allowance first.
- **Plans**: everything you chose to do (baking for fun, a gift to buy, a project).
- Moving a task to **Home** in "Where your time went" makes it a chore; moving it out makes it a plan. Your choice beats Orca's guess from the name.
