/**
 * Golden charts (PLAN.md §7.2). Each expected value was derived by hand from
 * the rules, independently of the engine. These still need adding to: charts
 * from published books, pre-1949 births and post-2030 births (see docs/rules.md).
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, computeChart } from '../src';
import type { ChartInput, Ruleset } from '../src';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEMS = '甲乙丙丁戊己庚辛壬癸';

function chart(
  input: Partial<ChartInput> & Pick<ChartInput, 'birth'>,
  rules: Partial<Ruleset> = {},
) {
  return computeChart(
    { time: '10:00', tz: 'UTC', gender: 'male', ...input },
    { ...DEFAULT_RULESET, ...rules },
  );
}
const solar = (date: string) => ({ calendar: 'solar' as const, date });
const pillar = (p: { stem: number; branch: number }) => STEMS[p.stem]! + BRANCHES[p.branch]!;

describe('golden: 2024-02-20 10:00, male (full chart)', () => {
  const c = chart({ birth: solar('2024-02-20') });

  it('calendar', () => {
    expect(c.lunar).toMatchObject({ year: 2024, month: 1, day: 11, isLeap: false });
    expect(BRANCHES[c.lunar.hourBranch]).toBe('巳');
    expect([c.pillars.year, c.pillars.month, c.pillars.day, c.pillars.hour].map(pillar)).toEqual([
      '甲辰',
      '丙寅',
      '甲寅',
      '己巳',
    ]);
  });

  it('palaces, bureau and masters', () => {
    expect(BRANCHES[c.lifePalace]).toBe('酉');
    expect(BRANCHES[c.bodyPalace]).toBe('未');
    expect(c.bureau).toEqual({ element: 'metal', number: 4 });
    expect(STEMS[c.palaces[c.lifePalace]!.stem]).toBe('癸');
    expect([c.lifeMaster, c.bodyMaster]).toEqual(['wenqu', 'wenchang']);
    expect(c.palaces[c.bodyPalace]!.role).toBe('spouse');
  });

  it('stars', () => {
    const at = Object.fromEntries(
      c.palaces.flatMap((p) => p.stars.map((s) => [s.id, BRANCHES[p.branch]])),
    );
    expect(at).toEqual({
      ziwei: '卯',
      tianji: '寅',
      taiyang: '子',
      wuqu: '亥',
      tiantong: '戌',
      lianzhen: '未',
      tianfu: '丑',
      taiyin: '寅',
      tanlang: '卯',
      jumen: '辰',
      tianxiang: '巳',
      tianliang: '午',
      qisha: '未',
      pojun: '亥',
      wenchang: '巳',
      wenqu: '酉',
      dijie: '辰',
      dikong: '午',
      huoxing: '未',
      lingxing: '卯',
      zuofu: '辰',
      youbi: '戌',
      lucun: '寅',
      qingyang: '卯',
      tuoluo: '丑',
      tiankui: '丑',
      tianyue: '未',
      tianma: '寅',
      hongluan: '亥',
      tianxi: '巳',
    });
  });

  it('transformations', () => {
    const t = Object.fromEntries(
      c.palaces.flatMap((p) =>
        p.stars.filter((s) => s.transformation).map((s) => [s.id, s.transformation]),
      ),
    );
    expect(t).toEqual({ lianzhen: 'lu', pojun: 'quan', wuqu: 'ke', taiyang: 'ji' });
  });

  it('limits', () => {
    expect(c.palaces[BRANCHES.indexOf('酉')]!.decade).toEqual({ startAge: 4, endAge: 13 });
    expect(c.palaces[BRANCHES.indexOf('戌')]!.decade).toEqual({ startAge: 14, endAge: 23 });
    expect(c.palaces[BRANCHES.indexOf('戌')]!.smallLimitAges.slice(0, 3)).toEqual([1, 13, 25]);
    expect(c.palaces[BRANCHES.indexOf('亥')]!.smallLimitAges[0]).toBe(2);
  });
});

describe('golden: leap month (2023 閏二月)', () => {
  it('day 10 of the leap month counts as month 2 under splitAt15', () => {
    const c = chart({
      birth: { calendar: 'lunar', year: 2023, month: 2, day: 10, isLeapMonth: true },
    });
    expect(c.lunar).toMatchObject({ month: 2, day: 10, isLeap: true });
    expect(c.chartMonth).toBe(2);
  });

  it('day 20 counts as month 3 under splitAt15, month 2 under asCurrent', () => {
    const birth = { calendar: 'lunar' as const, year: 2023, month: 2, day: 20, isLeapMonth: true };
    expect(chart({ birth }).chartMonth).toBe(3);
    expect(chart({ birth }, { leapMonth: 'asCurrent' }).chartMonth).toBe(2);
    expect(chart({ birth }, { leapMonth: 'asNext' }).chartMonth).toBe(3);
  });

  it('solar input on the same day gives the same chart as lunar input', () => {
    const fromSolar = chart({ birth: solar('2023-03-31') });
    const fromLunar = chart({
      birth: { calendar: 'lunar', year: 2023, month: 2, day: 10, isLeapMonth: true },
    });
    expect(fromSolar.palaces).toEqual(fromLunar.palaces);
  });

  it('rejects a leap month that does not exist', () => {
    expect(() =>
      chart({ birth: { calendar: 'lunar', year: 2023, month: 3, day: 1, isLeapMonth: true } }),
    ).toThrow(RangeError);
  });
});

describe('golden: late Zi hour (23:30)', () => {
  it('nextDay moves the calendar to the next day', () => {
    const c = chart({ birth: solar('2024-02-20'), time: '23:30' });
    expect(c.time?.lateZiShift).toBe(true);
    expect(c.lunar.day).toBe(12);
    expect(BRANCHES[c.lunar.hourBranch]).toBe('子');
    expect(pillar(c.pillars.day)).toBe('乙卯');
    expect(pillar(c.pillars.hour)).toBe('丙子');
  });

  it('the shift rolls over the end of a solar year (regression: found by the oracle test)', () => {
    // 2093-12-31 23:30 → 2094-01-01, which is lunar 2093-11-15.
    const c = chart({ birth: solar('2093-12-31'), time: '23:30' });
    expect(c.lunar).toMatchObject({ year: 2093, month: 11, day: 15 });
    expect(BRANCHES[c.lifePalace]).toBe('子');
  });

  it('sameDay keeps the calendar day', () => {
    const c = chart({ birth: solar('2024-02-20'), time: '23:30' }, { lateZiHour: 'sameDay' });
    expect(c.time?.lateZiShift).toBe(false);
    expect(c.lunar.day).toBe(11);
    expect(BRANCHES[c.lunar.hourBranch]).toBe('子');
  });
});

describe('golden: year boundaries around Lunar New Year 2024 (2024-02-10)', () => {
  it('Lunar New Year Eve is still 癸卯', () => {
    const c = chart({ birth: solar('2024-02-09') });
    expect(c.lunar).toMatchObject({ year: 2023, month: 12, day: 30 });
    expect(pillar(c.pillars.year)).toBe('癸卯');
  });

  it('Lunar New Year Day is 甲辰', () => {
    const c = chart({ birth: solar('2024-02-10') });
    expect(c.lunar).toMatchObject({ year: 2024, month: 1, day: 1 });
    expect(pillar(c.pillars.year)).toBe('甲辰');
  });

  it('between Li Chun (02-04) and New Year, the year depends on the rule', () => {
    expect(pillar(chart({ birth: solar('2024-02-05') }).pillars.year)).toBe('癸卯');
    const c = chart(
      { birth: solar('2024-02-05') },
      { yearBoundary: 'liChun', monthBoundary: 'solarTerms' },
    );
    expect(pillar(c.pillars.year)).toBe('甲辰');
    expect(c.chartMonth).toBe(1);
    expect(c.warnings).toEqual([]);
  });

  it('warns when Li Chun years are mixed with lunar months', () => {
    expect(chart({ birth: solar('2024-02-05') }, { yearBoundary: 'liChun' }).warnings).toHaveLength(
      1,
    );
  });
});

describe('golden: daylight saving time', () => {
  it('China 1988 (DST): 11:20 civil is 10:20 standard, 巳 not 午', () => {
    const c = chart({ birth: solar('1988-07-01'), time: '11:20', tz: 'Asia/Shanghai' });
    expect(c.time?.dstCorrectionMinutes).toBe(60);
    expect(c.time?.used).toBe('1988-07-01 10:20');
    expect(BRANCHES[c.lunar.hourBranch]).toBe('巳');
    expect(c.warnings.some((w) => w.includes('Daylight saving'))).toBe(true);
  });

  it('China 1995 (no DST) is unchanged', () => {
    const c = chart({ birth: solar('1995-07-01'), time: '11:20', tz: 'Asia/Shanghai' });
    expect(c.time?.dstCorrectionMinutes).toBe(0);
    expect(BRANCHES[c.lunar.hourBranch]).toBe('午');
  });

  it('Southern Hemisphere: Sydney in January (AEDT) is corrected', () => {
    const c = chart({ birth: solar('2020-01-15'), time: '15:20', tz: 'Australia/Sydney' });
    expect(c.time?.dstCorrectionMinutes).toBe(60);
    expect(BRANCHES[c.lunar.hourBranch]).toBe('未');
  });
});

describe('golden: true solar time', () => {
  it('Ürümqi on Beijing time: 12:00 civil is about 09:48 apparent solar time (巳)', () => {
    const c = chart(
      {
        birth: solar('2024-06-21'),
        time: '12:00',
        tz: 'Asia/Shanghai',
        location: { lat: 43.8, lon: 87.6 },
      },
      { trueSolarTime: true },
    );
    expect(c.time?.used).toMatch(/^2024-06-21 09:4\d$/);
    expect(c.time?.trueSolarCorrectionMinutes).toBeGreaterThan(-135);
    expect(c.time?.trueSolarCorrectionMinutes).toBeLessThan(-130);
    expect(BRANCHES[c.lunar.hourBranch]).toBe('巳');
  });

  it('warns and skips the correction when no location is given', () => {
    const c = chart({ birth: solar('2024-06-21'), time: '12:00' }, { trueSolarTime: true });
    expect(c.time?.trueSolarCorrectionMinutes).toBeUndefined();
    expect(c.warnings.some((w) => w.includes('no birth location'))).toBe(true);
  });
});

describe('golden: hour boundaries', () => {
  it('flags a birth within 10 minutes of a boundary', () => {
    expect(chart({ birth: solar('2024-02-20'), time: '10:55' }).time?.nearHourBoundary).toBe(true);
    expect(chart({ birth: solar('2024-02-20'), time: '10:30' }).time?.nearHourBoundary).toBe(false);
  });
});
