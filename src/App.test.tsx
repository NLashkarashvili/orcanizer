// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function renderApp(search = '') {
  window.history.replaceState(null, '', `/${search}`);
  vi.resetModules();   // DEMO is read once at import time
  const { default: App } = await import('./App');
  return render(<App />);
}

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('App', () => {
  it('walks through onboarding to Today', async () => {
    await renderApp();
    fireEvent.click(screen.getByText("Let's Get You Orcanized"));
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Nila' } });
    fireEvent.click(screen.getByText('Continue'));
    expect(screen.getByText('What fills your weekdays?')).toBeTruthy();
    fireEvent.click(screen.getByText('Uni or college'));
    fireEvent.click(screen.getByText('Part-time job'));
    fireEvent.click(screen.getByText('Continue'));
    expect(screen.getByText('Anything you do regularly?')).toBeTruthy();
    const own = () => document.querySelector('.db-tiles button.on b')!.textContent, plans = () => document.querySelector('.db-plans b')!.textContent, rest = () => document.querySelector('.db-restful b')!.textContent;
    expect([own(), plans(), rest()]).toEqual(['4h', '2h 30m', '1h 30m']);      // a weekday's own time, split 60/40
    fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } }); // dragged all the way: some time for plans always stays
    expect(plans()).toBe('1h 15m');
    fireEvent.change(screen.getByRole('slider'), { target: { value: '60' } });
    fireEvent.click(screen.getByText('Tap to change'));                       // what's set aside opens, and any part can be changed
    fireEvent.click(screen.getByLabelText('Meals & getting ready −'));
    fireEvent.click(screen.getByLabelText('Meals & getting ready −'));
    expect(screen.getByLabelText('Meals & getting ready: 2h')).toBeTruthy();
    expect(own()).toBe('4h 30m');
    fireEvent.click(screen.getByText('on a weekend day'));                    // the other day: no work in it
    expect(screen.queryByLabelText('Work −')).toBeNull();
    fireEvent.click(screen.getByText('on a weekday'));
    expect(screen.getByLabelText('Work −')).toBeTruthy();
    fireEvent.click(screen.getByText('Gym'));
    fireEvent.click(screen.getByText('Start Orcanizing'));
    expect(screen.getByText(/Nila/)).toBeTruthy();
    expect(screen.getByText(/Discovery Week/)).toBeTruthy();
    expect(screen.queryByText('Goals')).toBeNull();   // Goals is resting for now (?goals shows it)
    expect(document.querySelectorAll('.task').length).toBe(0);
    fireEvent.focus(screen.getByPlaceholderText("What's on your mind?"));
    expect(screen.getByText('Suggested')).toBeTruthy();   // suggestions come up in the add bar; nothing is added for you
    fireEvent.click(screen.getByText('Chores'));
    expect(screen.getByText('Laundry')).toBeTruthy();
    fireEvent.click(screen.getByText('Laundry'));
    expect(screen.getByText('Laundry').closest('.task')).toBeTruthy();   // one tap brings it into today
  });

  it('a reset in another tab is taken here too, and never written back over', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day,
      tasks: [{ id: 't', title: 'Essay', guess: 60, ts: 1, created: day, done: false, actual: 0, startedAt: null, starDate: null }] }));
    await renderApp();
    expect(screen.getByText('Essay')).toBeTruthy();
    localStorage.removeItem('orcanizer-v2');   // the other tab resets…
    await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: 'orcanizer-v2' })); });
    expect(screen.getByText("Let's Get You Orcanized")).toBeTruthy();   // …this tab starts fresh too
    expect(localStorage.getItem('orcanizer-v2')).toBeNull();   // and it writes nothing back: the other tab's data stands as it is
  });

  it('a change made right as another tab\'s data arrives is still saved', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day }));
    await renderApp();
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'orcanizer-v2' }));
      fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Essay' } });
      fireEvent.click(screen.getByLabelText('Add'));
    });
    expect(localStorage.getItem('orcanizer-v2')).toContain('Essay');
  });

  it('shows Work as a block with the meeting inside it', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    const task = (id: string, title: string, guess: number, extra = {}) => ({ id, title, guess, ts: 1, created: day, done: false, actual: 0, startedAt: null, starDate: null, ...extra });
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day,
      tasks: [task('w', 'Work', 300, { fixed: true }), task('m', 'Meeting', 60)] }));   // saved before blocks existed
    await renderApp();
    const block = document.querySelector('.blockwrap')!;
    expect(block.textContent).toContain('Work');
    expect(block.querySelector('.kids')!.textContent).toContain('Meeting');
  });

  it('logs something already done in one go', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Groceries' } });
    fireEvent.click(screen.getByRole('button', { name: /Already done/ }));
    fireEvent.change(screen.getByPlaceholderText('took?'), { target: { value: '1h 10m' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log as done' }));
    expect(document.querySelectorAll('.task').length).toBe(0);   // straight to done, not on the list
    expect(screen.getByText('Groceries')).toBeTruthy();
  });

  it('adds a task and asks how long it took when ticked off', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Write report' } });
    fireEvent.change(screen.getByPlaceholderText('time?'), { target: { value: '40' } });
    fireEvent.submit(screen.getByPlaceholderText("What's on your mind?").closest('form')!);
    expect(screen.getByText('Write report')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Mark done'));
    fireEvent.click(screen.getByRole('button', { name: /Morning/ }));   // optional: which time block it was done in
    act(() => { fireEvent.click(screen.getByText(/^It took/)); });
    expect(screen.getByText('✓ Done today · 1')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('orcanizer-v2')!).tasks[0].workedHour).toBe(9);
  });

  it('takes an exact typed time, like 1h 5m, for a planned task and when ticking off', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Lunch' } });
    fireEvent.change(screen.getByPlaceholderText('time?'), { target: { value: '1h 5m' } });
    fireEvent.submit(screen.getByPlaceholderText("What's on your mind?").closest('form')!);
    const saved = () => JSON.parse(localStorage.getItem('orcanizer-v2')!).tasks[0];
    expect(saved().guess).toBe(65);
    fireEvent.click(screen.getByLabelText('Mark done'));
    fireEvent.change(screen.getByLabelText(/How long it took, like/), { target: { value: '1h 5m' } });
    act(() => { fireEvent.click(screen.getByText('It took 1h 5m')); });
    expect(saved().done).toBe(true);
    expect(saved().actual).toBe(65);
  });

  it('shows the demo week with Orca, the review, and goals', async () => {
    await renderApp('?demo&goals&weekshow');
    expect(screen.getByText(/Take a look at how it went/)).toBeTruthy();
    expect(screen.queryByText('things finished')).toBeNull();   // just a celebration, no numbers
    fireEvent.click(screen.getByText('See your week'));
    expect(screen.getByText("Here's your week, orcanized.")).toBeTruthy();
    expect(screen.getByText(/Felt best on/)).toBeTruthy();
    expect(screen.queryByText('Your week in short')).toBeNull();             // its patterns are in Orca Thinks now
    fireEvent.click(screen.getByText('Orca Thinks…'));
    expect(screen.getByText(/natural pace/)).toBeTruthy();
    expect(screen.getByText(/^(How's your week going|How was your week)\?$/)).toBeTruthy();
    fireEvent.click(screen.getByText('Goals'));
    expect(screen.getByText('Make a short film')).toBeTruthy();
    expect(screen.getByText('on Today ☀️')).toBeTruthy();
  });

  it('ends a goal with a quest-complete scene after its last step', async () => {
    await renderApp('?demo&goals&weekshow');
    fireEvent.click(screen.getByText('See your week'));
    fireEvent.click(screen.getByText('Goals'));
    const card = screen.getByText('Make a short film').closest('.goal')!;
    const open = () => [...card.querySelectorAll('.step:not(.done) .scheck')] as HTMLElement[];
    while (open().length > 1) fireEvent.click(open()[0]);
    expect(screen.queryByText('Quest complete ✨')).toBeNull();
    fireEvent.click(open()[0]);
    expect(screen.getByText('Quest complete ✨')).toBeTruthy();
    fireEvent.click(screen.getByText('Back to the sea 🌊'));
    expect(screen.queryByText('Quest complete ✨')).toBeNull();
  });

  it('a finished week passes quietly: no popup and no animation, just the week itself', async () => {
    const { addDays, mondayOf, today } = await import('./lib/dates');
    const lastMon = addDays(mondayOf(today()), -7);
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: addDays(lastMon, -7), weeksByMonday: true }));
    await renderApp();
    expect(document.querySelector('#sheet')).toBeNull();
    expect(document.querySelector('.app')!.hasAttribute('inert')).toBe(false);
    fireEvent.click(screen.getByText('Your Week'));
    expect(document.querySelector('.orcanizing')).toBeNull();
    fireEvent.click(screen.getByText('Week'));
    fireEvent.click(screen.getByLabelText('Week before'));
    expect(screen.getByText('Last week')).toBeTruthy();
    expect(document.querySelector('.orcanizing')).toBeNull();
  });

  it('celebrates every finished week, once', async () => {
    const { addDays, mondayOf, today } = await import('./lib/dates');
    const lastMon = addDays(mondayOf(today()), -7);
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: addDays(lastMon, -7), revealSeen: true,
      celebratedMonday: addDays(lastMon, -7), weeksByMonday: true }));   // the week before was celebrated; last week (Mon–Sun) not yet
    await renderApp('?weekshow');
    expect(screen.getByText('Another week done, Nila!')).toBeTruthy();
    fireEvent.click(screen.getByText('See your week'));
    expect(screen.getByText('Last week')).toBeTruthy();                       // opens on the week it celebrated
    fireEvent.click(screen.getByText('Today'));
    expect(screen.queryByText('Another week done, Nila!')).toBeNull();
  });

  it('steps through weeks, Monday to Sunday, like days', async () => {
    const { addDays, mondayOf, today } = await import('./lib/dates');
    const thisMon = mondayOf(today());
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: addDays(thisMon, -14), revealSeen: true,
      celebratedMonday: addDays(thisMon, -7), orcanizedMonday: addDays(thisMon, -7), weeksByMonday: true }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Week'));
    fireEvent.click(screen.getByText('Week'));
    expect(screen.getByText('This week')).toBeTruthy();
    expect(screen.getByLabelText('Week after').hasAttribute('disabled')).toBe(true);   // nothing after this week
    expect(document.querySelectorAll('.strip .col').length).toBe(7);                     // Monday to Sunday
    fireEvent.click(screen.getByLabelText('Week before'));
    expect(screen.getByText('Last week')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Week before'));
    expect(screen.getByLabelText('Week before').hasAttribute('disabled')).toBe(true);  // back to the week you started
    fireEvent.click(screen.getByLabelText('Week after'));
    fireEvent.click(screen.getByLabelText('Week after'));
    expect(screen.getByText('This week')).toBeTruthy();
  });

  it('opens Orca for a quick, optional note', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /Your Orca/ }));       // its own tab, from anywhere
    fireEvent.click(screen.getByText('Tell Orca What You Think'));            // the note is a row there
    fireEvent.click(screen.getByText('Loving It'));
    fireEvent.click(screen.getByText('Save'));
    expect(screen.getByText(/Orca saved your note/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('orcanizer-v2')!).feedback[0].reaction).toBe('love');
    expect(document.querySelector('.yo')).toBeTruthy();
    expect(screen.getByText("How's your Orca doing?")).toBeTruthy();
    expect(document.querySelector('.yo-tank .tank.sleepy')).toBeTruthy();   // nothing planned yet: Orca dozes
    fireEvent.click(screen.getByRole('tab', { name: 'This Week' }));
    expect(screen.getByText('I might take a nap…')).toBeTruthy();
  });

  it('asks before resetting, in a popup that cancels without clearing anything', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /Your Orca/ }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    fireEvent.click(screen.getByText('Reset Orcanizer'));
    const ask = screen.getByRole('alertdialog');
    expect(ask.closest('#sheet')).toBeTruthy();                                // over the screen, not inside the page
    expect(ask.textContent).toContain('Reset everything?');
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(JSON.parse(localStorage.getItem('orcanizer-v2')!).profile.name).toBe('Nila');   // nothing cleared
  });

  it("leaves Your days with the phone's Back or the close button, staying on Your Orca", async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    const wait = () => act(() => new Promise(r => setTimeout(r, 30)));
    fireEvent.click(screen.getByRole('button', { name: /Your Orca/ }));
    fireEvent.click(screen.getByText('Your Days'));
    await wait();                                                              // the sheet adds its Back step
    expect(screen.getByRole('dialog', { name: 'Your days' })).toBeTruthy();
    await act(async () => { history.back(); }); await wait();
    expect(screen.queryByRole('dialog', { name: 'Your days' })).toBeNull();
    expect(document.querySelector('.yo')).toBeTruthy();                       // still on Your Orca
    history.pushState({ page: 'before' }, ''); history.pushState({ page: 'here' }, '');
    fireEvent.click(screen.getByText('Your Days'));
    await wait();
    fireEvent.click(screen.getByLabelText('Close without saving'));
    await wait();
    expect(screen.queryByRole('dialog', { name: 'Your days' })).toBeNull();
    expect(history.state).toEqual({ page: 'here' });
    await act(async () => { history.back(); }); await wait();
    expect(history.state).toEqual({ page: 'before' });                        // its Back step is gone, not just blanked
  });

  it('Esc while typing an exact time in Your days drops only what was typed; the next Esc closes the sheet', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila', day: { work: { kind: 'fulltime', hours: 480, commute: 60 }, routines: [] } }, startDate: day }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Orca'));
    fireEvent.click(screen.getByText('Your Days'));
    fireEvent.click(document.querySelector('.daysheet .st-v')!);
    fireEvent.keyDown(document.querySelector('.daysheet .st-in')!, { key: 'Escape' });
    expect(document.querySelector('.st-in')).toBeNull();
    expect(document.querySelector('.daysheet')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('.daysheet')).toBeNull();
  });

  it("keeps the screen behind a sheet out of the keyboard's reach while it's open", async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Orca'));
    const behind = document.querySelector('.app')!;
    expect(behind.hasAttribute('inert')).toBe(false);
    fireEvent.click(screen.getByText('Your Days'));
    expect(behind.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('.daysheet')!.closest('[inert]')).toBeNull();   // the sheet itself still works
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(behind.hasAttribute('inert')).toBe(false);
  });

  it('moves the keyboard into a sheet when it opens, and back to the button that opened it when it closes', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day,
      tasks: [{ id: 't', title: 'Essay', guess: 60, ts: 1, created: day, done: false, actual: 0, startedAt: null, starDate: null }] }));
    await renderApp();
    const start = document.querySelector('.icon.play') as HTMLElement;
    start.focus(); fireEvent.click(start);
    expect(document.activeElement).toBe(document.querySelector('.focus'));   // the timer
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.activeElement).toBe(start);
    fireEvent.click(screen.getByText('Your Orca'));
    const opener = screen.getByText('Your Days').closest('button')!;
    opener.focus(); fireEvent.click(opener);
    expect(document.activeElement).toBe(document.querySelector('.daysheet'));
    fireEvent.click(screen.getByLabelText('Close without saving'));
    expect(document.activeElement).toBe(opener);
  });

  it('setting up leaves no steps behind, so Back on Today leaves the app', async () => {
    const wait = () => act(() => new Promise(r => setTimeout(r, 40)));
    await renderApp();
    history.pushState({ here: 1 }, '');                                        // where the setup starts from
    fireEvent.click(screen.getByText("Let's Get You Orcanized"));
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Nila' } });
    fireEvent.click(screen.getByText('Continue'));
    await act(async () => { history.back(); }); await wait();                  // a step back and on again
    fireEvent.click(screen.getByText('Continue'));
    fireEvent.click(screen.getByText('Continue'));
    fireEvent.click(screen.getByText('Start Orcanizing'));
    await wait();
    expect(history.state).toEqual({ here: 1 });
    expect(screen.getByText(/Discovery Week/)).toBeTruthy();
  });

  it('Reset starts at the welcome screen, not on a step of the setup done earlier in this tab', async () => {
    const wait = () => act(() => new Promise(r => setTimeout(r, 40)));
    await renderApp();
    const start = () => screen.queryByText("Let's Get You Orcanized");
    fireEvent.click(start()!);
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Nila' } });
    fireEvent.click(screen.getByText('Continue'));
    fireEvent.click(screen.getByText('Continue'));
    fireEvent.click(screen.getByText('Start Orcanizing'));
    fireEvent.click(screen.getByText('Your Orca'));
    fireEvent.click(screen.getByText('Reset Orcanizer'));
    await wait();                                                              // the popup adds its Back step
    fireEvent.click(document.querySelector('.yo-danger')!);
    await wait();                                                              // and takes it out again
    expect(start()).toBeTruthy();
    fireEvent.click(start()!);
    await act(async () => { history.back(); }); await wait();
    expect(start()).toBeTruthy();                                              // Back from the name goes to the welcome too
  });

  it('goes back to weeks before you started too, as far as days can be filled in', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA'), weeksByMonday: true }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Week'));
    fireEvent.click(screen.getByText('Week'));
    fireEvent.click(screen.getByLabelText('Week before'));
    expect(screen.getByText('Last week')).toBeTruthy();
    expect(screen.getByText('Nothing here yet')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Week before'));
    expect(screen.getByLabelText('Week before').hasAttribute('disabled')).toBe(true);  // two weeks, like days
    fireEvent.click(document.querySelectorAll('.strip .col')[6]);                        // a day there opens, ready to fill in
    fireEvent.click(screen.getByText('See this day ›'));
    expect(screen.getByPlaceholderText('What did you do?')).toBeTruthy();
  });

  it("Orca's 'This Week' starts on Monday, like Your Week: last Sunday's work isn't in it", async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T09:00') });   // a Monday
    try {
      localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: '2026-12-27', weeksByMonday: true,
        tasks: [], days: { '2026-12-27': { added: 1, done: 1, worked: 700 } } }));
      await renderApp();
      fireEvent.click(screen.getByText('Your Orca'));
      expect(screen.getByText('I might take a nap…')).toBeTruthy();
      fireEvent.click(screen.getByRole('tab', { name: 'This Week' }));
      expect(screen.getByText('I might take a nap…')).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });

  it('is dark until you pick light, and remembers it', async () => {
    const { showLook } = await import('./lib/look');
    showLook();
    expect(document.documentElement.dataset.look).toBe('dark');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Orca'));
    fireEvent.click(screen.getByRole('button', { name: /Colours/ }));
    expect(document.documentElement.dataset.look).toBe('light');
    expect(localStorage.getItem('orcanizer-look')).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: /Colours/ }));
    expect(document.documentElement.dataset.look).toBe('dark');
  });

  it("keeps the look you picked when the device won't save it", async () => {
    const { getLook, setLook } = await import('./lib/look');
    const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    setLook('light');
    save.mockRestore();
    expect(getLook()).toBe('light');
    setLook('dark');
    expect(getLook()).toBe('dark');
  });

  it('tapping Orca at the top of Today opens Your Orca', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Open your Orca' }));
    expect(document.querySelector('.yo')).toBeTruthy();
  });

  it('shows the week in one card: tapping an activity shows its days in the chart', async () => {
    await renderApp('?demo&weekshow');
    fireEvent.click(screen.getByText('See your week'));
    fireEvent.click(screen.getByRole('tab', { name: 'Week' }));
    const card = document.querySelector('.weekcard')!;
    expect(card.querySelector('.breakdown.inweek')).toBeTruthy();          // where the time went, inside the same card
    expect(screen.queryByText('Time spent')).toBeNull();                    // no repeated total
    expect(screen.getByRole('button', { name: /Everything/ }).getAttribute('aria-pressed')).toBe('true');
    const row = card.querySelector('.bd-row') as HTMLButtonElement;
    const name = row.querySelector('.bd-label')!.textContent!.split('·')[0].trim();
    fireEvent.click(row);
    expect(card.querySelector('.sc-head b')!.textContent).toContain(name.replace(/^\S+\s/, ''));
    fireEvent.click(screen.getByRole('button', { name: /Everything/ }));
    expect(card.querySelector('.sc-head')).toBeNull();                        // everything: no heading needed
    // the biggest four first, the small ones behind 'more'
    const more = card.querySelector('.bd-more') as HTMLButtonElement | null;
    if (more) { const before = card.querySelectorAll('.bd-item').length; fireEvent.click(more); expect(card.querySelectorAll('.bd-item').length).toBeGreaterThan(before); }
    expect(card.querySelectorAll('.bar .bover').length).toBeGreaterThan(0);   // overtime in coral on the bars
  });

  it("keeps Orca's suggestions behind 'Orca Thinks' until tapped, and closes them from the heading", async () => {
    await renderApp('?demo&weekshow');
    fireEvent.click(screen.getByText('See your week'));
    fireEvent.click(screen.getByRole('tab', { name: 'Week' }));
    expect(document.querySelector('.ot-list')).toBeNull();
    fireEvent.click(screen.getByText('Orca Thinks…'));
    expect(screen.getByText('Orca Found…')).toBeTruthy();
    expect(document.querySelectorAll('.ot-list li').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('Orca Found…'));   // tapping the heading closes it
    expect(document.querySelector('.ot-list')).toBeNull();
  });

  it('has a Logbook tab: this month first, one activity if you like, Orca the analyst, and what was finished', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T09:00') });   // late in a month: on the 1st, the demo week is all last month
    await renderApp('?demo&weekshow');
    fireEvent.click(screen.getByText('See your week'));
    expect(screen.queryByRole('tab', { name: 'Month' })).toBeNull();
    fireEvent.click(screen.getByText('Logbook'));
    const month = new Date().toLocaleDateString(undefined, { month: 'long' });
    expect(screen.getByText(month)).toBeTruthy();                           // this month first
    expect((screen.getByLabelText('Later month') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Earlier month'));
    expect((screen.getByLabelText('Later month') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByLabelText('Later month'));
    expect(screen.queryByText('When things got done')).toBeNull();           // Orca Thinks already says when
    fireEvent.click(screen.getByLabelText('Pick dates'));                   // a small calendar: first day, then last
    expect(screen.getByText('Type the dates, or tap a day to start from')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('From'), { target: { value: `${new Date().getFullYear() - 1}-03-04` } });   // typed: any year
    expect(screen.getByText(new Date(new Date().getFullYear() - 1, 2, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))).toBeTruthy();
    const days = [...document.querySelectorAll('.rp-grid button:not(:disabled)')] as HTMLButtonElement[];
    fireEvent.click(days[0]); expect(screen.getByText('Now tap the last day')).toBeTruthy();
    fireEvent.click(days[1]);
    fireEvent.click(screen.getByText(/^Show /));
    expect(document.querySelector('.rp')).toBeNull();
    expect(screen.getByLabelText('Back to months')).toBeTruthy();
    fireEvent.click(screen.getByText('Dates'));
    fireEvent.click(screen.getByText('This year'));                         // quick pick for a long look back
    expect(document.querySelector('.rp')).toBeNull();
    fireEvent.click(screen.getByLabelText('Back to months'));
    expect(screen.getByText(month)).toBeTruthy();
    expect(screen.queryByText('focused')).toBeNull();                       // no 'things finished / focused' numbers
    expect(screen.queryByText('Finished')).toBeNull();                      // no finished list: the time is the story
    expect(screen.queryByLabelText('Which activity')).toBeNull();            // no dropdown: tap an activity instead
    const row = document.querySelector('.breakdown.slim .bd-row') as HTMLButtonElement;
    fireEvent.click(row);
    expect(document.querySelector('.breakdown.slim .bd-item.sel')).toBeTruthy();
    fireEvent.click(screen.getByText('Everything'));
    expect(document.querySelector('.breakdown.slim .bd-item.sel')).toBeNull();
    expect(document.querySelectorAll('.tabs button').length).toBe(4);       // Today · Your Week · Logbook · Your Orca
  });

  it('orcanizes the week once, then shows the report straight away', async () => {
    await renderApp('?demo&weekshow');
    fireEvent.click(screen.getByText('See your week'));
    expect(screen.getByText('Orcanizing your week…')).toBeTruthy();
    await act(async () => { await new Promise(r => setTimeout(r, 2800)); });
    expect(screen.queryByText('Orcanizing your week…')).toBeNull();
    fireEvent.click(screen.getByText('Today'));
    fireEvent.click(screen.getByText('Your Week'));
    expect(screen.queryByText('Orcanizing your week…')).toBeNull();
  });

  it('undoes a finished task only after tapping Undo, so a stray tap does nothing', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Groceries' } });
    fireEvent.click(screen.getByRole('button', { name: /Already done/ }));
    fireEvent.change(screen.getByPlaceholderText('took?'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log as done' }));
    fireEvent.click(screen.getByText('Groceries'));   // a tap only offers Undo
    expect(document.querySelectorAll('.task').length).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelectorAll('.task').length).toBe(1);   // back on the list
    expect(document.querySelector('.doneitem')?.textContent ?? '').not.toContain('Remove');   // a done task only offers Undo
    // a task still on the list: × asks 'Remove?'; a click elsewhere cancels, a second tap removes
    fireEvent.click(document.querySelector('.deltog')!);
    expect(screen.getByRole('button', { name: 'Remove?' })).toBeTruthy();
    fireEvent.pointerDown(document.body);                                   // a click anywhere else: never mind
    expect(screen.queryByRole('button', { name: 'Remove?' })).toBeNull();
    fireEvent.click(document.querySelector('.deltog')!);
    fireEvent.click(screen.getByRole('button', { name: 'Remove?' }));
    expect(document.querySelectorAll('.task').length).toBe(0);
  });

  it('points out a timer left running for hours, and asks about that task when stopping it', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day,
      tasks: [{ id: 'a', title: 'Work', guess: 300, ts: 1, created: day, done: false, actual: 0, startedAt: Date.now() - 10 * 3600e3, starDate: null }] }));
    await renderApp();
    expect(screen.getByText(/timer is still on/)).toBeTruthy();
    expect(screen.getByText(/^4h done/)).toBeTruthy();   // a forgotten timer stops adding up
    fireEvent.click(screen.getByRole('button', { name: 'Stop it' }));
    expect(screen.getByText(/The timer ran 10h/)).toBeTruthy();
  });

  it('puts back time from an Orca-mode task that used to go missing from the day', async () => {
    const day = new Date().toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: day,
      tasks: [{ id: 'a', title: 'Shower', guess: 20, ts: 1, created: day, done: true, doneDate: day, actual: 65, answered: 65, orca: true, fixed: true, startedAt: null, starDate: null }],
      days: { [day]: { worked: 0, done: 1, fixed: 0 } } }));
    await renderApp();
    expect(screen.getByText(/^1h 5m done/)).toBeTruthy();
  });

  it('steps back to an earlier day in Your Day', async () => {
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const y = yesterday.toLocaleDateString('en-CA');
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: y,
      tasks: [{ id: 'a', title: 'Groceries', guess: 30, ts: 1, created: y, done: true, doneDate: y, actual: 40, startedAt: null, starDate: null }],
      days: { [y]: { worked: 40, done: 1 } } }));
    await renderApp();
    fireEvent.click(screen.getByText('Your Week'));
    const shown = () => document.querySelector('.daynav span')!.textContent;
    expect(shown()).toBe('Today');
    expect(screen.getByText(/Nothing finished yet today/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Day before' }));
    expect(shown()).not.toBe('Today');
    expect(screen.getAllByText('40m').length).toBeGreaterThan(0);   // yesterday's time spent
    // fill in something else done yesterday
    fireEvent.click(screen.getByRole('button', { name: 'Add something you did' }));   // a small ＋ first
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));                  // × folds it away again
    expect(screen.queryByPlaceholderText('Add something else you did…')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add something you did' }));
    fireEvent.change(screen.getByPlaceholderText('Add something else you did…'), { target: { value: 'Laundry' } });
    fireEvent.change(screen.getByLabelText(/How long it took, like 45/), { target: { value: '1h 5m' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add something you did' }));
    const saved = JSON.parse(localStorage.getItem('orcanizer-v2')!);
    expect(saved.days[y].worked).toBe(105);
    expect(saved.tasks.find((t: { title: string }) => t.title === 'Laundry').doneDate).toBe(y);
    // and take it back
    fireEvent.click(screen.getByText('Laundry'));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(JSON.parse(localStorage.getItem('orcanizer-v2')!).days[y].worked).toBe(40);
  });

  it('opens the report on today, with the week a tap away', async () => {
    localStorage.setItem('orcanizer-v2', JSON.stringify({ profile: { name: 'Nila' }, startDate: new Date().toLocaleDateString('en-CA') }));
    await renderApp();
    fireEvent.change(screen.getByPlaceholderText("What's on your mind?"), { target: { value: 'Shower' } });
    fireEvent.click(screen.getByRole('button', { name: /Already done/ }));
    fireEvent.change(screen.getByPlaceholderText('took?'), { target: { value: '20m' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log as done' }));
    fireEvent.click(screen.getByText('Your Week'));
    expect(screen.getByText('Your Day')).toBeTruthy();
    expect(screen.queryByText('Where your time went')).toBeNull();   // no heading on Your Day…
    expect(document.querySelector('.breakdown .bd-row')).toBeTruthy();       // …but the times are there
    expect(screen.getByText('Time spent')).toBeTruthy();
    expect([...document.querySelectorAll('.dp-n')].reduce((a, x) => a + Number(x.textContent), 0)).toBe(1);   // ticked off without a timer: it still counts
    expect(screen.getByText('How did you feel today?')).toBeTruthy();   // today's feeling can be set here
    fireEvent.click(screen.getByRole('tab', { name: 'Week' }));
    expect(screen.queryByText('Your Day')).toBeNull();
  });
});

