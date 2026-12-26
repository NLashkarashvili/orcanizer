// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useDismiss } from './useDismiss';

function Sheet({ name, onClose, onNext }: { name: string; onClose: () => void; onNext?: () => void }) {
  useDismiss(onClose);
  return <div role="dialog" aria-label={name}>{onNext && <button onClick={onNext}>next</button>}</div>;
}

/** One sheet that hands over to another, like the focus timer's Done opening "how long did it take". */
function Flow() {
  const [step, setStep] = useState<'first' | 'second' | 'none'>('first');
  return <>
    {step === 'first' && <Sheet name="first" onClose={() => setStep('none')} onNext={() => setStep('second')} />}
    {step === 'second' && <Sheet name="second" onClose={() => setStep('none')} />}
  </>;
}

const wait = () => act(() => new Promise(r => setTimeout(r, 30)));
afterEach(cleanup);

describe('useDismiss', () => {
  it('a sheet that opens as another closes stays open, and Back still closes it', async () => {
    render(<Flow />);
    await wait();                                              // the first sheet has its Back step
    fireEvent.click(screen.getByText('next'));                 // it closes itself and the second opens
    await wait(); await wait();
    expect(screen.getByRole('dialog', { name: 'second' })).toBeTruthy();   // the first one's step back didn't close it
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
