// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

/** A sheet with a second one opened on top of it. */
function Stacked() {
  const [lower, setLower] = useState(true);
  const [upper, setUpper] = useState(false);
  return <>
    {lower && <Sheet name="lower" onClose={() => setLower(false)} onNext={() => setUpper(true)} />}
    {upper && <Sheet name="upper" onClose={() => setUpper(false)} />}
    <button onClick={() => setLower(false)}>close lower</button>
    <button onClick={() => setLower(true)}>open lower</button>
    <button onClick={() => setUpper(false)}>close upper</button>
  </>;
}

/** A sheet with a handle you can swipe down. */
function Swipeable({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(onClose, panel);
  return <div ref={panel} role="dialog" aria-label="swipe" />;
}
/** A touch event for one finger (id), with the other fingers still down (jsdom has no Touch constructor). */
const touch = (el: Element, type: string, y: number, id = 0, others: { identifier: number; clientY: number }[] = []) => {
  const e = new Event(type, { bubbles: true });
  const me = { identifier: id, clientY: y };
  const list = type === 'touchend' || type === 'touchcancel' ? others : [...others, me];
  Object.assign(e, { touches: list, changedTouches: [me] });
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

  it("Forward onto a closed sheet's step steps off it again, so the next Back leaves the page", async () => {
    history.pushState({ page: 'before' }, ''); history.pushState({ page: 'here' }, '');
    render(<Stacked />);
    await wait();
    fireEvent.click(screen.getByText('close lower')); await wait();          // closed by its button
    expect(history.state).toEqual({ page: 'here' });
    await act(async () => { history.forward(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.state).toEqual({ page: 'here' });                         // not left on the closed sheet's step
    await act(async () => { history.back(); }); await wait();
    expect(history.state).toEqual({ page: 'before' });                       // one Back is enough
  });

  it("Forward onto a closed sheet's step leaves the sheet under it open, and Back closes that one", async () => {
    history.pushState({ page: 'here' }, '');
    render(<Stacked />);
    await wait();
    fireEvent.click(screen.getByText('next')); await wait();
    fireEvent.click(screen.getByText('close upper')); await wait();
    await act(async () => { history.forward(); }); await wait();
    expect(screen.getByRole('dialog', { name: 'lower' })).toBeTruthy();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.state).toEqual({ page: 'here' });
  });

  it("Back from a sheet skips the step of one under it that already closed", async () => {
    history.pushState({ page: 'here' }, '');
    render(<Stacked />);
    await wait();
    fireEvent.click(screen.getByText('next')); await wait();
    fireEvent.click(screen.getByText('close lower')); await wait();
    expect(screen.getByRole('dialog', { name: 'upper' })).toBeTruthy();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.state).toEqual({ page: 'here' });
  });

  it('a jump back past two sheets closes the top one, and the one left open still has its Back step', async () => {
    history.pushState({ page: 'here' }, '');
    render(<Stacked />);
    await wait();
    fireEvent.click(screen.getByText('next')); await wait();
    await act(async () => { history.go(-2); }); await wait();                // e.g. picked from the browser's history list
    expect(screen.queryByRole('dialog', { name: 'upper' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'lower' })).toBeTruthy();
    expect(history.state.sheet).toBeDefined();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.state).toEqual({ page: 'here' });                         // Back closed the sheet, not the page
  });

  it("a jump back onto a closed sheet's step still gives the sheet left open its Back step", async () => {
    history.pushState({ page: 'here' }, '');
    render(<Stacked />);
    await wait();
    fireEvent.click(screen.getByText('next')); await wait();
    fireEvent.click(screen.getByText('close lower')); await wait();          // its step stays, under the upper one's
    fireEvent.click(screen.getByText('open lower')); await wait();           // open again, now on top
    await act(async () => { history.go(-2); }); await wait(); await wait();
    expect(screen.queryByRole('dialog', { name: 'lower' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'upper' })).toBeTruthy();
    expect(history.state.sheet).toBeDefined();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(history.state).toEqual({ page: 'here' });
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

  it('only the finger that started the swipe counts; a second finger cancels it', () => {
    let closed = 0;
    render(<Swipeable onClose={() => closed++} />);
    const el = screen.getByRole('dialog');
    const a = { identifier: 0, clientY: 10 };
    touch(el, 'touchstart', 10, 0);
    touch(el, 'touchend', 200, 1, [a]);                                       // another finger lifting far down
    expect(closed).toBe(0);
    touch(el, 'touchend', 120, 0);                                            // the swipe's own finger: closes
    expect(closed).toBe(1);
    touch(el, 'touchstart', 10, 0);
    touch(el, 'touchstart', 15, 1, [a]);                                      // a second finger: a pinch, not a swipe
    touch(el, 'touchend', 200, 0, [{ identifier: 1, clientY: 15 }]);
    expect(closed).toBe(1);
  });

  it('a finger coming down outside the sheet cancels the swipe', () => {
    let closed = 0;
    render(<Swipeable onClose={() => closed++} />);
    const el = screen.getByRole('dialog');
    touch(el, 'touchstart', 10, 0);
    touch(document.body, 'touchstart', 400, 1, [{ identifier: 0, clientY: 10 }]);   // on the dimmed screen
    touch(document.body, 'touchend', 400, 1, [{ identifier: 0, clientY: 10 }]);
    touch(el, 'touchend', 200, 0);
    expect(closed).toBe(0);
    touch(el, 'touchstart', 10, 0); touch(el, 'touchend', 120, 0);           // one finger alone still closes
    expect(closed).toBe(1);
  });

  // Last in the file: the reloaded copies keep listening for Back.
  it("a reload with sheets open steps off their old steps, so the next Back isn't wasted", async () => {
    history.pushState({ page: 'before' }, ''); history.pushState({ page: 'here' }, '');
    history.pushState({ sheet: 1 }, ''); history.pushState({ sheet: 2 }, '');   // two sheets were open, one on the other
    vi.resetModules();
    await import('./useDismiss');
    await wait(); await wait();
    expect(history.state).toEqual({ page: 'here' });
    await act(async () => { history.back(); }); await wait();
    expect(history.state).toEqual({ page: 'before' });
  });

  it('a sheet opened right after such a reload keeps its own Back step', async () => {
    history.pushState({ page: 'here' }, ''); history.pushState({ sheet: 1 }, '');
    vi.resetModules();
    const { useDismiss: reloaded } = await import('./useDismiss');
    let closed = 0;
    function Fresh() { reloaded(() => closed++); return null; }
    render(<Fresh />);
    await wait(); await wait();
    expect(closed).toBe(0);                                                  // our own step back didn't close it
    expect(history.state.sheet).toBeGreaterThan(1);
    await act(async () => { history.back(); }); await wait();
    expect(closed).toBe(1);
    expect(history.state).toEqual({ page: 'here' });
  });

  it("Back closes a sheet opened after a reload on an old sheet's step, even if the clock was set back", async () => {
    history.pushState({ page: 'before' }, ''); history.pushState({ page: 'here' }, '');
    history.pushState({ sheet: Date.now() + 3600e3 }, '');                   // left by a sheet from when the clock was ahead
    vi.resetModules();
    const { useDismiss: reloaded } = await import('./useDismiss');
    function Fresh() {
      const [on, setOn] = useState(true);
      return on ? <Body onClose={() => setOn(false)} /> : null;
    }
    function Body({ onClose }: { onClose: () => void }) { reloaded(onClose); return <div role="dialog" />; }
    render(<Fresh />);
    await wait();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
