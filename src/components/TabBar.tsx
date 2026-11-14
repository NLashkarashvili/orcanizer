import { copy } from '../copy/en';

export type View = 'today' | 'week' | 'goals';

export function TabBar({ view, showGoals, go }: { view: View; showGoals: boolean; go: (v: View) => void }) {
  const tabs: [View, string, string][] = [['today', '☀️', copy.tabs.today], ['week', '📊', copy.tabs.week]];
  if (showGoals) tabs.push(['goals', '🎯', copy.tabs.goals]);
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
