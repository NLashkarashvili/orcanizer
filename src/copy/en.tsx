/**
 * Every sentence the user reads, in one place.
 * Tone: warm, inviting, never negative. Talk about what the user gets,
 * never about what the app observes.
 */
import type { ReactNode } from 'react';
import { dayName, dayShort } from '../lib/dates';
import { fmt, fmtHours } from '../lib/format';
import type { Why } from '../insights/predict';
import type { PartOfDay, Tip } from '../insights/week';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const list = (items: string[]) => new Intl.ListFormat('en', { type: 'conjunction' }).format(items);

export const MOODS = [['😣', 'rough'], ['😕', 'meh'], ['😐', 'okay'], ['🙂', 'good'], ['😄', 'great']] as const;
export const PEAK_EMOJI: Record<PartOfDay, string> = { morning: '🌅', afternoon: '☀️', evening: '🌆', night: '🌙' };

export const copy = {
  /** One small encouragement a day, chosen by the date so it stays the same all day. */
  orcaSays: (d = new Date()) => {
    const lines = [
      'Small steps still count. Every single one.',
      'Even the smallest step can change the course of your day.',
      'Every great adventure starts by stepping out the door.',
      'Not every wander is wasted time.',
      'Just one little step. Second breakfast can wait.',
      "You don't have to do it all today. Just the crowned thing.",
      'Done is lovely. Perfect can wait.',
      'Rest is part of the plan, not a break from it.',
      "Unfinished isn't failed. It's just waiting its turn.",
      'Tiny progress is still progress.',
      'The road goes on, one small step at a time.',
      'Proud of you for showing up.',
    ];
    const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5);
    return lines[dayOfYear % lines.length];
  },

  orcaSheet: {
    open: 'Talk to Orca',
    title: 'Hi! Anything on your mind?',
    body: 'Tell me how Orcanizer feels. Totally optional.',
    reactions: [['love', '😍', 'Loving it'], ['ok', '🙂', "It's okay"], ['off', '🤔', "Something's off"]] as const,
    placeholder: 'Anything else? (optional)',
    save: 'Save',
    thanks: 'Thank you! Saved on this device 💛',
    privacy: 'Stays on this device. Nothing is sent anywhere.',
    notes: (n: number) => `Your notes (${n})`,
    copyAll: 'Copy all',
    copied: 'Copied ✓',
    demo: '🎬 Peek at a demo week',
    close: 'Close',
  },

  greet: (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'),
  tabs: { today: 'Today', week: 'Your Week', goals: 'Goals' },

  onboarding: {
    hiTitle: "Hi, I'm Orca.",
    hiBody: <>I help you plan days that actually fit <i>you</i>.</>,
    begin: "Let's begin",
    nameTitle: 'What should I call you?',
    nameBody: 'Just a first name is perfect.',
    namePlaceholder: 'Your name',
    next: 'Continue',
    discoveryTitle: 'Your first week is a discovery week.',
    discoveryPoints: [
      ['📝', 'Add everything on your mind. No limits.'],
      ['▶️', "Press play when you start, or just tell me the time when you're done."],
      ['📊', 'On day 8, discover how your first week went.'],
    ] as const,
    start: 'Start my week',
  },

  today: {
    demo: <>🎬 <b>Demo week.</b> Your real data is untouched. Tap here to leave the demo.</>,
    discovery: (n: number) => <>🔍 <b>Discovery week</b> · day {n} of 7<br />Add as much as you like. On day 8, discover how your week went.</>,
    freshTitle: 'A fresh page',
    fresh: (b: number, learned: boolean) => `Your day fits about ~${fmt(b)} of real work${learned ? '' : ' (my first guess)'}.`,
    planned: (p: number, b: number) => `~${fmt(p)} planned · fits ~${fmt(b)}`,
    fits: 'Looks doable 👌',
    overDiscovery: "More than fits, and that's perfectly fine this week.",
    over: (extra: number) => `About ${fmt(extra)} won't fit today. It's safe below the line.`,
    endline: '🌙 your day realistically ends here',
    allClear: 'All clear. Enjoy the rest of your day.',
    emptyHint: <>What's on your mind? Add it below.<br />Crown the one thing that would make today count 👑</>,
    doneHead: (n: number) => `✓ Done today · ${n}`,
    undoTitle: 'Tap to undo',
    addPlaceholder: "What's on your mind?",
    guessPlaceholder: 'min?',
    guessTitle: 'Your guess in minutes (optional)',
    preview: (min: number, why: string) => <>🔮 I think <b>~{fmt(min)}</b> · {why}</>,
    remove: 'Remove',
    repeat: (r: string | null | undefined) => (r ? `↻ ${({ daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' } as Record<string, string>)[r]}` : '↻ Repeat'),
    repeatChip: (r: string) => `↻ ${({ daily: 'daily', weekdays: 'weekdays', weekly: 'weekly' } as Record<string, string>)[r]}`,
    starTitle: "Crown today's one thing",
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
    past: 'past my guess, totally fine',
    pause: 'Pause',
    done: 'Done ✓',
    hide: 'Hide timer, keep it running',
  },

  timeCheck: {
    title: 'Nice! How long did it take?',
    asGuessed: (m: number) => `As I guessed · ${fmt(m)}`,
    asOrca: (m: number) => `About what Orca thought · ~${fmt(m)}`,
    skip: 'Skip',
  },

  popup: {
    title: (name: string, first: boolean) => (first ? `Well done, ${name}!` : `Another week, ${name}!`),
    body: (first: boolean) => (first ? "You finished your discovery week 🎉 Here's a quick look." : "Here's a quick look at your week 🎉"),
    cta: 'See your full week',
  },

  week: {
    title: 'Your Week',
    discoveryLead: 'On day 8, discover how your week went.',
    discoveryHero: (n: number) => <><b>Discovery week · day {n} of 7</b><br /><span style={{ fontSize: 14 }}>Enjoy your week. Something nice is waiting for you on day 8 ✨</span></>,
    timerTip: 'Tip: tap ▶ when you start something, and your time estimates will fit you better and better.',
    reviewLead: "Here's how your week went.",
    goalsOpen: <>🎯 <b>Goals are open now.</b> Every adventure starts with one small step →</>,
    chartCaption: 'What you finished, day by day. Tap a day to add how it felt.',
    chartEmpty: 'Your days will fill in here',
    dayFeel: (key: string) => `How did ${dayName(key)} feel?`,
    weekFeelAsk: 'How did your week feel?',
    weekFelt: (mood: number) => `Your week felt ${MOODS[mood - 1][1]} ${MOODS[mood - 1][0]}`,
    /** Small number tiles: [value, label]. */
    tiles: {
      finished: 'things finished',
      stars: 'crowned days',
      pace: (n: number) => `~${n} a day`,
      paceLabel: 'natural pace',
      mult: (m: number) => `${m.toFixed(1)}×`,
      multLabel: 'vs. your guess',
      peak: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' } as Record<PartOfDay, string>,
      peakLabel: 'your best time',
      goalsLabel: 'goal steps',
    },
    feltBest: (keys: string[], mood: number) => {
      const [emoji, label] = MOODS[mood - 1];
      if (keys.length > 3) return <>{plural(keys.length, 'day')} felt {label} {emoji}</>;
      return <>Felt best on <b>{list(keys.map(keys.length > 2 ? dayShort : dayName))}</b> {emoji}</>;
    },
    nextWeek: 'Try this next week',
    views: { week: 'Week', month: 'Month' },
    parts: {
      title: 'When things got done',
      names: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' } as Record<PartOfDay, string>,
      peak: (p: PartOfDay) => `${p === 'night' ? 'Nights' : `${p[0].toUpperCase()}${p.slice(1)}s`} are your strongest time`,
      empty: 'Fills in as you finish things',
    },
    monthDots: { title: 'Your month at a glance' },
    orcanizing: 'Orcanizing your week…',
    month: {
      title: (label: string) => `Your ${label}`,
      lead: 'Where your time went, and how much is still yours.',
      tankCap: 'the water is your free time',
      lowNote: 'The water is getting low this month. Maybe let one thing wait? 💧',
      budgetTitle: 'Time budget',
      free: (m: number) => `~${fmtHours(m)} free`,
      over: (m: number) => `~${fmtHours(m)} more planned than fits`,
      used: 'Used', planned: 'Planned', freeLabel: 'Free',
      fits: 'Your plans fit this month, with room to breathe 🌿',
      overNote: "A little more is planned than the month holds. No stress: whatever doesn't fit simply waits for later.",
      daysLeft: (n: number, label: string) => `${plural(n, 'day')} left in ${label}`,
      hours: (m: number) => fmtHours(m),
    },
    moreIdeas: (n: number) => `${plural(n, 'more idea')}`,
    tip(t: Tip): ReactNode {
      switch (t.kind) {
        case 'happyAmount': return <>On the days that felt best, you finished about <b>{plural(t.n, 'thing')}</b>. That might be your happy amount.</>;
        case 'longList': return <>You added <b>{t.added}</b> things and finished <b>{t.done}</b>. That gap isn't you being slow, the list is just long. Try keeping about <b>{t.sweet}</b> things above the line each day.</>;
        case 'multiplier': return <>Things take you about {t.mult.toFixed(1)}× your first guess. That's very human. I already add it for you, so trust the 🔮 times.</>;
        case 'peak': return <>You finish the most in the <b>{t.peak}</b>. That's the perfect time for your crowned task.</>;
        case 'star': return <>Crown one thing each morning. Finishing it is what makes a day count.</>;
        case 'balanced': return <>Honestly? This was a balanced week. Keep the same rhythm.</>;
      }
    },
  },

  goals: {
    title: 'Goals',
    lead: 'Even the smallest step can change the course of the future.',
    season: (label: string) => `This season · ${label}`,
    weeksToGo: (n: number) => `${plural(n, 'week')} to go`,
    complete: 'Done ✨',
    steps: (done: number, total: number) => `${done} of ${total} steps`,
    firstStep: 'Add the first small step',
    onToday: 'on Today ☀️',
    toToday: '+ Today',
    addStep: 'Add a step',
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
};
