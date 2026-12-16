import type { ReactNode } from 'react';
import { copy } from '../copy/en';
import { Orca, Star } from './Orca';
import { TAB_ICONS as I } from './TabIcons';

export type View = 'today' | 'week' | 'logbook' | 'goals' | 'you';

export function TabBar({ view, showGoals, go }: { view: View; showGoals: boolean; go: (v: View) => void }) {
  const tabs: [View, ReactNode, string][] = [['today', I.today, copy.tabs.today], ['week', I.week, copy.tabs.week], ['logbook', I.logbook, copy.tabs.logbook]];
  if (showGoals) tabs.push(['goals', <Star on size={22} />, copy.tabs.goals]);   // a goal is a star you swim toward
  tabs.push(['you', <Orca size={32} className="tab-orca" />, copy.tabs.you]);   // your own Orca, always last (like 'you' in most apps)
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
