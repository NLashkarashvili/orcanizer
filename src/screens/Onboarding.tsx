import { useState } from 'react';
import { Orca } from '../components/Orca';
import { copy } from '../copy/en';
import { DayBar, RoutineSetup, WeekdaySetup } from '../components/LifePicker';
import type { DayShape } from '../insights/life';

/** Five short steps: hello, a name, what fills the weekdays, regular things, and what discovery week means. */
export function Onboarding({ onFinish }: { onFinish: (name: string, day: DayShape) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [day, setDay] = useState<DayShape>({ routines: [] });
  const o = copy.onboarding;

  return (
    <div className="ob">
      <div className="stepdots">{[0, 1, 2, 3, 4].map(i => <i key={i} className={i === step ? 'on' : ''} />)}</div>

      {step === 0 && <>
        <div className="big"><Orca size={170} look="crown" pose="rest" /></div>
        <h1>{o.hiTitle}</h1>
        <p>{o.hiBody}</p>
        <button className="cta" onClick={() => setStep(1)}>{o.begin}</button>
      </>}

      {step === 1 && <>
        <h1>{o.nameTitle}</h1>
        <p>{o.nameBody}</p>
        <input autoFocus value={name} placeholder={o.namePlaceholder} autoComplete="given-name"
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && name.trim()) setStep(2); }} />
        <button className="cta" disabled={!name.trim()} onClick={() => setStep(2)}>{o.next}</button>
      </>}

      {step === 2 && <>
        <h1>{copy.life.title}</h1>
        <p>{copy.life.body}</p>
        <WeekdaySetup value={day} onChange={setDay} />
        <DayBar shape={day} />
        <button className="cta" onClick={() => setStep(3)}>{day.work || day.study ? o.next : copy.life.none}</button>
      </>}

      {step === 3 && <>
        <h1>{copy.life.routinesTitle}</h1>
        <p>{copy.life.routinesBody}</p>
        <RoutineSetup value={day} onChange={setDay} />
        <DayBar shape={day} />
        <button className="cta" onClick={() => setStep(4)}>{day.routines.length ? o.next : copy.life.none}</button>
      </>}

      {step === 4 && <>
        <div className="big">🔍</div>
        <h1>{o.discoveryTitle}</h1>
        {o.discoveryPoints.map(([emoji, text]) => <div key={emoji} className="li"><span className="e">{emoji}</span><span>{text}</span></div>)}
        <br />
        <button className="cta" onClick={() => onFinish(name.trim(), day)}>{o.start}</button>
      </>}
    </div>
  );
}
