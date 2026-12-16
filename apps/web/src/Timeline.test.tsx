import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('time overlays', () => {
  beforeEach(() => {
    // Only the clock is faked, so "This year" is 2034 (age 11 for the example chart).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2034-07-01T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  const setup = async () => {
    const user = userEvent.setup();
    const utils = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    const grid = screen.getByTestId('chart-grid');
    const decades = screen.getByRole('radiogroup', { name: 'Decade' });
    return { user, grid, decades, ...utils };
  };

  const checkedYear = () =>
    within(screen.getByRole('radiogroup', { name: 'Year' }))
      .getAllByRole('radio')
      .find((r) => r.getAttribute('aria-checked') === 'true');

  it('starts on the natal chart with no overlays', async () => {
    const { grid } = await setup();
    expect(screen.getByText(/Natal chart only/)).toBeInTheDocument();
    expect(grid).not.toHaveAttribute('data-overlay');
    expect(screen.getByRole('button', { name: 'Natal' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('radiogroup', { name: 'Year' })).not.toBeInTheDocument();
  });

  it('“This year” lays the current year over the chart', async () => {
    const { user, grid } = await setup();
    await user.click(screen.getByRole('button', { name: 'This year' }));
    expect(grid).toHaveAttribute('data-overlay', 'on');
    expect(screen.getByText(/age 11/)).toBeInTheDocument();
    expect(checkedYear()).toHaveAccessibleName('2034, age 11');
    expect(grid.querySelectorAll('[data-moving]')).toHaveLength(20);
  });

  it('keeps the same place in the decade when switching decades', async () => {
    const { user, decades } = await setup();
    await user.click(screen.getByRole('button', { name: 'This year' })); // age 11 = 8th year of 4–13
    await user.click(within(decades).getByRole('radio', { name: /^14–23/ }));
    expect(checkedYear()).toHaveAccessibleName('2044, age 21');
  });

  it('jumps to this year when switching to the decade that contains it', async () => {
    const { user, decades } = await setup();
    await user.click(within(decades).getByRole('radio', { name: /^4–13/ }));
    expect(checkedYear()).toHaveAccessibleName('2034, age 11');
  });

  it('starts a decade at its first year otherwise', async () => {
    const { user, decades } = await setup();
    await user.click(within(decades).getByRole('radio', { name: /^24–33/ }));
    expect(checkedYear()).toHaveAccessibleName('2047, age 24');
  });

  it('steps a year with the arrow keys, crossing into the next decade', async () => {
    const { user, decades } = await setup();
    await user.click(within(decades).getByRole('radio', { name: /^4–13/ }));
    await user.click(screen.getByRole('radio', { name: '2036, age 13' }));
    await user.keyboard('{ArrowRight}');
    expect(checkedYear()).toHaveAccessibleName('2037, age 14');
    expect(checkedYear()).toHaveFocus();
    expect(within(decades).getByRole('radio', { name: /^14–23/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(checkedYear()).toHaveAccessibleName('2035, age 12');
  });

  it('steps a decade with the arrow keys on the decade strip', async () => {
    const { user, decades } = await setup();
    const first = within(decades).getByRole('radio', { name: /^4–13/ });
    await user.click(first);
    await user.keyboard('{ArrowRight}');
    expect(within(decades).getByRole('radio', { name: /^14–23/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.keyboard('{Home}');
    expect(within(decades).getByRole('radio', { name: /^1–3/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // Same place in the period (8th year), clamped to the last child-limit year.
    expect(checkedYear()).toHaveAccessibleName('2026, age 3');
    expect(within(decades).getByRole('radio', { name: /^1–3/ })).toHaveFocus();
    expect(screen.getByText(/Child limit/)).toBeInTheDocument();
  });

  it('does not step past age 1', async () => {
    const { user, decades } = await setup();
    await user.click(within(decades).getByRole('radio', { name: /^1–3/ }));
    await user.click(screen.getByRole('radio', { name: '2024, age 1' }));
    await user.keyboard('{ArrowLeft}');
    expect(checkedYear()).toHaveAccessibleName('2024, age 1');
  });

  it('“Natal” clears the overlays, and drawing a new chart resets them', async () => {
    const { user, grid } = await setup();
    await user.click(screen.getByRole('button', { name: 'This year' }));
    await user.click(screen.getByRole('button', { name: 'Natal' }));
    expect(grid).not.toHaveAttribute('data-overlay');
    await user.click(screen.getByRole('button', { name: 'This year' }));
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByTestId('chart-grid')).not.toHaveAttribute('data-overlay');
  });

  it('adds the layer legend only while overlays are shown', async () => {
    const { user } = await setup();
    const legend = screen.getByRole('list', { name: 'Legend' });
    expect(within(legend).queryByText('Decade')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'This year' }));
    expect(within(legend).getByText('Decade')).toBeInTheDocument();
    expect(within(legend).getByText('Annual')).toBeInTheDocument();
  });
});
