import { useEffect, useState } from 'react';
import { Orca } from '../components/Orca';
import { copy } from '../copy/en';
import { DayBar, RoutineSetup, WeekdaySetup } from '../components/LifePicker';
import type { DayShape } from '../insights/life';
import { uid } from '../lib/format';

/** Four short steps: hello, a name, what fills the weekdays, and regular things. */
export function Onboarding({ onFinish }: { onFinish: (name: string, day: DayShape) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [day, setDay] = useState<DayShape>({ routines: [] });
  const o = copy.onboarding;

  // Each step is a page in the browser's history, so Back (the button, the browser's, or a swipe) returns to the last step.
  // They're marked as this run's: after a Reset, steps left from the earlier setup count as the welcome screen.
  const [run] = useState(uid);
  // `depth`: how many steps the setup has added, so finishing can take them out (or Back on Today would only walk through them).
  const go = (n: number) => { history.pushState({ ob: n, run, depth: (history.state?.depth ?? 0) + 1 }, ''); setStep(n); };
  const finish = () => {
    const depth = history.state?.depth ?? 0;
    onFinish(name.trim(), day);
    if (depth > 0) history.go(-depth);
  };
  useEffect(() => {
    const pop = (e: PopStateEvent) => setStep(e.state?.run === run && typeof e.state.ob === 'number' ? e.state.ob : 0);
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, [run]);

  return (
    <div className="ob" key={step}>
      <div className="ob-top">
        {step > 0 && <button className="ob-back" onClick={() => history.back()}>‹ {o.back}</button>}
        <div className="stepdots">{[0, 1, 2, 3].map(i => <i key={i} className={i === step ? 'on' : ''} />)}</div>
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
        <button className="cta" onClick={() => go(3)}>{o.next}</button>
      </>}

      {step === 3 && <>
        <h1>{copy.life.routinesTitle}</h1>
        <p>{copy.life.routinesBody}</p>
        <RoutineSetup value={day} onChange={setDay} />
        <DayBar shape={day} onChange={setDay} />
        <button className="cta" onClick={finish}>{o.start}</button>
      </>}

    </div>
  );
}
