// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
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

  it('a typed time wins, and new names are added as typed', () => {
    const onAdd = vi.fn();
    render(<AddBar samples={[]} ideas={ideas} onAdd={onAdd} />);
    type('Work', '4h');
    expect(onAdd).toHaveBeenLastCalledWith('Work', 240, true, { block: true, work: false });
    type('Paint');
    expect(onAdd).toHaveBeenLastCalledWith('Paint', null);
  });
});
