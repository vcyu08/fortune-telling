/**
 * Golden annual charts (PLAN.md §8, Phase 3 exit). Expected values were
 * derived by hand from the rules for the golden natal chart (2024-02-20
 * 10:00, 甲辰 year, Life in 酉, Metal 4 bureau).
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, computeChart, computeHoroscope } from '../src';
import type { OverlayLayer } from '../src';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEMS = '甲乙丙丁戊己庚辛壬癸';

const natal = (gender: 'male' | 'female') =>
  computeChart(
    { birth: { calendar: 'solar', date: '2024-02-20' }, time: '10:00', tz: 'UTC', gender },
    DEFAULT_RULESET,
  );

const moving = (l: OverlayLayer) =>
  Object.fromEntries(l.movingStars.map((s) => [s.id, BRANCHES[s.branch]]));
const transformed = (l: OverlayLayer) =>
  l.transformations.map((t) => `${t.star}:${t.transformation}@${BRANCHES[t.branch]}`);
const roleAt = (l: OverlayLayer, b: string) => l.roles[BRANCHES.indexOf(b)];

describe('golden annual chart: male, 2034 (甲寅), age 11', () => {
  const h = computeHoroscope(natal('male'), 2034);

  it('age and year', () => {
    expect(h.age).toBe(11);
    expect(STEMS[h.yearPillar.stem]! + BRANCHES[h.yearPillar.branch]).toBe('甲寅');
  });

  it('decade: 癸酉, ages 4–13, transformations 破巨陰貪', () => {
    expect(h.decade.kind).toBe('decade');
    expect(STEMS[h.decade.stem]! + BRANCHES[h.decade.branch]).toBe('癸酉');
    expect(h.decade.ages).toEqual({ startAge: 4, endAge: 13 });
    expect(roleAt(h.decade, '酉')).toBe('life');
    expect(roleAt(h.decade, '申')).toBe('siblings');
    expect(transformed(h.decade)).toEqual([
      'pojun:lu@亥',
      'jumen:quan@辰',
      'taiyin:ke@寅',
      'tanlang:ji@卯',
    ]);
    expect(moving(h.decade)).toEqual({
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
    });
  });

  it('year: Life in 寅, transformations 廉破武陽', () => {
    expect(h.annual.lifePalace).toBe(BRANCHES.indexOf('寅'));
    expect(roleAt(h.annual, '寅')).toBe('life');
    expect(roleAt(h.annual, '午')).toBe('career');
    expect(transformed(h.annual)).toEqual([
      'lianzhen:lu@未',
      'pojun:quan@亥',
      'wuqu:ke@亥',
      'taiyang:ji@子',
    ]);
    expect(moving(h.annual)).toEqual({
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
    });
  });

  it('small limit in 申', () => {
    expect(BRANCHES[h.smallLimit]).toBe('申');
  });
});

describe('golden annual chart: female, 2050 (庚午), age 27', () => {
  const h = computeHoroscope(natal('female'), 2050);

  it('decade runs counter-clockwise: 辛未, ages 24–33', () => {
    expect(h.age).toBe(27);
    expect(STEMS[h.decade.stem]! + BRANCHES[h.decade.branch]).toBe('辛未');
    expect(h.decade.ages).toEqual({ startAge: 24, endAge: 33 });
    expect(transformed(h.decade)).toEqual([
      'jumen:lu@辰',
      'taiyang:quan@子',
      'wenqu:ke@酉',
      'wenchang:ji@巳',
    ]);
    expect(moving(h.decade)).toEqual({
      lu: '酉',
      yang: '戌',
      tuo: '申',
      chang: '子',
      qu: '寅',
      kui: '午',
      yue: '寅',
      ma: '巳',
      luan: '申',
      xi: '寅',
    });
  });

  it('year: 庚午, Life in 午', () => {
    expect(STEMS[h.yearPillar.stem]! + BRANCHES[h.yearPillar.branch]).toBe('庚午');
    expect(BRANCHES[h.annual.lifePalace]).toBe('午');
    expect(transformed(h.annual)).toEqual([
      'taiyang:lu@子',
      'wuqu:quan@亥',
      'taiyin:ke@寅',
      'tiantong:ji@戌',
    ]);
    expect(moving(h.annual)).toMatchObject({
      lu: '申',
      yang: '酉',
      tuo: '未',
      chang: '亥',
      qu: '卯',
      kui: '丑',
      yue: '未',
      ma: '申',
    });
  });

  it('small limit counts back from 戌 for a female: 申 at age 27', () => {
    expect(BRANCHES[h.smallLimit]).toBe('申');
  });
});

describe('child limit (童限) before the first decade', () => {
  const chart = natal('male'); // first decade starts at 4
  it.each([
    [2024, 1, 'life', '酉'],
    [2025, 2, 'wealth', '巳'],
    [2026, 3, 'health', '辰'],
  ])('%i (age %i) uses the natal %s palace (%s)', (year, age, _role, branch) => {
    const h = computeHoroscope(chart, year);
    expect(h.age).toBe(age);
    expect(h.decade.kind).toBe('childLimit');
    expect(BRANCHES[h.decade.lifePalace]).toBe(branch);
  });

  it('age 4 starts the first decade', () => {
    expect(computeHoroscope(chart, 2027).decade.kind).toBe('decade');
  });
});

describe('horoscope input', () => {
  it('rejects years outside ages 1–120', () => {
    expect(() => computeHoroscope(natal('male'), 2023)).toThrow(RangeError);
    expect(() => computeHoroscope(natal('male'), 2144)).toThrow(RangeError);
    expect(computeHoroscope(natal('male'), 2143).age).toBe(120);
  });

  it('counts age from the Li Chun year when the ruleset says so', () => {
    // 2024-02-05 is still 癸卯 by Lunar New Year but 甲辰 by Li Chun.
    const input = {
      birth: { calendar: 'solar' as const, date: '2024-02-05' },
      time: '10:00',
      tz: 'UTC',
      gender: 'male' as const,
    };
    expect(computeHoroscope(computeChart(input, DEFAULT_RULESET), 2024).age).toBe(2);
    const liChun = computeChart(input, {
      ...DEFAULT_RULESET,
      yearBoundary: 'liChun',
      monthBoundary: 'solarTerms',
    });
    expect(computeHoroscope(liChun, 2024).age).toBe(1);
  });
});
