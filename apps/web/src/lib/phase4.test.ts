import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_RULESET, computeChart, computeHoroscope } from '@zwds/core';
import { chartSvg, estimateWidth, exportFilename } from './exportChart';
import { exampleForm, emptyForm, toChartInput, type FormValues } from './form';
import { presetName } from './labels';
import { SAVED_KEY, defaultName, loadSaved, makeSaved, openSaved, storeSaved } from './saved';
import { decodeShare, encodeShare, shareUrl } from './share';

const share = (
  values: FormValues,
  year: number | null = null,
  candidate: number | null = null,
) => ({
  values,
  year,
  candidate,
});

describe('share links', () => {
  it('round-trips a solar chart with a place and a year', () => {
    const v = exampleForm();
    const fragment = encodeShare(share(v, 2034));
    expect(fragment).toBe(
      'v=1&d=2024-02-20&t=10%3A00&tz=Asia%2FShanghai&g=m&place=Shanghai&region=Shanghai&cc=CN&lat=31.22&lon=121.46&y=2034',
    );
    const back = decodeShare(`#${fragment}`)!;
    expect(back.year).toBe(2034);
    expect(toChartInput(back.values)).toEqual(toChartInput(v));
    expect(back.values.place).toEqual(v.place);
  });

  it('round-trips a lunar leap-month date with an unknown time and a candidate hour', () => {
    const v: FormValues = {
      ...emptyForm(),
      calendar: 'lunar',
      lunarYear: '2023',
      lunarMonth: '2',
      lunarDay: '18',
      isLeapMonth: true,
      timeUnknown: true,
      tz: 'Asia/Hong_Kong',
      gender: 'female',
    };
    const back = decodeShare(encodeShare(share(v, null, 7)))!;
    expect(toChartInput(back.values)).toEqual(toChartInput(v));
    expect(back.candidate).toBe(7);
    expect(back.values.timeUnknown).toBe(true);
  });

  it('writes only the settings that differ from the defaults', () => {
    const v = {
      ...exampleForm(),
      ruleset: { ...DEFAULT_RULESET, yearBoundary: 'liChun' as const, trueSolarTime: true },
    };
    const fragment = encodeShare(share(v));
    expect(fragment).toContain('yearBoundary=liChun');
    expect(fragment).toContain('trueSolarTime=1');
    expect(fragment).not.toContain('leapMonth');
    expect(decodeShare(fragment)!.values.ruleset).toEqual(v.ruleset);
  });

  it('rejects links that are not charts or are incomplete', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('#chart')).toBeNull();
    expect(decodeShare('v=2&d=2024-02-20&t=10:00&tz=UTC&g=m')).toBeNull(); // unknown version
    expect(decodeShare('v=1&t=10:00&tz=UTC&g=m')).toBeNull(); // no date
    expect(decodeShare('v=1&d=2024-02-20&t=10:00&tz=Mars%2FOlympus&g=m')).toBeNull();
    expect(decodeShare('v=1&d=2024-02-20&t=10:00&tz=UTC')).toBeNull(); // no gender
    expect(decodeShare('v=1&d=1800-01-01&t=10:00&tz=UTC&g=m')).toBeNull(); // out of range
  });

  it('ignores a candidate hour when the time is known, and nonsense years', () => {
    const s = decodeShare('v=1&d=2024-02-20&t=10:00&tz=UTC&g=m&h=3&y=soon')!;
    expect(s.candidate).toBeNull();
    expect(s.year).toBeNull();
  });

  it('puts the chart in the fragment, never the query string', () => {
    const url = shareUrl(share(exampleForm()), {
      origin: 'https://example.app',
      pathname: '/zwds/',
    });
    expect(url.startsWith('https://example.app/zwds/#v=1&')).toBe(true);
    expect(new URL(url).search).toBe('');
  });
});

describe('saved charts', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('stores and reopens a chart', () => {
    const entry = makeSaved('  Me  ', share(exampleForm(), 2034));
    expect(entry.name).toBe('Me');
    expect(storeSaved([entry])).toBe(true);
    const [back] = loadSaved();
    expect(back!.name).toBe('Me');
    expect(openSaved(back!)!.year).toBe(2034);
  });

  it('names an unnamed chart after its date, time and place', () => {
    expect(makeSaved('', share(exampleForm())).name).toBe('2024-02-20 10:00 · Shanghai');
    const lunar = {
      ...emptyForm(),
      calendar: 'lunar' as const,
      lunarYear: '2023',
      lunarMonth: '2',
      lunarDay: '1',
      isLeapMonth: true,
      timeUnknown: true,
    };
    expect(defaultName(share(lunar))).toBe('Lunar 2023-2-1 (leap) time unknown');
  });

  it('survives corrupt storage', () => {
    localStorage.setItem(SAVED_KEY, '{not json');
    expect(loadSaved()).toEqual([]);
    localStorage.setItem(
      SAVED_KEY,
      JSON.stringify([{ id: 1 }, 'x', { id: 'a', name: 'ok', fragment: 'v=1' }]),
    );
    expect(loadSaved().map((c) => c.name)).toEqual(['ok']);
  });

  it('reports when the browser will not store', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(storeSaved([])).toBe(false);
  });
});

describe('export', () => {
  const chart = computeChart(
    { birth: { calendar: 'solar', date: '2024-02-20' }, time: '10:00', tz: 'UTC', gender: 'male' },
    DEFAULT_RULESET,
  );

  it('draws the natal chart as standalone SVG', () => {
    const svg = chartSvg(chart, 'en');
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    for (const text of [
      'Wen Qu',
      'Tian Fu',
      'Career',
      'Metal 4 Bureau',
      'Jia Chen',
      '4–13',
      'Body',
    ]) {
      expect(svg).toContain(text);
    }
    expect(svg).not.toContain('Small limit');
  });

  it('includes the overlays when a year is shown', () => {
    const svg = chartSvg(chart, 'zh', { horoscope: computeHoroscope(chart, 2034) });
    expect(svg).toContain('2034 · age 11');
    expect(svg).toContain('流祿'); // annual Lu Cun
    expect(svg).toContain('年忌'); // annual Hua Ji badge
    expect(svg).toContain('大命');
  });

  it('escapes text', () => {
    expect(chartSvg(chart, 'en', { title: 'A & B <x>' })).toContain('A &amp; B &lt;x&gt;');
  });

  it('measures CJK as square and Latin as narrower when estimating', () => {
    expect(estimateWidth('紫微', 10)).toBe(20);
    expect(estimateWidth('ab', 10)).toBeCloseTo(11.2);
  });

  it('names files after the time used, never after the person', () => {
    expect(exportFilename(chart, 'png')).toBe('zwds-2024-02-20-1000.png');
    expect(exportFilename(chart, 'svg', 2034)).toBe('zwds-2024-02-20-1000-y2034.svg');
  });
});

describe('preset label', () => {
  it('names the preset or says Custom', () => {
    expect(presetName(DEFAULT_RULESET)).toBe('Quanshu 全書');
    expect(presetName({ ...DEFAULT_RULESET, kuiYue: 'variant' })).toBe('Custom');
  });
});
