import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

const setup = () => {
  const user = userEvent.setup();
  const utils = render(<App />);
  return { user, ...utils };
};

const palace = (container: HTMLElement, role: string) =>
  container.querySelector<HTMLElement>(`.palace[data-role="${role}"]`)!;

describe('App', () => {
  it('starts with an empty chart', () => {
    setup();
    expect(screen.getByText('Enter birth details to draw a chart.')).toBeInTheDocument();
  });

  it('shows field errors when the form is incomplete', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByText('Enter the date of birth.')).toBeInTheDocument();
    expect(screen.getByText(/Enter the time of birth/)).toBeInTheDocument();
    expect(screen.getByLabelText('Date of birth')).toHaveAttribute('aria-invalid', 'true');
  });

  it('moves focus to the first problem on submit', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByLabelText('Date of birth')).toHaveFocus();
  });

  it('checks a field when the person leaves it, and clears the error once fixed', async () => {
    const { user } = setup();
    const tz = screen.getByLabelText('Time zone');
    await user.clear(tz);
    await user.type(tz, 'Mars/Olympus');
    expect(screen.queryByText(/valid time zone/)).not.toBeInTheDocument(); // not while typing
    await user.tab();
    expect(screen.getByText(/valid time zone/)).toBeInTheDocument();
    await user.clear(tz);
    await user.type(tz, 'Europe/London');
    expect(screen.queryByText(/valid time zone/)).not.toBeInTheDocument();
  });

  it('does not complain about fields the person has only tabbed through', async () => {
    const { user } = setup();
    await user.click(screen.getByLabelText('Date of birth'));
    await user.tab();
    expect(screen.queryByText('Enter the date of birth.')).not.toBeInTheDocument();
  });

  it('draws a chart from the form', async () => {
    const { user, container } = setup();
    await user.type(screen.getByLabelText('Date of birth'), '2024-02-20');
    await user.type(screen.getByLabelText('Time of birth'), '10:00');
    await user.clear(screen.getByLabelText('Time zone'));
    await user.type(screen.getByLabelText('Time zone'), 'Asia/Shanghai');
    await user.click(screen.getByLabelText('Male'));
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByTestId('chart-grid')).toBeInTheDocument();
    expect(palace(container, 'life')).toHaveAttribute('data-highlight', 'self');
    expect(within(palace(container, 'life')).getByText('Wen Qu')).toBeInTheDocument();
  });

  it('switches label language', async () => {
    const { user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    expect(within(palace(container, 'career')).getByText('Career')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '中文' }));
    expect(within(palace(container, 'career')).getByText('官祿宮')).toBeInTheDocument();
    expect(within(palace(container, 'travel')).getByText('紫微')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Pinyin' }));
    expect(within(palace(container, 'travel')).getByText('Zǐ Wēi')).toBeInTheDocument();
  });

  it('selects another palace and moves the highlight', async () => {
    const { user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(within(palace(container, 'career')).getByRole('button', { pressed: false }));
    expect(palace(container, 'career')).toHaveAttribute('data-highlight', 'self');
    expect(palace(container, 'spouse')).toHaveAttribute('data-highlight', 'opposite'); // 丑 ↔ 未
    expect(palace(container, 'life')).toHaveAttribute('data-highlight', 'trine');
    expect(palace(container, 'wealth')).toHaveAttribute('data-highlight', 'trine');
  });

  it('opens a glossary pop-up when a star is tapped', async () => {
    const { user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(container.querySelector('[data-star="ziwei"]')!);
    const tip = screen.getByRole('tooltip');
    expect(within(tip).getByText('紫微')).toBeInTheDocument();
    expect(within(tip).getByText(/The Emperor star/)).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows the 12 candidate charts when the time is unknown', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByLabelText('Time unknown'));
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    const hours = screen.getByRole('radiogroup', { name: 'Birth hour' });
    expect(within(hours).getAllByRole('radio')).toHaveLength(12);
    await user.click(within(hours).getByRole('radio', { name: 'Si' }));
    expect(screen.getByText(/Showing the chart for the/)).toHaveTextContent(
      'Si hour (09:00–10:59)',
    );
  });

  it('draws a chart from a lunar date', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('radio', { name: 'Lunar' }));
    await user.type(screen.getByLabelText('Year'), '2023');
    await user.selectOptions(screen.getByLabelText('Month'), '2');
    await user.selectOptions(screen.getByLabelText('Day'), '10');
    await user.click(screen.getByLabelText('Leap month (閏月)'));
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByText('2023, leap month 2, day 10')).toBeInTheDocument();
  });

  it('shows engine errors, such as a leap month that does not exist', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('radio', { name: 'Lunar' }));
    await user.type(screen.getByLabelText('Year'), '2023');
    await user.selectOptions(screen.getByLabelText('Month'), '3');
    await user.click(screen.getByLabelText('Leap month (閏月)'));
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid lunar date');
  });

  it('shows ruleset warnings in the centre panel', async () => {
    const { user } = setup();
    await user.click(screen.getByText('School settings'));
    await user.selectOptions(screen.getByLabelText('Year starts at'), 'liChun');
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    // The example resets the form, so apply the setting again and redraw.
    await user.selectOptions(screen.getByLabelText('Year starts at'), 'liChun');
    await user.click(screen.getByRole('button', { name: 'Draw chart' }));
    expect(screen.getByRole('list', { name: 'Notes about this chart' })).toHaveTextContent(
      'Li Chun year boundary',
    );
  });
});
