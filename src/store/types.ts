import type { DayShape, Life } from '../insights/life';

export type Repeat = 'daily' | 'weekdays' | 'weekly';

export interface Task {
  id: string;
  title: string;
  /** The user's own estimate in minutes, if they gave one. */
  guess: number | null;
  /** Creation timestamp, used for ordering. */
  ts: number;
  created: string;
  done: boolean;
  doneDate?: string;
  /** When it was ticked off. Not when it was done: people often tick things off later. */
  doneHour?: number;
  /** When the work really happened: the hour in the middle of the longest timer session. Unknown without a timer. */
  workedHour?: number;
  /** Length of that longest session, in minutes. */
  longestRun?: number;
  /** Minutes actually worked (timer and/or the "how long did it take?" answer). */
  actual: number;
  /** The part of `actual` that came from the "how long did it take?" answer, so undo can remove it. */
  answered?: number;
  /** When the time question was skipped: Orca's estimate, counted towards the day's work (not used for learning). */
  assumed?: number;
  /** Orca's estimate when the task was finished, kept to compare with the real time. */
  estimate?: number;
  /** Set while the focus timer is running. */
  startedAt: number | null;
  /** The day this task was starred as the day's one thing, if any. */
  starDate: string | null;
  goalId?: string | null;
  msId?: string | null;
  repeat?: Repeat | null;
  /** Hidden until this day (used for the next occurrence of a repeating task). */
  showFrom?: string;
  /** The next occurrence created when this one was finished, so undo can remove it. */
  spawnedId?: string;
  /** A fixed part of the day brought in from the suggestions (your job, the gym): Orca already set its time aside, so it doesn't use your list's room. */
  fixed?: boolean;
  /** A block of the day (Work, Study) that holds smaller tasks, shown together and highlighted. */
  block?: boolean;
  /** The block this task sits in. Its time is part of the block's, so it never counts towards the day twice. */
  parentId?: string;
  /** Left a block when the block was ticked off: the block it was in, and the minutes it had there (part of the block's time). */
  fromBlock?: string;
  inBlock?: number;
  /** The part of `inBlock` that another timer counted (`uncounted` while it was inside), kept for when it goes back in. */
  inBlockShared?: number;
  /** Orca mode: done alongside something else (a podcast at the gym), so it takes no time of its own in the day. */
  orca?: boolean;
  /** Orca mode: the activity of the other thing (Growing for a podcast). Its time is logged there too, but the day counts it once. */
  alsoCat?: string;
  /** Orca mode: minutes of the current timer session that ran alongside another timer (counted there, not twice). */
  overlap?: number;
  /** Orca mode: minutes on this task that weren't added to the day because something else already covered them. */
  uncounted?: number;
  /** Orca mode: stretches of the current session (from, to) another timer already counted. Overlapping stretches count once. */
  covered?: [number, number][];
  /** Minutes this task added to each day (by date), so a correction or a delete takes off exactly those. */
  credit?: Record<string, number>;
  /** The part of `credit` that finishing (or logging) added, by date, so undo takes off exactly that. */
  finishCredit?: Record<string, number>;
}

export interface DayStats {
  added: number;
  done: number;
  /** Minutes of tracked work. */
  worked: number;
  /** The part of `worked` spent on chores, which comes out of the chores allowance, not your list's room. */
  chores?: number;
  /** The part of `worked` spent on fixed parts of the day (your job, regular things). */
  fixed?: number;
  star: boolean;
  /** 1–5, how the day felt. */
  mood?: number | null;
}

/** One finished task with real timing, used to predict future durations. */
export interface Sample {
  id: string;
  title: string;
  guess: number | null;
  actual: number;
  hour?: number;
}

export interface Milestone { id: string; title: string; done: boolean; /** The time you had in mind for this step, in minutes. */ minutes?: number }

export interface Goal {
  id: string;
  title: string;
  emoji: string;
  /** e.g. "2026-Q4" */
  quarter: string;
  milestones: Milestone[];
}

export interface FeedbackNote { id: string; ts: number; reaction?: 'love' | 'ok' | 'off'; text?: string }

export interface AppState {
  /** timeZone is recorded for future time-zone-aware features (travel, syncing). */
  /** day: the shape of their days (work, study, regular things), used for Orca's first guess of each day's room.
   *  life: the older, simpler version of it. lifeSince: when it was last set; Orca only learns the real pace after that. */
  profile: { name: string; timeZone?: string; day?: DayShape; life?: Life[]; lifeSince?: string } | null;
  startDate: string | null;
  tasks: Task[];
  days: Record<string, DayStats>;
  /** Keyed by week index since startDate (0 = discovery week). */
  weeks: Record<string, { mood?: number | null }>;
  goals: Goal[];
  samples: Sample[];
  focusOpen: boolean;
  revealSeen: boolean;
  /** Old: index of the last 7-day block celebrated (before weeks ran Monday to Sunday). */
  celebratedWeek?: number;
  /** Old: the last 7-day block orcanized. */
  orcanizedWeek?: number;
  /** The Monday of the last finished week Orca has celebrated (weeks run Monday to Sunday). */
  celebratedMonday?: string;
  /** The Monday of the last week whose report Orca has 'orcanized' (the short preparing animation). */
  orcanizedMonday?: string;
  /** `weeks` is keyed by each week's Monday ("2026-12-08"), not by old 7-day block numbers. */
  weeksByMonday?: boolean;
  /** Last month ("2026-11") whose report Orca has orcanized. */
  orcanizedMonth?: string;
  goalsSeen?: boolean;
  /** The one-time tip about Orca mode was seen. */
  orcaTipSeen?: boolean;
  /** Orca-mode time used to be left out of the day entirely; this marks that it has been put back. */
  orcaCounted?: boolean;
  /** The user's own groups (projects, areas of life), keyed by task title (lower-case), so repeats join too. */
  groups?: Record<string, string>;
  /** Optional notes the user leaves via Orca. Never leaves the device. */
  feedback?: FeedbackNote[];
}
