import type { ReactNode } from 'react';
import { copy } from '../copy/en';
import { Star } from './Orca';
import { ICON_SETS, iconSet } from './TabIcons';

export type View = 'today' | 'week' | 'logbook' | 'goals' | 'you';   // 'you' (Your Orca) opens from the Orca at the top of Today

export function TabBar({ view, showGoals, go }: { view: View; showGoals: boolean; go: (v: View) => void }) {
  const set = iconSet(), I = ICON_SETS[set];
  const tabs: [View, ReactNode, string][] = [['today', I.today, copy.tabs.today], ['week', I.week, copy.tabs.week], ['logbook', I.logbook, copy.tabs.logbook]];
  if (showGoals) tabs.push(['goals', <Star on size={22} />, copy.tabs.goals]);   // a goal is a star you swim toward
  return (
    <nav className={`tabs icons-${set}`}>
      <div>
        {tabs.map(([key, emoji, label]) => (
          <button key={key} className={view === key ? 'on' : ''} onClick={() => go(key)}><span>{emoji}</span>{label}</button>
        ))}
      </div>
    </nav>
  );
}
