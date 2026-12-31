// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AddBar } from './AddBar';
import type { Idea } from './Suggestions';

afterEach(cleanup);

const ideas: Idea[] = [
  { title: 'Work', minutes: 300, fixed: true, group: 'work', block: true },
  { title: 'Meeting', minutes: 60, fixed: false, group: 'work' },
  { title: 'Gym', minutes: 75, fixed: true, group: 'regular' },
];

function type(title: string, time = '') {
  fireEvent.change(document.getElementById('nt')!, { target: { value: title } });
  if (time) fireEvent.change(document.getElementById('ng')!, { target: { value: time } });
  fireEvent.submit(document.querySelector('form')!);
}

describe('AddBar', () => {
  it('typing a known name in full uses what Orca knows, like tapping it', () => {
    const onAdd = vi.fn();
    render(<AddBar samples={[]} ideas={ideas} onAdd={onAdd} />);
    type('work');
    expect(onAdd).toHaveBeenLastCalledWith('Work', 300, true, { block: true, work: false });
    type('Gym');
    expect(onAdd).toHaveBeenLastCalledWith('Gym', 75, true, { block: undefined, work: false });
    type('meeting');
    expect(onAdd).toHaveBeenLastCalledWith('Meeting', 60, false, { block: undefined, work: true });
  });

  it('tapping outside while adding only puts the add bar away', () => {
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    expect(document.querySelector('.add-scrim')).toBeNull();
    act(() => document.getElementById('nt')!.focus());
    expect(document.querySelector('.sugg')).toBeTruthy();
    act(() => document.getElementById('ng')!.focus());                      // on to the time: still adding
    expect(document.querySelector('.add-scrim')).toBeTruthy();
    fireEvent.click(document.querySelector('.add-scrim')!);
    expect(document.querySelector('.add-scrim')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('goes away when the phone puts the keyboard away, not when the keyboard only changes size', () => {
    const v = Object.assign(new EventTarget(), { width: 390, height: 780 });
    vi.stubGlobal('visualViewport', v);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));    // a touch screen
    vi.useFakeTimers();
    const height = (h: number) => act(() => { v.height = h; v.dispatchEvent(new Event('resize')); vi.advanceTimersByTime(1000); });
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    act(() => document.getElementById('nt')!.focus());
    height(480);                                       // the keyboard comes up
    height(440); height(480);                          // its word suggestions come and go
    expect(document.querySelector('.add-scrim')).toBeTruthy();
    height(780);                                       // Back puts it away
    expect(document.querySelector('.add-scrim')).toBeNull();
    expect(document.activeElement).toBe(document.body);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('stays while the keyboard is still coming up, even if the phone first makes room for it twice', () => {
    const v = Object.assign(new EventTarget(), { width: 390, height: 780 });
    vi.stubGlobal('visualViewport', v);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.useFakeTimers();
    const height = (h: number) => act(() => { v.height = h; v.dispatchEvent(new Event('resize')); vi.advanceTimersByTime(50); });
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    act(() => document.getElementById('nt')!.focus());
    height(480); height(180); height(480);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(document.activeElement).toBe(document.getElementById('nt'));
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('goes away when the keyboard is put away again before it has settled', () => {
    const v = Object.assign(new EventTarget(), { width: 390, height: 780 });
    vi.stubGlobal('visualViewport', v);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.useFakeTimers();
    const height = (h: number, wait: number) => act(() => { v.height = h; v.dispatchEvent(new Event('resize')); vi.advanceTimersByTime(wait); });
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    act(() => document.getElementById('nt')!.focus());
    height(480, 200); height(780, 1000);
    expect(document.querySelector('.add-scrim')).toBeNull();
    expect(document.activeElement).toBe(document.body);
    // Left and tapped again while the keyboard is still up: a short dip isn't the keyboard going away.
    act(() => document.getElementById('nt')!.focus());
    height(480, 1000);
    act(() => document.getElementById('nt')!.blur());
    act(() => document.getElementById('nt')!.focus());
    height(180, 50); height(480, 1000);
    expect(document.activeElement).toBe(document.getElementById('nt'));
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('in the Android app, goes up with the keyboard and away with it', () => {
    vi.useFakeTimers();
    const moves = (open: boolean, up: number, wasUp = !open) => act(() => { window.dispatchEvent(Object.assign(new Event('keyboardmoves'), { open, wasUp, up, ms: 285 })); });
    const root = document.documentElement;
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    moves(true, 300);                                  // another field's keyboard: not ours
    expect(root.classList.contains('kb-rising')).toBe(false);
    act(() => document.getElementById('nt')!.focus());
    moves(true, 300);
    expect(root.classList.contains('kb-rising')).toBe(true);
    expect(root.style.getPropertyValue('--kb-up')).toBe('-300px');
    act(() => { window.dispatchEvent(new Event('resize')); });   // the page made room: already in place
    expect(root.classList.contains('kb-rising')).toBe(false);
    expect(document.activeElement).toBe(document.getElementById('nt'));
    moves(true, 40);
    act(() => { vi.advanceTimersByTime(2000); });      // never made room: the bar doesn't stay in the air
    expect(root.classList.contains('kb-rising')).toBe(false);
    moves(true, 300); moves(false, 0, false);          // called off while coming up: back down, still typing
    expect(root.classList.contains('kb-rising')).toBe(false);
    expect(document.activeElement).toBe(document.getElementById('nt'));
    moves(false, 0);                                   // away: at once, without waiting
    expect(document.querySelector('.add-scrim')).toBeNull();
    expect(document.activeElement).toBe(document.body);
    vi.useRealTimers();
  });

  it('stays when a window on a computer is made taller', () => {
    const v = Object.assign(new EventTarget(), { width: 1200, height: 780 });
    vi.stubGlobal('visualViewport', v);
    const height = (h: number) => act(() => { v.height = h; v.dispatchEvent(new Event('resize')); });
    render(<AddBar samples={[]} ideas={ideas} onAdd={vi.fn()} />);
    act(() => document.getElementById('nt')!.focus());
    height(1000);
    expect(document.querySelector('.sugg')).toBeTruthy();
    act(() => document.getElementById('nt')!.blur());
    vi.stubGlobal('matchMedia', () => ({ matches: false }));   // a mouse, not a finger
    act(() => document.getElementById('nt')!.focus());
    height(600); height(1000);
    expect(document.activeElement).toBe(document.getElementById('nt'));
    vi.unstubAllGlobals();
  });

  it('a typed time wins, and new names are added as typed', () => {
    const onAdd = vi.fn();
    render(<AddBar samples={[]} ideas={ideas} onAdd={onAdd} />);
    type('Work', '4h');
    expect(onAdd).toHaveBeenLastCalledWith('Work', 240, true, { block: true, work: false });
    type('Paint');
    expect(onAdd).toHaveBeenLastCalledWith('Paint', null);
  });
});
