import { useState } from 'react';
import { Orca } from '../components/Orca';
import { copy } from '../copy/en';

/** Three short steps: hello, a name, and what discovery week means. */
export function Onboarding({ onFinish }: { onFinish: (name: string) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const o = copy.onboarding;

  return (
    <div className="ob">
      <div className="stepdots">{[0, 1, 2].map(i => <i key={i} className={i === step ? 'on' : ''} />)}</div>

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
        <div className="big">🔍</div>
        <h1>{o.discoveryTitle}</h1>
        {o.discoveryPoints.map(([emoji, text]) => <div key={emoji} className="li"><span className="e">{emoji}</span><span>{text}</span></div>)}
        <br />
        <button className="cta" onClick={() => onFinish(name.trim())}>{o.start}</button>
      </>}
    </div>
  );
}
