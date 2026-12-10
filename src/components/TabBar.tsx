import type { ReactNode } from 'react';
import { copy } from '../copy/en';
import { Logo } from './Logo';
import { Star } from './Orca';

export type View = 'today' | 'week' | 'goals' | 'you';

export function TabBar({ view, showGoals, go }: { view: View; showGoals: boolean; go: (v: View) => void }) {
  const tabs: [View, ReactNode, string][] = [['today', '☀️', copy.tabs.today], ['week', '📊', copy.tabs.week]];
  if (showGoals) tabs.push(['goals', <Star on size={22} />, copy.tabs.goals]);   // a goal is a star you swim toward
  tabs.push(['you', <Logo size={24} />, copy.tabs.you]);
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
