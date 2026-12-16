import type { ReactNode } from 'react';

/** Tab icons: simple lines in the app's own colours (they take the tab's colour: grey, or mint when picked). */
export type TabIcon = 'today' | 'week' | 'logbook' | 'you';

const Line = ({ children }: { children: ReactNode }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const TAB_ICONS: Record<TabIcon, ReactNode> = {
  today: <Line><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></Line>,
  week: <Line><path d="M4 20v-5M7.3 20v-9M10.6 20v-6M13.9 20V7M17.2 20v-8M20.5 20v-4" /></Line>,
  // Your Orca: an orca leaping over a wave, tail stock arched up to the flukes, fin swept back,
  // white eye and flank patches and a grey saddle patch (what makes it an orca, not a fish)
  you: (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" className="tab-orca">
      <g transform="rotate(-14 12 12) translate(0 -1)" fill="currentColor">
        <path d="M21.7 14.3C21.4 12.1 18.8 10.3 15.2 9.9 11.6 9.5 8.7 10.2 6.9 11.2 5.9 10.2 5.2 9 4.9 7.8L3.3 8.3c.4 2.5 1.6 4.6 4.1 6.1 3 1.8 8.4 2.1 12.5 1.3 1.1-.3 1.9-.8 1.8-1.4z" />
        <path d="M4.9 8C4.1 6.9 2.8 6.1 1.3 5.9c.8.8 1.2 1.6 1.3 2.3-.5.7-1 1.5-1.3 2.5 1.3-.5 2.4-1.3 3.1-2.1z" />
        <path d="M15.4 9.9C14.5 8.8 13.4 7.4 12.5 6c-.2-.4-.7-.3-.7.1.1 1.4.1 2.7-.5 3.8z" />
        <path d="M15.4 15.9c-.2 1.3-1 2.4-2.2 2.9.5-1.1.6-2 .3-2.8z" />
        <path className="saddle" d="M8.9 10.4c.9-.5 1.8-.7 2.5-.6-.4.8-1.4 1.2-2.5.6z" />
        <path className="patch" d="M7.4 13.5c1.6-.6 3.6-.3 5.2 1.3-1.8.2-3.6-.1-5.2-1.3-.6-.6-1.1-1.2-1.4-1.9.4.6.9 1.2 1.4 1.9z" />
        <path className="patch" d="M17.2 12.5c.7-.5 1.8-.5 2.4-.1-.6.4-1.7.6-2.4.1z" />
      </g>
      <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" d="M2 21c1.6-1.2 3.4-1.2 5 0s3.4 1.2 5 0 3.4-1.2 5 0 3.4 1.2 5 0" />
    </svg>
  ),
  logbook: <Line><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></Line>,
};
