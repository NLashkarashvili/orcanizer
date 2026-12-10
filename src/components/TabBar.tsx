import type { ReactNode } from 'react';
import { copy } from '../copy/en';
import { Star } from './Orca';

export type View = 'today' | 'week' | 'logbook' | 'goals' | 'you';   // 'you' (Your Orca) opens from the Orca at the top of Today

export function TabBar({ view, showGoals, go }: { view: View; showGoals: boolean; go: (v: View) => void }) {
  const tabs: [View, ReactNode, string][] = [['today', '☀️', copy.tabs.today], ['week', '📊', copy.tabs.week], ['logbook', '⏳', copy.tabs.logbook]];
  if (showGoals) tabs.push(['goals', <Star on size={22} />, copy.tabs.goals]);   // a goal is a star you swim toward
  return (
    <nav className="tabs">
      <div>
        {tabs.map(([key, emoji, label]) => (
          <button key={key} className={view === key ? 'on' : ''} onClick={() => go(key)}><span>{emoji}</span>{label}</button>
        ))}
      </div>
    </nav>
  );
}
