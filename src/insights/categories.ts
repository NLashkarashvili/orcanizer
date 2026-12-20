import { isChore } from './life';

/**
 * Categories for where time goes, like a money app's Groceries or Utilities: a few broad areas of life,
 * each with one emoji. Tasks are sorted by simple word-matching for now (a learned model can take over later),
 * and the user can move any task to another category or to one of their own (e.g. "Thesis").
 */
export interface Category { id: string; name: string; emoji: string }

const BUILT_IN: (Category & { match?: RegExp })[] = [
  { id: 'work', name: 'Work', emoji: '💼',
    match: /\b(meetings?|presentations?|report|pull request|review|clients?|deadline|slides|team|office|code|coding|pipeline|deploy|bugs?|standup|cv|resume|job|interviews?|invoices?|work)\b/i },
  { id: 'study', name: 'Study', emoji: '📚',
    match: /\b(study|studying|homework|assignments?|essay|exams?|revise|revision|lectures?|thesis|coursework|class|module|quiz|seminar)\b/i },
  { id: 'selfcare', name: 'Self-care', emoji: '🧘',
    match: /\b(rest|nap|meditat\w*|therapy|therapist|journal\w*|skincare|bath|spa|shower|massage|nails|hair ?cut|haircut|self[- ]care|me time|relax\w*|sleep in|breakfast|brunch|lunch|dinner|meals?)\b/i },
  { id: 'body', name: 'Body', emoji: '💪',
    match: /\b(gym|run|running|jog|yoga|swim|swimming|workout|walk|doctor|dentist|gp|stretch\w*|physio|pilates|cycle|cycling|bike|hike|hiking|steps)\b/i },
  { id: 'love', name: 'Love & people', emoji: '💞',
    match: /\b(call|mom|mum|dad|parents|family|friends?|date|partner|boyfriend|girlfriend|wife|husband|party|birthday|visit|catch up|kids?|grandma|grandpa|sister|brother|gift)\b/i },
  { id: 'hobbies', name: 'Hobbies & making', emoji: '🎨',
    match: /\b(film|movie|shoot|bake|baking|bread|cake|draw|drawing|paint|painting|music|guitar|piano|sing|photo\w*|craft|knit\w*|gardening|game|gaming|blog|side project|app|podcast episode)\b/i },
  { id: 'growing', name: 'Growing', emoji: '🌱',
    match: /\b(read|reading|book|chapters?|paper|course|learn|learning|language|spanish|french|german|duolingo|tutorial|podcast|practice|practise)\b/i },
  { id: 'home', name: 'Home', emoji: '🏠', match: /\b(home|house|flat|diy|repair|plumber|move house)\b/i },
  { id: 'admin', name: 'Life admin', emoji: '📨',
    match: /\b(emails?|inbox|reply|messages|bills?|tax|taxes|forms?|bank|insurance|appointments?|renew\w*|paperwork|admin|plan|planning|schedule|calendar|budget|visa)\b/i },
  { id: 'other', name: 'Other', emoji: '✨' },
];

export const CATEGORIES: Category[] = BUILT_IN.map(({ id, name, emoji }) => ({ id, name, emoji }));
const OTHER = CATEGORIES[CATEGORIES.length - 1];

/** How a task title is remembered: the same title, ignoring case and spaces at the ends (so repeats follow along). */
export const groupKey = (title: string) => title.trim().toLowerCase();

/** Names a built-in category had before, so tasks already moved into it stay there. */
const OLD_NAMES: Record<string, string> = { 'hobbies & side projects': 'hobbies' };

/** A category by its name (or id): one of the built-in ones, or the user's own (shown with a folder). */
export function categoryByName(name: string): Category {
  const lower = name.trim().toLowerCase(), n = OLD_NAMES[lower] ?? lower;
  return CATEGORIES.find(c => c.name.toLowerCase() === n || c.id === n) ?? { id: `own:${n}`, name: name.trim(), emoji: '🗂️' };
}

const byId = (id: string) => CATEGORIES.find(c => c.id === id)!;

/** A chore (uses the chores allowance): your own choice wins (moved to Home or out of it), else Orca's guess from the words. */
export function isChoreFor(title: string, chosen?: Record<string, string>) {
  const own = chosen?.[groupKey(title)];
  return own ? categoryByName(own).id === 'home' : isChore(title);
}

/**
 * Which category a task belongs to: the user's own choice first, then chores, then word-matching;
 * tasks for a goal that match nothing are a side project; everything else is Other.
 */
export function categorize(title: string, chosen?: Record<string, string>, forGoal = false): Category {
  const own = chosen?.[groupKey(title)];
  if (own) return categoryByName(own);
  if (isChore(title)) return byId('home');
  const hit = BUILT_IN.find(c => c.match?.test(title));
  if (hit) return byId(hit.id);
  return forGoal ? byId('hobbies') : OTHER;
}
