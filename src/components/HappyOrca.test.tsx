// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const three = vi.hoisted(() => ({ fail: () => {}, shown: 0 }));
vi.mock('./orca3d/Orca3D', async () => {
  const { useEffect } = await import('react');
  return { Orca3D: ({ onFail }: { onFail: () => void }) => { three.fail = onFail; useEffect(() => { three.shown++; }, []); return <canvas />; } };
});
import { HappyOrca } from './HappyOrca';

beforeEach(() => { vi.useFakeTimers(); three.shown = 0; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
const lose = () => act(() => three.fail());
const wait = () => act(() => { vi.advanceTimersByTime(500); });
const flat = () => document.querySelector('.ho-flat');

it('comes back in 3D after the phone takes the drawing away', () => {
  render(<HappyOrca />);
  lose();
  expect(flat()).toBeNull();
  wait();
  expect(three.shown).toBe(2);
  expect(flat()).toBeNull();
});

it('waits until the app is in front again', () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  render(<HappyOrca />);
  lose(); wait();
  expect(three.shown).toBe(1);
  hidden.mockReturnValue(false);
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(three.shown).toBe(2);
});

it('shows the drawn Orca when 3D really cannot run', () => {
  render(<HappyOrca />);
  for (let i = 0; i < 3; i++) { lose(); wait(); }
  expect(flat()).toBeNull();
  lose();
  expect(flat()).toBeTruthy();
});
