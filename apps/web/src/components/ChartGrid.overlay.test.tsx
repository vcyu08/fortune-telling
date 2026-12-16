/**
 * The grid must show the golden annual chart exactly (PLAN.md §8, Phase 3
 * exit). Expected values are the hand-derived ones in
 * packages/core/test/horoscope.test.ts: male, 2024-02-20 10:00, year 2034.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, computeChart, computeHoroscope } from '@zwds/core';
import { ChartGrid } from './ChartGrid';
import { GlossaryProvider } from './Glossary';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';

const chart = computeChart(
  { birth: { calendar: 'solar', date: '2024-02-20' }, time: '10:00', tz: 'UTC', gender: 'male' },
  DEFAULT_RULESET,
);
const horoscope = computeHoroscope(chart, 2034);

const DECADE_MOVING = {
  lu: '子',
  yang: '丑',
  tuo: '亥',
  chang: '卯',
  qu: '亥',
  kui: '卯',
  yue: '巳',
  ma: '亥',
  luan: '午',
  xi: '子',
};
const ANNUAL_MOVING = {
  lu: '寅',
  yang: '卯',
  tuo: '丑',
  chang: '巳',
  qu: '酉',
  kui: '丑',
  yue: '未',
  ma: '申',
  luan: '丑',
  xi: '未',
};

function renderGrid(mode: 'en' | 'zh' = 'en') {
  const { container } = render(
    <GlossaryProvider>
      <ChartGrid
        chart={chart}
        mode={mode}
        selected={null}
        onSelect={() => {}}
        horoscope={horoscope}
      />
    </GlossaryProvider>,
  );
  const cell = (b: string) =>
    container.querySelector<HTMLElement>(`.palace[data-branch="${BRANCHES.indexOf(b)}"]`)!;
  return { container, cell };
}

describe('golden annual chart on the grid: 2034', () => {
  it('puts every moving star in its palace', () => {
    const { container, cell } = renderGrid();
    for (const [layer, table] of [
      ['decade', DECADE_MOVING],
      ['year', ANNUAL_MOVING],
    ] as const) {
      for (const [id, b] of Object.entries(table)) {
        expect(
          cell(b).querySelector(`[data-moving="${layer}:${id}"]`),
          `${layer} ${id} in ${b}`,
        ).not.toBeNull();
      }
    }
    expect(container.querySelectorAll('[data-moving]')).toHaveLength(20);
  });

  it('marks the decade and annual transformations on the natal stars', () => {
    const { container } = renderGrid();
    // What a screen reader announces after the star's visible name.
    const label = (star: string) => {
      const button = container.querySelector(`[data-star="${star}"]`)!;
      return button
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' ');
    };
    expect(label('pojun')).toContain('Decade Hua Lu');
    expect(label('pojun')).toContain('Annual Hua Quan');
    expect(label('jumen')).toContain('Decade Hua Quan');
    expect(label('taiyin')).toContain('Decade Hua Ke');
    expect(label('tanlang')).toContain('Decade Hua Ji');
    expect(label('lianzhen')).toContain('Annual Hua Lu');
    expect(label('wuqu')).toContain('Annual Hua Ke');
    expect(label('taiyang')).toContain('Annual Hua Ji');
    expect(container.querySelectorAll('.badge-overlay')).toHaveLength(8);
  });

  it('names each star button by its visible text', () => {
    const { container } = renderGrid();
    const pojun = container.querySelector<HTMLElement>('[data-star="pojun"]')!;
    expect(pojun).toHaveAccessibleName('Po Jun Neu Quan D Lu A Quan');
    expect(pojun).toHaveAccessibleDescription(/Army Breaker.*Decade Hua Lu.*Annual Hua Quan/);
    const moving = container.querySelector<HTMLElement>('[data-moving="year:yang"]')!;
    expect(moving).toHaveAccessibleName('A Yang');
    expect(moving).toHaveAccessibleDescription('Annual Qing Yang');
  });

  it('shows each palace’s decade and annual roles', () => {
    const { cell } = renderGrid();
    // Decade Life is the natal Life palace (酉); the annual Life palace is the year branch 寅.
    expect(cell('酉')).toHaveAttribute('data-decade-life');
    expect(cell('寅')).toHaveAttribute('data-annual-life');
    expect(within(cell('寅')).getByTitle('Annual Life')).toBeInTheDocument();
    expect(within(cell('寅')).getByTitle('Decade Friends')).toBeInTheDocument();
    expect(within(cell('午')).getByTitle('Annual Career')).toBeInTheDocument();
    expect(within(cell('申')).getByTitle('Decade Siblings')).toBeInTheDocument();
  });

  it('marks the small limit in 申', () => {
    const { container, cell } = renderGrid();
    expect(within(cell('申')).getByTitle('Small limit (小限) this year')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-layer="small"]')).toHaveLength(1);
  });

  it('uses the traditional shorthand in Chinese, and 限/年 on badges so they never read as star names', () => {
    const { container, cell } = renderGrid('zh');
    expect(within(cell('寅')).getByTitle('Annual Life').textContent).toBe('流命');
    expect(within(cell('酉')).getByTitle('Decade Life').textContent).toBe('大命');
    expect(cell('寅').querySelector('[data-moving="year:lu"]')!.textContent).toBe('流祿');
    const badges = [...container.querySelectorAll('.badge-overlay')].map((b) => b.textContent);
    expect(badges).toContain('限祿');
    expect(badges).toContain('年忌');
    expect(badges.some((t) => t?.startsWith('流'))).toBe(false);
  });

  it('shows nothing extra without a horoscope', () => {
    const { container } = render(
      <GlossaryProvider>
        <ChartGrid chart={chart} mode="en" selected={null} onSelect={() => {}} />
      </GlossaryProvider>,
    );
    expect(container.querySelectorAll('[data-moving], .badge-overlay, .role-tag')).toHaveLength(0);
  });
});
