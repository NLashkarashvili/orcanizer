import type { ReactNode } from 'react';

/** Tab icons: simple lines in the app's own colours (they take the tab's colour: grey, or mint when picked). */
export type TabIcon = 'today' | 'week' | 'logbook' | 'you';

const Line = ({ children }: { children: ReactNode }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const TAB_ICONS: Record<TabIcon, ReactNode> = {
  today: <Line><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></Line>,
  week: <Line><path d="M4 20v-5M7.3 20v-9M10.6 20v-6M13.9 20V7M17.2 20v-8M20.5 20v-4" /></Line>,
  // Your Orca: an orca's outline (fin up, tail flukes), a bit bigger than the others, same line weight
  you: (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="tab-orca">
      <path d="M3.5 14c2.5-4 8-5.5 13-3.8 2.6.9 4.4 2.5 4.6 4.3-4.3 2-11.5 2.2-17.6-.5zM10.5 9.5 12 5.5l2 4.3M3.5 14 1.8 11.2M3.5 14l-1.7 2.8" />
    </svg>
  ),
  logbook: <Line><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></Line>,
};
