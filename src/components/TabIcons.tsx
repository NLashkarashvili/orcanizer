import type { ReactNode } from 'react';
import { Orca } from './Orca';

/** Tab icons in the app's own colours (they take the tab's colour: grey, or mint when picked).
 * Three looks to try, chosen with ?icons=a|b|c (a is the default) until one is picked. */
export type IconSet = 'a' | 'b' | 'c';
export type TabIcon = 'today' | 'week' | 'logbook';

const Line = ({ children }: { children: ReactNode }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

/** A: simple line icons. */
const A: Record<TabIcon, ReactNode> = {
  today: <Line><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></Line>,
  week: <Line><path d="M4 20v-5M7.3 20v-9M10.6 20v-6M13.9 20V7M17.2 20v-8M20.5 20v-4" /></Line>,
  logbook: <Line><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></Line>,
};

/** B: the ocean. */
const B: Record<TabIcon, ReactNode> = {
  today: <Line><path d="M6.5 14a5.5 5.5 0 0 1 11 0M12 4v2M5 7.5l1.4 1.4M19 7.5l-1.4 1.4M2.5 17.5q2.4-1.6 4.8 0t4.8 0 4.8 0 4.8 0" /></Line>,
  week: <Line><path d="M2.5 9q2.4-3 4.8 0t4.8 0 4.8 0 4.8 0M2.5 14q2.4-2 4.8 0t4.8 0 4.8 0 4.8 0M2.5 19q2.4-1 4.8 0t4.8 0 4.8 0 4.8 0" /></Line>,
  logbook: <Line><path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7M7 4a2 2 0 0 1 2 2v12M11.5 9.5h3.5M11.5 13h3.5" /></Line>,
};

/** C: Orca in every tab, with a small sign of what the tab is. */
const withOrca = (badge: ReactNode) => (
  <span className="ti-orca"><Orca size={26} />{badge}</span>
);
const C: Record<TabIcon, ReactNode> = {
  today: withOrca(<svg className="ti-badge" width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="var(--sun)" /></svg>),
  week: withOrca(<svg className="ti-badge" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true"><path d="M5 20v-6M12 20V6M19 20v-9" /></svg>),
  logbook: withOrca(<svg className="ti-badge" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="M15 15l6 6" /></svg>),
};

export const ICON_SETS: Record<IconSet, Record<TabIcon, ReactNode>> = { a: A, b: B, c: C };

export function iconSet(): IconSet {
  const v = new URLSearchParams(location.search).get('icons');
  return v === 'b' || v === 'c' ? v : 'a';
}
