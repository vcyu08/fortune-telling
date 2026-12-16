import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, toBranch, type Branch } from '@zwds/core';
import { cityLabel, parseCities, searchCities } from './cities';
import { emptyForm, exampleForm, toChartInput, validate } from './form';
import { BRANCHES_IN_READING_ORDER, GRID_POSITION, innerAnchor } from './grid';
import { hourRange, lunarDateLabel, palaceLabel, stemBranchLabel } from './labels';
import { highlightOf, threeSquares } from './threeSquares';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const br = (c: string) => BRANCHES.indexOf(c) as Branch;

describe('grid', () => {
  it('places the 12 branches around the edge of the square, leaving the centre free', () => {
    const cells = Object.values(GRID_POSITION).map(({ row, col }) => `${row},${col}`);
    expect(new Set(cells).size).toBe(12);
    for (const centre of ['2,2', '2,3', '3,2', '3,3']) expect(cells).not.toContain(centre);
  });

  it('uses the traditional layout: 巳午未申 on top, 寅丑子亥 at the bottom', () => {
    const top = BRANCHES_IN_READING_ORDER.slice(0, 4)
      .map((b) => BRANCHES[b])
      .join('');
    const bottom = BRANCHES_IN_READING_ORDER.slice(-4)
      .map((b) => BRANCHES[b])
      .join('');
    expect(top).toBe('巳午未申');
    expect(bottom).toBe('寅丑子亥');
    expect(GRID_POSITION[br('辰')]).toEqual({ row: 2, col: 1 });
    expect(GRID_POSITION[br('戌')]).toEqual({ row: 3, col: 4 });
  });

  it('anchors every palace on the edge of the centre square', () => {
    for (let b = 0; b < 12; b++) {
      const { x, y } = innerAnchor(toBranch(b));
      expect(x >= 25 && x <= 75 && y >= 25 && y <= 75).toBe(true);
      expect(x === 25 || x === 75 || y === 25 || y === 75).toBe(true);
    }
  });
});

describe('三方四正', () => {
  it('finds the opposite and trine palaces', () => {
    const s = threeSquares(br('酉'));
    expect(BRANCHES[s.opposite]).toBe('卯');
    expect(s.trines.map((b) => BRANCHES[b]).sort()).toEqual(['丑', '巳'].sort());
  });

  it('labels each palace by its relation to the selection', () => {
    const sel = br('酉');
    expect(highlightOf(sel, br('酉'))).toBe('self');
    expect(highlightOf(sel, br('卯'))).toBe('opposite');
    expect(highlightOf(sel, br('巳'))).toBe('trine');
    expect(highlightOf(sel, br('子'))).toBeNull();
    expect(highlightOf(null, br('子'))).toBeNull();
  });
});

describe('labels', () => {
  it('formats hour ranges, including Zi across midnight', () => {
    expect(hourRange(br('子'))).toBe('23:00–00:59');
    expect(hourRange(br('巳'))).toBe('09:00–10:59');
    expect(hourRange(br('亥'))).toBe('21:00–22:59');
  });

  it('formats lunar dates', () => {
    const d = { year: 2024, month: 1, day: 11, isLeap: false };
    expect(lunarDateLabel(d, 'zh')).toBe('2024年 正月十一');
    expect(lunarDateLabel({ ...d, month: 2, day: 20, isLeap: true }, 'zh')).toBe(
      '2024年 閏二月二十',
    );
    expect(lunarDateLabel({ ...d, day: 3 }, 'zh')).toBe('2024年 正月初三');
    expect(lunarDateLabel({ ...d, day: 25 }, 'zh')).toBe('2024年 正月廿五');
    expect(lunarDateLabel(d, 'en')).toBe('2024, month 1, day 11');
  });

  it('labels palaces and stem-branch pairs in each mode', () => {
    expect(palaceLabel('career', 'en')).toBe('Career');
    expect(palaceLabel('career', 'pinyin')).toBe('Guān Lù');
    expect(palaceLabel('career', 'zh')).toBe('官祿宮');
    expect(stemBranchLabel(9, 9, 'zh')).toBe('癸酉');
    expect(stemBranchLabel(9, 9, 'en')).toBe('Gui You');
  });
});

describe('cities', () => {
  const cities = parseCities(
    [
      'Sydney\tNew South Wales\tAU\t-33.87\t151.21\tAustralia/Sydney',
      'São Paulo\tSão Paulo\tBR\t-23.55\t-46.64\tAmerica/Sao_Paulo',
      'Springfield\tIllinois\tUS\t39.80\t-89.64\tAmerica/Chicago',
      'Springfield\tMassachusetts\tUS\t42.10\t-72.59\tAmerica/New_York',
      'West Sydney\t\tAU\t-33.80\t151.00\tAustralia/Sydney',
    ].join('\n'),
  );

  it('parses rows', () => {
    expect(cities).toHaveLength(5);
    expect(cities[0]).toEqual({
      name: 'Sydney',
      region: 'New South Wales',
      country: 'AU',
      lat: -33.87,
      lon: 151.21,
      tz: 'Australia/Sydney',
    });
  });

  it('matches name prefixes first, ignoring case and accents', () => {
    expect(searchCities(cities, 'syd').map((c) => c.name)).toEqual(['Sydney', 'West Sydney']);
    expect(searchCities(cities, 'sao pa')[0]!.name).toBe('São Paulo');
    expect(searchCities(cities, 's')).toEqual([]);
  });

  it('narrows with a region or country after a comma', () => {
    const r = searchCities(cities, 'springfield, mass');
    expect(r).toHaveLength(1);
    expect(r[0]!.tz).toBe('America/New_York');
  });

  it('builds a readable label', () => {
    expect(cityLabel(cities[0]!)).toBe('Sydney, New South Wales, Australia');
  });
});

describe('form', () => {
  it('reports every missing field on an empty form', () => {
    const e = validate({ ...emptyForm(), tz: 'UTC' });
    expect(Object.keys(e).sort()).toEqual(['date', 'gender', 'time']);
  });

  it('accepts an unknown time', () => {
    const e = validate({ ...exampleForm(), time: '', timeUnknown: true });
    expect(e).toEqual({});
  });

  it('rejects an unknown time zone and out-of-range years', () => {
    expect(validate({ ...exampleForm(), tz: 'Mars/Olympus' }).tz).toBeDefined();
    expect(validate({ ...exampleForm(), solarDate: '1850-01-01' }).date).toBeDefined();
  });

  it('builds a chart input with location from the birthplace', () => {
    expect(toChartInput(exampleForm())).toEqual({
      birth: { calendar: 'solar', date: '2024-02-20' },
      time: '10:00',
      tz: 'Asia/Shanghai',
      gender: 'male',
      location: { lat: 31.22, lon: 121.46 },
    });
  });

  it('builds a lunar chart input without a time when it is unknown', () => {
    const input = toChartInput({
      ...exampleForm(),
      calendar: 'lunar',
      lunarYear: '2023',
      lunarMonth: '2',
      lunarDay: '10',
      isLeapMonth: true,
      timeUnknown: true,
      place: null,
    });
    expect(input).toEqual({
      birth: { calendar: 'lunar', year: 2023, month: 2, day: 10, isLeapMonth: true },
      tz: 'Asia/Shanghai',
      gender: 'male',
    });
  });

  it('starts with the default ruleset', () => {
    expect(emptyForm().ruleset).toEqual(DEFAULT_RULESET);
  });
});
