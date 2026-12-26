// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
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

/** A sheet with a handle you can swipe down. */
function Swipeable({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(onClose, panel);
  return <div ref={panel} role="dialog" aria-label="swipe" />;
}
/** A touch event with the given finger positions (jsdom has no Touch constructor). */
const touch = (el: Element, type: string, y: number) => {
  const e = new Event(type, { bubbles: true });
  const list = type === 'touchend' || type === 'touchcancel' ? [] : [{ clientY: y }];
  Object.assign(e, { touches: list, changedTouches: [{ clientY: y }] });
  el.dispatchEvent(e);
};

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

  it('a swipe down counts where the finger lifts, not the last move', () => {
    let closed = 0;
    render(<Swipeable onClose={() => closed++} />);
    const el = screen.getByRole('dialog');
    touch(el, 'touchstart', 10); touch(el, 'touchmove', 30); touch(el, 'touchend', 120);   // moved 20px, lifted 110px down
    expect(closed).toBe(1);
    touch(el, 'touchstart', 10); touch(el, 'touchmove', 30); touch(el, 'touchend', 40);    // a short pull: stays open
    expect(closed).toBe(1);
  });

  it('a touch the phone cancels never closes the sheet, however far it was pulled', () => {
    let closed = 0;
    render(<Swipeable onClose={() => closed++} />);
    const el = screen.getByRole('dialog');
    touch(el, 'touchstart', 10); touch(el, 'touchmove', 300); touch(el, 'touchcancel', 300);
    expect(closed).toBe(0);
    expect((el as HTMLElement).style.transform).toBe('');                    // and it's back in place
  });
});
