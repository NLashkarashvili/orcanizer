import { isChore } from './life';

/**
 * Categories for where time goes, like a money app's Groceries or Utilities: a few broad areas of life,
 * each with one emoji. Tasks are sorted by simple word-matching for now (a learned model can take over later),
 * and the user can move any task to another category or to one of their own (e.g. "Thesis").
 */
export interface Category { id: string; name: string; emoji: string }

const BUILT_IN: (Category & { match?: RegExp })[] = [
  { id: 'work', name: 'Work', emoji: '💼',
    match: /\b(meetings?|presentations?|report|pull request|review|clients?|deadline|project|slides|team|office|code|coding|pipeline|deploy|bugs?|standup|cv|resume|job|interviews?|invoices?|work)\b/i },
  { id: 'study', name: 'Study', emoji: '📚',
    match: /\b(study|studying|homework|assignments?|essay|exams?|revise|revision|lectures?|thesis|coursework|class|module|quiz|seminar)\b/i },
  { id: 'home', name: 'Home', emoji: '🏠', match: /\b(home|house|flat|diy|repair|plumber|move house)\b/i },
  { id: 'health', name: 'Health', emoji: '💪',
    match: /\b(gym|run|running|jog|yoga|swim|swimming|workout|walk|doctor|dentist|gp|meditat\w*|stretch\w*|physio|therapy|pilates|cycle|cycling|bike|sleep)\b/i },
  { id: 'people', name: 'People', emoji: '👥',
    match: /\b(call|mom|mum|dad|parents|family|friends?|date|party|birthday|visit|catch up|kids?|grandma|grandpa|sister|brother)\b/i },
  { id: 'hobbies', name: 'Hobbies', emoji: '🎨',
    match: /\b(film|movie|shoot|bake|baking|bread|cake|draw|drawing|paint|painting|music|guitar|piano|sing|photo\w*|craft|knit\w*|hike|hiking|gardening|game|gaming|blog)\b/i },
  { id: 'learning', name: 'Learning', emoji: '🌱',
    match: /\b(read|reading|book|chapters?|paper|course|learn|learning|language|spanish|french|german|duolingo|tutorial|podcast|practice|practise)\b/i },
  { id: 'admin', name: 'Admin', emoji: '📨',
    match: /\b(emails?|inbox|reply|messages|bills?|tax|taxes|forms?|bank|insurance|appointments?|renew\w*|paperwork|admin|plan|planning|schedule|calendar|budget|visa)\b/i },
  { id: 'other', name: 'Other', emoji: '✨' },
];

export const CATEGORIES: Category[] = BUILT_IN.map(({ id, name, emoji }) => ({ id, name, emoji }));
const OTHER = CATEGORIES[CATEGORIES.length - 1];

/** How a task title is remembered: the same title, ignoring case and spaces at the ends (so repeats follow along). */
export const groupKey = (title: string) => title.trim().toLowerCase();

/** A category by its name: one of the built-in ones, or the user's own (shown with a folder). */
export function categoryByName(name: string): Category {
  return CATEGORIES.find(c => c.name.toLowerCase() === name.trim().toLowerCase()) ?? { id: `own:${name.trim().toLowerCase()}`, name: name.trim(), emoji: '🗂️' };
}

/** Which category a task belongs to: the user's own choice first, then chores, then word-matching, else Other. */
export function categorize(title: string, chosen?: Record<string, string>): Category {
  const own = chosen?.[groupKey(title)];
  if (own) return categoryByName(own);
  if (isChore(title)) return CATEGORIES.find(c => c.id === 'home')!;
  const hit = BUILT_IN.find(c => c.match?.test(title));
  return hit ? CATEGORIES.find(c => c.id === hit.id)! : OTHER;
}
