import { daysAgo, quarterOf, today } from '../lib/dates';
import { uid } from '../lib/format';
import { REAL_KEY } from './keys';
import type { AppState, DayStats } from './types';

/** A realistic finished discovery week. Regenerated each time the demo opens; real data is never touched. */
export function seedDemo(): AppState {
  let name = 'friend';
  try { name = JSON.parse(localStorage.getItem(REAL_KEY) ?? 'null')?.profile?.name || name; } catch { /* no real profile */ }

  const pool = ['Write ML report', 'Review pull request', 'Reply to emails', 'Read paper on transformers', 'Plan film shoot',
    'Call mom', 'Fix data pipeline', 'Update CV', 'Bake bread', 'Edit short film', 'Gym', 'Grocery shopping', 'Study Spanish', 'Tidy desk'];
  const s: AppState = { profile: { name, day: { work: { kind: 'fulltime', hours: 480, commute: 60, inList: true, double: true }, routines: [{ id: 'r1', name: 'Gym', emoji: '🏋️', minutes: 60, perWeek: 3 }] } }, startDate: daysAgo(7), tasks: [], days: {}, weeks: {}, goals: [], samples: [], focusOpen: false, revealSeen: false };

  //                7 days ago … yesterday
  const done = [3, 2, 4, 1, 3, 2, 3], added = [6, 5, 6, 4, 5, 5, 4];
  const mood = [4, 3, 5, 2, 4, 3, 5], star = [1, 0, 1, 0, 1, 1, 1];
  let k = 0;
  for (let j = 0; j < 7; j++) {
    const d = daysAgo(7 - j);
    const v: DayStats = { added: added[j], done: done[j], worked: 0, star: !!star[j], mood: mood[j] };
    for (let i = 0; i < done[j]; i++) {
      const title = pool[k++ % pool.length], guess = [20, 30, 45, 60][k % 4];
      const actual = Math.round(guess * (1.3 + (k % 5) / 10)), hour = [9, 10, 11, 14, 10, 19][k % 6];
      s.tasks.push({ id: uid(), title, guess, ts: Date.now() - (7 - j) * 864e5, created: d, done: true, doneDate: d, doneHour: hour,
        actual, startedAt: null, starDate: i === 0 && star[j] ? d : null });
      s.samples.push({ id: `d${k}`, title, guess, actual, hour });
      v.worked += actual;
    }
    s.days[d] = v;
  }

  const open: [string, number][] = [['Prepare team presentation', 60], ['Film 1 minute clip', 30], ['Read two chapters', 45],
    ['Sort out tax papers', 60], ['Plan next week', 20]];
  open.forEach(([title, guess], i) => s.tasks.push({ id: uid(), title, guess, ts: Date.now() + i, created: today(), done: false,
    actual: 0, startedAt: null, starDate: i === 0 ? today() : null }));

  const q = quarterOf();
  s.goals = [
    { id: 'gfilm', title: 'Make a short film', emoji: '🎬', quarter: q, milestones: [
      { id: 'm1', title: 'Write the story', done: true }, { id: 'm2', title: 'Find a location', done: true },
      { id: 'm3', title: 'Shoot the first scene', done: false }, { id: 'm4', title: 'Edit and share it', done: false }] },
    { id: 'gsp', title: 'Learn Spanish basics', emoji: '📚', quarter: q, milestones: [
      { id: 'm5', title: 'Finish unit 1', done: true }, { id: 'm6', title: 'Order food in Spanish', done: false },
      { id: 'm7', title: 'Watch a film without subtitles', done: false }] },
  ];
  s.tasks.forEach(t => {
    if (/film/i.test(t.title)) t.goalId = 'gfilm';
    if (/spanish/i.test(t.title)) t.goalId = 'gsp';
  });
  // One example group, so 'Where your time went' shows how grouping looks.
  s.groups = { 'write ml report': 'ML project', 'read paper on transformers': 'ML project' };
  const clip = s.tasks.find(t => t.title === 'Film 1 minute clip');
  if (clip) clip.msId = 'm3';
  return s;
}
