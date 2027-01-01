// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Help } from './Help';

afterEach(cleanup);

describe('the "?" help', () => {
  const setup = () => {
    render(<Help text="What it means" label="Your time" />);
    return screen.getByRole('button', { name: 'Your time' });
  };
  const shown = () => screen.queryByRole('tooltip') !== null;

  it('closes on the second tap, with the pointer still over it', () => {
    const q = setup();
    fireEvent.mouseEnter(q.parentElement!);
    fireEvent.click(q);
    expect(shown()).toBe(true);
    fireEvent.click(q);
    expect(shown()).toBe(false);
    fireEvent.click(q);
    expect(shown()).toBe(true);
  });

  it('closes on a tap anywhere else', () => {
    fireEvent.click(setup());
    expect(shown()).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(shown()).toBe(false);
  });
});
