import { CatIcon } from '../components/CatIcon';
import type { Finding } from '../insights/analyst';
import type { Life } from '../insights/life';
/**
 * Every sentence the user reads, in one place.
 * Tone: warm, inviting, never negative. Talk about what the user gets,
 * never about what the app observes.
 */
import type { ReactNode } from 'react';
import { OrcaFace } from '../components/OrcaFace';
import { dayName, dayShort } from '../lib/dates';
import { fmt, fmtHours } from '../lib/format';
import type { Why } from '../insights/predict';
import type { PartOfDay, Tip } from '../insights/week';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const list = (items: string[]) => new Intl.ListFormat('en', { type: 'conjunction' }).format(items);

export const MOODS = [['😣', 'rough'], ['😕', 'meh'], ['😐', 'okay'], ['🙂', 'good'], ['😄', 'great']] as const;
export const PEAK_EMOJI: Record<PartOfDay, string> = { morning: '🌅', afternoon: '☀️', evening: '🌆', night: '🌙' };

export const copy = {
  orcanizing: {
    thinking: 'Thinking…',
    counting: 'Counting your splashes…',
    final: (what: 'week' | 'month') => `Orcanizing your ${what}…`,
  },

  orcaSheet: {
    open: 'Talk to Orca',
    visit: 'Visit Your Orca',
    title: 'Hi! Anything on your mind?',
    body: 'Tell me how Orcanizer feels.',
    reactions: [['love', 5, 'Loving It'], ['ok', 3, "It's Okay"], ['off', 2, "Something's Off"]] as const,
    placeholder: 'Anything else? (optional)',
    save: 'Save',
    thanks: 'Thank you! Orca saved your note 💛',
    notes: (n: number) => `Your Notes (${n})`,
    copyAll: 'Copy All',
    copied: 'Copied ✓',
    demo: '🎬 Peek at a demo week',
    close: 'Close',
  },

  greet: (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'),
  tabs: { today: 'Today', week: 'Your Week', logbook: 'Logbook', goals: 'Goals', you: 'Your Orca' },

  you: {
    title: 'Your Orca',
    tellOrca: 'Tell Orca What You Think',
    doing: "How's your Orca doing?",
    spans: { day: 'Today', week: 'This Week' },
    tankFree: (t: string, span: 'day' | 'week') => `~${t} left for your plans ${span === 'day' ? 'today' : 'this week'}`,
    tankOver: 'More planned than fits. Orca is splashing in a puddle!',
    lead: (name: string) => `Make Orcanizer yours${name ? `, ${name}` : ''}`,
    nameLabel: 'Your Name',
    done: 'Done',
    daysTitle: 'Your Days',
    daysBody: 'What fills your weekdays',
    dataTitle: 'Your Data',
    saveCopy: 'Save a Copy',
    saveCopySub: 'Downloads a backup file',
    bringBack: 'Bring Back a Copy',
    bringBackSub: 'Open a backup file',
    savedCopy: 'Saved to your Downloads ✓',
    restoreAsk: 'Bring back this copy? It replaces what you have now.',
    restored: 'Welcome back! Your copy is in place 🌊',
    notACopy: "That file isn't an Orcanizer backup.",
    demo: 'Try the demo week',
    demoSub: 'A sample week. Your data stays untouched',
    inDemo: "You're in the demo. Your own data is untouched",
    leaveDemo: 'Back to your own Orcanizer',
    reset: 'Reset Orcanizer',
    resetAsk: 'Reset everything?',
    resetBody: 'Your tasks, weeks and goals will be cleared. Save a copy first if you might want them back.',
    cancel: 'Cancel',
    resetYes: 'Reset',
    resetIncomplete: "This device wouldn't let Orcanizer erase everything it saved. To be sure, clear this site's data in your browser's settings.",
  },

  life: {
    title: 'What fills your weekdays?',
    body: "Tap what fits and I'll sketch out your day. You can change it any time.",
    options: { fulltime: ['💼', 'Full-time job'], parttime: ['⏰', 'Part-time job'], school: ['🏫', 'School'], uni: ['🎓', 'Uni or college'] } as Record<Life, readonly [string, string]>,
    none: 'None of these',
    kinds: { work: 'Work', study: 'Study' },
    hours: 'Hours a day', commute: 'Commute', fromHome: '0m', classes: 'Classes a day', travel: 'Commute', typeIt: 'Tap to type an exact time',
    routinesTitle: 'Anything you do regularly?',
    routinesBody: "Tap any you do. I'll keep time for them.",
    aWeekday: 'on a weekday', aWeekend: 'on a weekend day',
    somethingElse: '+ Something else',
    howLong: 'How long', howOften: 'How often', perWeek: (n: number) => `${n}× a week`,
    guessTitle: "Orca's Estimate: Time for Your Plans",
    guessHelp: "How much of an ordinary day is left for the things you plan in Orcanizer, after work, meals and chores. Slide for more rest if you like.",
    guessWeekday: (work: boolean) => (work ? 'a weekday, work included' : 'a weekday'),
    guessWeekend: 'a weekend day',
    shareTitle: 'More time for plans, or for rest & fun?',
    shareValue: (pct: number) => `${pct}% of your own time for rest & fun`,
    moreList: 'More plans', moreRest: 'More rest & fun',
    parts: { work: 'Work', worklist: 'Work (planned here)', study: 'Study', travel: 'Getting there & back', routines: 'Regular things',
      everyday: 'Meals & getting ready', chores: 'Chores & errands', list: 'For your plans', rest: 'For rest & fun' },
    takenLabel: 'Set aside',
    /** How much time a day keeps for chores & errands; None = you plan them like anything else. */
    choresTitle: 'Time for chores & errands',
    choresNone: 'None',
    choresNoneHelp: "You'll plan chores yourself, like everything else.",
    short: { work: 'work', study: 'study', travel: 'commute', routines: 'regular things', everyday: 'meals', chores: 'chores' } as Record<string, string>,
    list_: (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? ''),
    setupBanner: <>🐋 <b>Tell me about your weekdays</b> so I can size your days better.</>,
    sheetTitle: 'Your days',
    close: 'Close without saving',
    done: 'Done',
  },

  onboarding: {
    hiTitle: "Hi, I'm Orca.",
    hiBody: <>I'll help you plan days that fit <i>you</i>, and I get better at it every day.</>,
    begin: "Let's Get You Orcanized",
    nameTitle: "What's your orca name? 🐋",
    namePlaceholder: 'Your name',
    next: 'Continue',
    back: 'Back',
    discoveryTitle: 'Your first week is a discovery week',
    discoveryPoints: [
      ['add', 'The world is your oyster: add whatever you like.'],
      ['play', "Press play when you start, or tell me the time when you're done."],
      ['chart', 'Watch your week fill in day by day. On day 8, I show you what I learned.'],
    ] as const,
    start: 'Start Orcanizing',
  },

  today: {
    demo: <>🎬 <b>Demo week.</b> Your real data is untouched. Tap here to leave the demo.</>,
    discoveryTitle: 'Discovery Week',
    discoveryDay: (n: number) => `Day ${n} of 7`,
    discoveryLabel: (n: number) => `Discovery week, day ${n} of 7`,
    freshTitle: 'A fresh page',
    fresh: (b: number, learned: boolean) => `Your day fits about ~${fmt(b)} of real work${learned ? '' : ' (my first guess)'}.`,
    progress: (done: number, toGo: number) => done < 1 ? `~${fmt(toGo)} to go` : toGo < 1 ? `${fmt(done)} done today` : `${fmt(done)} done · ~${fmt(toGo)} to go`,
    fits: 'Looks doable 👌',
    overDiscovery: (n: number) => `${plural(n, 'thing')} may not fit today, and that's fine this week. I'm still learning your days.`,
    over: (n: number) => `${plural(n, 'thing')} may not fit today. ${n === 1 ? "It's" : "They're"} safe below the line.`,
    endline: '🌙 your day realistically ends here',
    allClear: 'All orcanized! Enjoy the rest of your day.',
    emptyHint: <>Nothing to orcanize yet. What's on your mind?</>,
    doneHead: (n: number) => `✓ Done today · ${n}`,
    undoTitle: 'Tap, then Undo, to put it back on your list',
    undoBtn: 'Undo',
    allDone: 'Your list is done 🎉',
    stillRunning: (title: string, t: string, sinceBefore: boolean) => <>⏱ <b>{title}</b>'s timer is still on{sinceBefore ? ' from yesterday' : ''} ({t}).</>,
    stopIt: 'Stop it',
    itsDone: "It's done",
    start: 'Start',
    intoBlock: (b: string) => `Into ${b}`,
    outOfBlock: (b: string) => `Out of ${b}`,
    blockEmpty: 'Meetings, emails and other work you add go in here',
    stop: 'Stop',
    resume: 'Carry on',
    fixTime: 'Tap to change the time',
    timeSpent: 'Time spent',
    addPlaceholder: "What's on your mind?",
    guessPlaceholder: 'time?',
    guessTitle: 'Your guess, like 45 or 1h 5m (optional)',
    doneToggle: 'Already done? Log it with the time it took',
    tookPlaceholder: 'took?',
    tookTitle: 'How long it took, like 45m or 1h 30m',
    logIt: 'Log as done',
    orcaLabel: 'Orca mode',
    orcaTip: 'Orca mode: two things at once 🐋',
    orcaOn: 'Orca mode on · tap to turn off',
    alsoAsk: 'The other thing is…',
    alsoAdd: '+ what else?',
    alsoNone: 'Nothing to log',
    alsoChange: 'Change the other thing',
    orcaIntro: <><b>🐋 Orca mode:</b> two things at once. Tap the little orca on a task.</>,
    orcaIntroOk: 'Got it',
    preview: (min: number, why: string) => <>I think <b>~{fmt(min)}</b> · {why}</>,
    remove: 'Remove',
    removeSure: 'Remove?',
    repeat: (r: string | null | undefined) => (r ? `↻ ${({ daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' } as Record<string, string>)[r]}` : '↻ Repeat'),
    repeatChip: (r: string) => `↻ ${({ daily: 'daily', weekdays: 'weekdays', weekly: 'weekly' } as Record<string, string>)[r]}`,
  },

  why(w: Why): string {
    switch (w.kind) {
      case 'similar': return w.withGuess ? `your guess + ${plural(w.n, 'similar task')}` : `based on ${plural(w.n, 'similar task')}`;
      case 'guess': return w.mult ? `your guess × ${w.mult.toFixed(1)}, how long things usually take you` : 'your guess + a little buffer';
      case 'typical': return 'your typical task';
      case 'first': return 'a first estimate';
    }
  },

  focus: {
    label: 'In the zone',
    of: (p: number) => `of ~${fmt(p)}`,
    guessWas: (p: number) => `my guess was ~${fmt(p)}`,
    pause: 'Stop',
    done: 'Done ✓',
  },

  suggest: {
    title: 'Suggested',
    workTitle: 'Work',
    choreIdeas: [['🧺', 'Laundry', 30], ['🛒', 'Groceries', 45], ['🧽', 'Cleaning', 30], ['🍳', 'Cooking', 45]] as [string, string, number][],
    everydayIdeas: [['🚿', 'Shower', 20], ['🛁', 'Bath', 40], ['🪞', 'Getting ready', 30], ['🍽️', 'Lunch', 45]] as [string, string, number][],
    workIdeas: [['📧', 'Emails', 30], ['🧠', 'Deep work', 120], ['👥', 'Meeting', 60]] as [string, string, number][],
    hobbyIdeas: [['📖', 'Reading', 30], ['🚶', 'A walk', 30], ['🎨', 'Drawing', 45], ['🎸', 'Music practice', 30]] as [string, string, number][],
    groups: { work: ['💼', 'Work'], regular: ['📌', 'Regular things'], everyday: ['🧘', 'Self-care'], chores: ['🧺', 'Chores'], hobbies: ['🎨', 'Hobbies'], again: ['🕘', 'Done before'] } as Record<string, [string, string]>,
    back: 'All',
    bring: (t: string, m: string) => `Add ${t}, ${m}, to today`,
  },

  longRun: {
    title: (t: string) => `The timer ran ${t}`,
    all: (t: string) => `Yes, count all ${t}`,
    or: 'or, if you stopped earlier, type how long you worked',
    placeholder: 'e.g. 5h 30m',
    save: (t: string) => `Count ${t}`,
    saveEmpty: 'Count this',
    cancel: 'Keep the timer running',
  },

  timeCheck: {
    title: 'Nice! How long did it take?',
    when: 'When? (optional)',
    hint: 'Filled in with what we planned. Tap to type, like 1h 5m, or slide',
    hintTimed: 'Filled in from your timer. Tap to type, like 1h 5m, or slide',
    typeIt: 'How long it took, like 1h 5m',
    sliderLabel: 'How long it took',
    save: (t: string) => `It took ${t}`,
    skip: 'Skip',
  },

  popup: {
    title: (name: string, first: boolean) => (first ? `Your first week done, ${name}!` : `Another week done, ${name}!`),
    body: 'Take a look at how it went 🎉',
    cta: 'See your week',
  },

  week: {
    title: 'Your Week',
    discoveryLead: 'Your week so far. Your first insights arrive on day 8.',
    timerTip: 'Tip: tap ▶ when you start something, and your time estimates will fit you better and better.',
    reviewLead: "Here's your week, orcanized.",
    soFarLead: 'Your week so far, Monday to today.',
    thisWeek: 'This week',
    lastWeek: 'Last week',
    prevWeek: 'Week before',
    nextWeek: 'Week after',
    goalsOpen: <>🎯 <b>Goals are open now.</b> Every adventure starts with one small step →</>,
    chartCaption: 'What you finished, day by day. Tap a day to add how it felt.',
    chartEmpty: 'Your days will fill in here',
    dayFeel: (key: string) => `How did ${dayName(key)} feel?`,
    weekFeelAsk: 'How did your week feel?',
    inShort: 'Your week in short',
    thinksPeak: (p: PartOfDay) => <>Your <b>{p}s</b> are when you get the most done {PEAK_EMOJI[p]}</>,
    thinksPace: (n: number) => <>About <b>{n} things a day</b> is your natural pace.</>,
    thinks: {
      found: 'Orca Found…',
      soon: 'More insights coming soon. Orca is pondering…',
      open: (n: number) => `Orca Thinks… (${n})`,
      title: 'Orca Thinks…',
    },
    weekFelt: (mood: number) => <>Your week felt {MOODS[mood - 1][1]} <OrcaFace mood={mood} size={28} /></>,
    /** Small number tiles: [value, label]. */
    tiles: {
      finished: 'things finished',
      goalSteps: 'goal steps',
      pace: (n: number) => `~${n} a day`,
      paceSoon: 'soon 🌱',
      paceLabel: 'natural pace',
      mult: (m: number) => `${m.toFixed(1)}×`,
      multLabel: 'vs. your guess',
      peak: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' } as Record<PartOfDay, string>,
      peakLabel: 'your best time',
      goalsLabel: 'goal steps',
    },
    feltBest: (keys: string[], mood: number) => {
      const label = MOODS[mood - 1][1], face = <OrcaFace mood={mood} size={26} />;
      if (keys.length > 3) return <>{plural(keys.length, 'day')} felt {label} {face}</>;
      return <>Felt best on <b>{list(keys.map(keys.length > 2 ? dayShort : dayName))}</b> {face}</>;
    },
    activity: {
      title: 'Where your week went',
      pick: 'Show everything or one activity',
      all: 'Everything',
      dayTip: (day: string, t: string) => `${day} · ${t}`,
    },
    views: { day: 'Day', week: 'Week' },
    day: {
      title: 'Your Day',
      spent: 'time spent',
      feel: 'How does today feel?',
      label: (key: string, isToday: boolean) => (isToday ? 'Today' : new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })),
      prev: 'Day before',
      next: 'Day after',
      see: 'See this day ›',
      emptyPast: 'Nothing was ticked off on this day.',
      list: 'Finished',
      today: 'today',
      on: (key: string) => `on ${new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}`,
      remove: 'Remove',
      empty: 'Nothing finished yet today. It fills in as you tick things off or log them.',
    },
    backfill: {
      title: (day: string) => `Nothing here yet. What did you do ${day}?`,
      what: 'What did you do?',
      more: 'Add something else you did…',
      when: 'When?',
      tooLong: 'This was over two weeks ago, so it stays as it was.',
      took: 'took?',
      tookLabel: 'How long it took, like 45 or 1h 5m',
      add: 'Add something you did',
      close: 'Close',
    },
    year: {
      title: 'Logbook',
      frame: 'Time frame',
      thisMonth: 'This month',
      lastMonth: 'Last month',
      custom: 'Pick dates',
      months: 'Months',
      weekLetters: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
      pickFirst: 'Type the dates, or tap a day to start from',
      pickLast: 'Now tap the last day',
      showDays: (r: string) => `Show ${r}`,
      dates: 'Dates',
      quick: { days30: 'Last 30 days', months3: 'Last 3 months', thisYear: 'This year', lastYear: 'Last year' },
      backToMonths: 'Back to months',
      prevMonth: 'Earlier month', nextMonth: 'Later month',
      from: 'From', to: 'To',
      activity: 'Which activity',
      finishedList: 'Finished',
      find: (f: Finding): ReactNode => {
        switch (f.kind) {
          case 'top': return <>Most of your time went to <CatIcon id={f.id} size={15} /> <b>{f.name}</b> ({fmt(f.minutes)}).</>;
          case 'over': return <><CatIcon id={f.id} size={15} /> <b>{f.name}</b> ran {fmt(f.minutes)} over plan. Orca will adjust its times.</>;
          case 'mult': return <>Tasks took about <b>{f.mult.toFixed(1)}×</b> your first guess.</>;
          case 'avg': return <>One usually takes about <b>{fmt(f.minutes)}</b>.</>;
          case 'peak': return <><b>{f.peak[0].toUpperCase() + f.peak.slice(1)}s</b> are when you get the most done {PEAK_EMOJI[f.peak]}</>;
          case 'weekday': return <><b>{f.day}s</b> get the most time.</>;
        }
      },
      empty: 'Nothing finished in this time frame yet.',
    },
    parts: {
      title: 'When things got done',
      sub: 'How many things you worked on in each part of the day',
      names: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' } as Record<PartOfDay, string>,
      hours: { morning: '5am–noon', afternoon: 'noon–5pm', evening: '5–10pm', night: '10pm–5am' } as Record<PartOfDay, string>,
      peak: (p: PartOfDay) => `Your ${p}s shine ${PEAK_EMOJI[p]}`,
      empty: 'Fills in when you use the ▶ timer, or say when as you tick things off'
    },
    monthDots: { title: 'Your month at a glance' },
    breakdown: {
      everything: 'Everything',
      more: (n: number) => `＋${n} more`,
      title: 'Where your time went',
      onTime: 'on time',
      hint: 'Tap a task to move it to another category',
      /** Orca mode: what you did alongside a task (a podcast in the shower), filed under its own activity. */
      during: (title: string) => `Alongside ${title}`,
      moveTo: 'Move to',
      newGroup: 'Your own…',
      add: 'Add',
      /** The summary blocks. Time is like money with a fixed income: it can't go into overdraft. */
      usedLabel: 'Time spent',
      /** Of all the time spent, how much went on plans and chores. */
      ofFree: (used: number, room: number) => `${fmt(used)} of ${fmt(room)} for your plans`,
      moreFree: (used: number, room: number) => `${fmt(used)} on plans, more than the ${fmt(room)} there was 🌊`,
      estLabel: 'Estimated',
      vsEstimate: (m: number) => Math.abs(m) <= 5 ? 'right on it 🎯' : m > 0 ? `took ${fmt(m)} more` : `${fmt(-m)} less 🎉`,
    },
    month: {
      title: (label: string) => `Your ${label}`,
      lead: 'Where your time went, and how much is still yours.',
      notes: {
        sleepy: 'So much free time, Orca dozed off 💤 Plenty of room for something you love.',
        happy: 'Your plans fit, with room to spare. Orca is happy 🐋',
        tired: 'The water is getting low this month. Maybe let one thing wait? 💧',
        puddle: "A little more is planned than the month holds. No stress: whatever doesn't fit simply waits for later.",
      },
      budgetTitle: 'Time for your list',
      room: (weekday: number, weekend: number, learned: boolean, fixed: boolean) =>
        `For your list: about ${fmt(weekday)} on weekdays, ${fmt(weekend)} at weekends, `
        + (learned ? 'learned from your real days.' : `after ${fixed ? 'work or classes, ' : ''}everyday life and chores.`),
      change: 'Change',
      left: (m: number) => `~${fmtHours(m)} left`,
      over: (m: number) => `~${fmtHours(m)} more is planned than fits`,
      used: 'Used', planned: 'Planned', free: 'Free',
      daysLeft: (n: number, label: string) => `${plural(n, 'day')} left in ${label}`,
      hours: (m: number) => fmtHours(m),
    },
    tip(t: Tip): ReactNode {
      switch (t.kind) {
        case 'happyAmount': return <>Your happiest days had about <b>{plural(t.n, 'thing')}</b> ✨</>;
        case 'longList': return <><b>{t.done}</b> of <b>{t.added}</b> done. About <b>{t.sweet}</b> a day suits you 🌊</>;
        case 'multiplier': return <>Tasks take about <b>{t.mult.toFixed(1)}×</b> your first guess. Orca will adjust suggested task times.</>;
        case 'peak': return <><b>{t.peak[0].toUpperCase() + t.peak.slice(1)}s</b> are when you get the most done {PEAK_EMOJI[t.peak]}</>;
        case 'balanced': return <>A balanced week. Nice rhythm 💙</>;
      }
    },
  },

  goals: {
    title: 'Goals',
    lead: <>Even the <em>smallest step</em> can change the course of the future.</>,
    season: (label: string) => `This season · ${label}`,
    stepsTaken: (n: number) => (n ? <>{plural(n, 'small step')} toward your stars <span aria-hidden="true">✧</span></> : <>Your first step toward a star starts here <span aria-hidden="true">✧</span></>),
    weeksToGo: (n: number) => `${plural(n, 'week')} to go`,
    complete: 'Done ✨',
    steps: (done: number, total: number) => `${done} of ${plural(total, 'step')}`,
    firstStep: 'Add the first small step',
    onToday: 'on Today ☀️',
    toToday: '+ Today',
    addStep: 'Add a step',
    ideas: 'Ideas for a next step',
    ideasOpen: '💡 Ideas',
    howLong: 'time?',
    howLongTitle: 'How long you think this step takes, e.g. 30m or 1h',
    remove: 'Remove this goal',
    addFirst: 'A goal for this season…',
    addAnother: 'Another goal for this season…',
    changeIcon: 'Change icon',
    enough: 'Three goals is a lovely amount for one season 🌱',
    year: 'Your year',
    /** Orca's little cheer above the swim; stays the same for a goal until progress changes. */
    cheer: (done: number, total: number, seed: string) => {
      if (done === total) return 'We made it! 🎉';
      if (done === 0) return "Let's dive in!";
      if (total - done === 1) return 'Almost there!';
      const lines = ["You've got this!", 'Keep swimming!', 'One splash at a time!', 'Look how far we came!'];
      const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), done);
      return lines[h % lines.length];
    },
  },
  quest: {
    title: 'Quest complete ✨',
    body: (emoji: string, title: string) => `${emoji} ${title}: every step done. You carried it all the way, and Orca tossed the ring into the fire 🌋`,
    cta: 'Back to the sea 🌊',
  },
};
