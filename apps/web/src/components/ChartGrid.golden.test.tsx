/**
 * The rendered grid must show exactly the golden chart's data (PLAN.md §8,
 * Phase 2 exit). Expected values are the hand-derived golden chart from
 * packages/core/test/golden.test.ts.
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, computeChart } from '@zwds/core';
import { ChartGrid } from './ChartGrid';
import { GlossaryProvider } from './Glossary';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';

const chart = computeChart(
  { birth: { calendar: 'solar', date: '2024-02-20' }, time: '10:00', tz: 'UTC', gender: 'male' },
  DEFAULT_RULESET,
);

/** branch → [role, stars, decade, stem-branch in Chinese] */
const GOLDEN: Record<string, [string, string[], string, string]> = {
  子: ['property', ['taiyang'], '34–43', '丙子'],
  丑: ['career', ['tianfu', 'tiankui', 'tuoluo'], '44–53', '丁丑'],
  寅: ['friends', ['tianji', 'taiyin', 'lucun', 'tianma'], '54–63', '丙寅'],
  卯: ['travel', ['ziwei', 'tanlang', 'lingxing', 'qingyang'], '64–73', '丁卯'],
  辰: ['health', ['jumen', 'dijie', 'zuofu'], '74–83', '戊辰'],
  巳: ['wealth', ['tianxiang', 'wenchang', 'tianxi'], '84–93', '己巳'],
  午: ['children', ['tianliang', 'dikong'], '94–103', '庚午'],
  未: ['spouse', ['lianzhen', 'qisha', 'huoxing', 'tianyue'], '104–113', '辛未'],
  申: ['siblings', [], '114–123', '壬申'],
  酉: ['life', ['wenqu'], '4–13', '癸酉'],
  戌: ['parents', ['tiantong', 'youbi'], '14–23', '甲戌'],
  亥: ['fortune', ['wuqu', 'pojun', 'hongluan'], '24–33', '乙亥'],
};

function renderGrid(mode: 'en' | 'zh' = 'en') {
  const { container } = render(
    <GlossaryProvider>
      <ChartGrid chart={chart} mode={mode} selected={chart.lifePalace} onSelect={() => {}} />
    </GlossaryProvider>,
  );
  return container;
}

describe('golden chart rendering: 2024-02-20 10:00, male', () => {
  it.each(Object.entries(GOLDEN))(
    'palace %s shows the right role, stars, ages and stem-branch',
    (branch, [role, stars, ages, sb]) => {
      const container = renderGrid('zh');
      const cell = container.querySelector<HTMLElement>(
        `.palace[data-branch="${BRANCHES.indexOf(branch)}"]`,
      )!;
      expect(cell.dataset.role).toBe(role);
      const shown = [...cell.querySelectorAll<HTMLElement>('[data-star]')]
        .map((el) => el.dataset.star)
        .sort();
      expect(shown).toEqual([...stars].sort());
      expect(within(cell).getByText(ages)).toBeInTheDocument();
      expect(within(cell).getByText(sb)).toBeInTheDocument();
    },
  );

  it('shows the four transformations on the right stars', () => {
    const container = renderGrid('en');
    const badge = (star: string) =>
      container.querySelector(`[data-star="${star}"] .badge`)?.textContent;
    expect([badge('lianzhen'), badge('pojun'), badge('wuqu'), badge('taiyang')]).toEqual([
      'Lu',
      'Quan',
      'Ke',
      'Ji',
    ]);
    expect(container.querySelectorAll('.badge')).toHaveLength(4);
  });

  it('marks the Body palace in 未 (Spouse)', () => {
    const container = renderGrid();
    const tags = container.querySelectorAll('.body-tag');
    expect(tags).toHaveLength(1);
    expect(tags[0]!.closest('.palace')).toHaveAttribute(
      'data-branch',
      String(BRANCHES.indexOf('未')),
    );
  });

  it('shows the birth details in the centre', () => {
    renderGrid('en');
    const centre = screen.getByTestId('center-panel');
    expect(within(centre).getByText('Metal 4 Bureau')).toBeInTheDocument();
    expect(within(centre).getByText('2024, month 1, day 11')).toBeInTheDocument();
    expect(within(centre).getByText('Wen Qu')).toBeInTheDocument(); // Life Master
    expect(within(centre).getByText('Wen Chang')).toBeInTheDocument(); // Body Master
    const cells = within(centre)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(cells).toEqual(['Jia Chen', 'Bing Yin', 'Jia Yin', 'Ji Si']);
  });

  it('highlights the selected palace’s three directions and four squares', () => {
    const container = renderGrid();
    const hl = (b: string) =>
      container.querySelector<HTMLElement>(`.palace[data-branch="${BRANCHES.indexOf(b)}"]`)!.dataset
        .highlight;
    expect([hl('酉'), hl('卯'), hl('丑'), hl('巳'), hl('子')]).toEqual([
      'self',
      'opposite',
      'trine',
      'trine',
      undefined,
    ]);
    expect(container.querySelectorAll('.three-squares line')).toHaveLength(4);
  });
});
