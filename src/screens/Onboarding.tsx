import { useEffect, useState, type ReactNode } from 'react';
import { Orca } from '../components/Orca';
import { copy } from '../copy/en';
import { DayBar, RoutineSetup, WeekdaySetup } from '../components/LifePicker';
import type { DayShape } from '../insights/life';

/** Simple one-colour icons, drawn in the app's own style instead of mixed emojis. */
const ICONS: Record<string, ReactNode> = {
  add: <svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12" /></svg>,
  play: <svg viewBox="0 0 24 24"><path d="M9 7l8 5-8 5z" className="fill" /></svg>,
  chart: <svg viewBox="0 0 24 24"><path d="M7 17v-4M12 17V8M17 17v-7" /></svg>,
};

/** Five short steps: hello, a name, what fills the weekdays, regular things, and what discovery week means. */
export function Onboarding({ onFinish }: { onFinish: (name: string, day: DayShape) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [day, setDay] = useState<DayShape>({ routines: [] });
  const o = copy.onboarding;

  // Each step is a page in the browser's history, so Back (the button, the browser's, or a swipe) returns to the last step.
  const go = (n: number) => { history.pushState({ ob: n }, ''); setStep(n); };
  useEffect(() => {
    const pop = (e: PopStateEvent) => setStep(typeof e.state?.ob === 'number' ? e.state.ob : 0);
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, []);

  return (
    <div className="ob" key={step}>
      <div className="ob-top">
        {step > 0 && <button className="ob-back" onClick={() => history.back()}>‹ {o.back}</button>}
        <div className="stepdots">{[0, 1, 2, 3, 4].map(i => <i key={i} className={i === step ? 'on' : ''} />)}</div>
      </div>

      {step === 0 && <>
        <div className="big"><Orca size={170} pose="rest" /></div>
        <h1>{o.hiTitle}</h1>
        <p>{o.hiBody}</p>
        <button className="cta fit" onClick={() => go(1)}>{o.begin}</button>
      </>}

      {step === 1 && <>
        <h1>{o.nameTitle}</h1>
        <input autoFocus value={name} placeholder={o.namePlaceholder} autoComplete="given-name"
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && name.trim()) go(2); }} />
        <button className="cta" disabled={!name.trim()} onClick={() => go(2)}>{o.next}</button>
      </>}

      {step === 2 && <>
        <h1>{copy.life.title}</h1>
        <p>{copy.life.body}</p>
        <WeekdaySetup value={day} onChange={setDay} />
        <button className="cta" onClick={() => go(3)}>{day.work || day.study ? o.next : copy.life.none}</button>
      </>}

      {step === 3 && <>
        <h1>{copy.life.routinesTitle}</h1>
        <p>{copy.life.routinesBody}</p>
        <RoutineSetup value={day} onChange={setDay} />
        <DayBar shape={day} onChange={setDay} />
        <button className="cta" onClick={() => go(4)}>{day.routines.length ? o.next : copy.life.none}</button>
      </>}

      {step === 4 && <>
        <div className="big"><Orca size={130} pose="swim" /></div>
        <h1>{o.discoveryTitle}</h1>
        <div className="ob-points">
          {o.discoveryPoints.map(([icon, text]) => (
            <div key={icon} className="ob-point"><span className="ob-icon" aria-hidden="true">{ICONS[icon]}</span><span>{text}</span></div>
          ))}
        </div>
        <button className="cta" onClick={() => onFinish(name.trim(), day)}>{o.start}</button>
      </>}
    </div>
  );
}
