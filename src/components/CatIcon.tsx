import type { ReactNode } from 'react';
import { categorize } from '../insights/categories';

/** Activity icons: simple lines in the app's colours, matching the tab icons. One icon, one meaning.
 * Ids are the built-in categories and the add bar's suggestion groups; anything else (your own) gets a folder. */
const P: Record<string, ReactNode> = {
  // categories
  work: <><rect x="3" y="7.5" width="18" height="12.5" rx="2.5" /><path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18" /></>,
  study: <><path d="M2.5 9.5 12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5v4.5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.5M21.5 9.5v5" /></>,
  selfcare: <><circle cx="12" cy="5" r="2.2" /><path d="M12 8.5v5M12 10.5 7.5 13l-2 .8M12 10.5l4.5 2.5 2 .8M4 18.5c2.5-2.2 5.5-2.6 8-1 2.5-1.6 5.5-1.2 8 1M8 16.2c1.5.5 2.8 1 4 1.3 1.2-.3 2.5-.8 4-1.3" /></>,   // a person meditating
  body: <><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>,
  love: <path d="M12 19.5s-7.5-4.4-7.5-10A4 4 0 0 1 12 7.2a4 4 0 0 1 7.5 2.3c0 5.6-7.5 10-7.5 10z" />,
  hobbies: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.4-2-.5-1.2.3-2.5 1.6-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9z" /><circle cx="7.8" cy="11" r="1" /><circle cx="10.5" cy="7.3" r="1" /><circle cx="15" cy="7.8" r="1" /></>,
  growing: <><path d="M12 20.5v-9" /><path d="M12 13c0-3.5-2.5-6-6.5-6 0 3.6 2.6 6 6.5 6zM12 11.5c0-3.3 2.3-5.5 6.5-5.5 0 3.4-2.4 5.5-6.5 5.5z" /></>,
  home: <><path d="M3.5 11 12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" /></>,
  admin: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m3.5 7 8.5 6.5L20.5 7" /></>,
  other: <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5zM18.5 15.5c.3 1.8.9 2.4 2.5 2.7-1.6.3-2.2.9-2.5 2.6-.3-1.7-.9-2.3-2.5-2.6 1.6-.3 2.2-.9 2.5-2.7z" />,
  folder: <path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2.5h8a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  // what fills your weekdays
  fulltime: null,
  parttime: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v8.5h8.5" /></>,
  school: <><path d="M3.5 20.5h17M5 20.5v-9L12 7l7 4.5v9M12 7V3.5h3.5v2H12M10 20.5v-4.5h4v4.5" /></>,
  uni: null,
  // regular things
  sport: <><circle cx="12" cy="12" r="8.5" /><path d="m12 7.5 4 3-1.5 4.5h-5L8 10.5zM12 3.5v4M20.3 10l-4.3.5M17 19l-2.5-4M7 19l2.5-4M3.7 10l4.3.5" /></>,
  music: <><path d="M9 17.5V5.5l10-2v12" /><circle cx="6.5" cy="17.5" r="2.5" /><circle cx="16.5" cy="15.5" r="2.5" /></>,
  language: <><path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></>,
  volunteer: <><circle cx="8.5" cy="7.5" r="2.8" /><circle cx="16" cy="8.5" r="2.3" /><path d="M3.5 19.5c.4-3.3 2.4-5.5 5-5.5s4.6 2.2 5 5.5M14 14.2c.6-.5 1.3-.7 2-.7 2.2 0 3.8 1.9 4.2 4.8" /></>,
  clubs: <><rect x="4" y="4" width="16" height="16" rx="3.5" /><circle cx="8.5" cy="8.5" r=".6" fill="currentColor" /><circle cx="15.5" cy="15.5" r=".6" fill="currentColor" /><circle cx="15.5" cy="8.5" r=".6" fill="currentColor" /><circle cx="8.5" cy="15.5" r=".6" fill="currentColor" /><circle cx="12" cy="12" r=".6" fill="currentColor" /></>,
  walk: <><circle cx="13" cy="4.5" r="2" /><path d="m9 21 2.5-6.5L14 17v4M11.5 14.5l1-6 3.5 3 2.5 1M12.5 8.5 9 10l-1.5 3" /></>,
  // Your Orca's settings
  note: <path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z" />,
  pencil: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  save: <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M4.5 17v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V17" /></>,
  restore: <><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M4.5 17v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V17" /></>,
  look: <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" />,
  // add-bar groups
  regular: <><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" /><path d="M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5" /><path d="M4 20v-4.5h4.5" /></>,
  everyday: null,
  chores: <><path d="M4 10h16l-1.6 8.5a2 2 0 0 1-2 1.5H7.6a2 2 0 0 1-2-1.5z" /><path d="M8 10l3-5.5M16 10l-3-5.5M9.5 13.5v3M14.5 13.5v3" /></>,
  again: <><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" /><path d="M4 4v4.5h4.5M12 8v4.5l3 2" /></>,
};
P.everyday = P.selfcare;
P.fulltime = P.work; P.uni = P.study;

/** An icon for a regular thing by its name (Gym, Music…); your own ones get their activity's icon (Pilates → Body). */
const ROUTINE: Record<string, string> = { gym: 'body', sport: 'sport', yoga: 'selfcare', music: 'music', language: 'language', volunteer: 'volunteer', clubs: 'clubs', 'school run': 'walk' };
export const routineIcon = (name: string) => { const k = name.trim().toLowerCase(); return Object.hasOwn(ROUTINE, k) ? ROUTINE[k] : categorize(name).id; };   // the add bar's "Self-care" group is the same thing as the Self-care category

export function CatIcon({ id, size = 18 }: { id: string; size?: number }) {
  const path = Object.hasOwn(P, id) ? P[id] : P.folder;   // only its own icons, never a name every object has (constructor…)
  return (
    <svg className="cat-i" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>
  );
}
