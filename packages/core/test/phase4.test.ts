import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULESET,
  SCHOOL_PRESETS,
  applyPreset,
  computeAdjacentHourChart,
  computeChart,
  presetOf,
  type ChartInput,
} from '../src';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const at = (date: string, time: string, extra: Partial<ChartInput> = {}): ChartInput => ({
  birth: { calendar: 'solar', date },
  time,
  tz: 'UTC',
  gender: 'male',
  ...extra,
});

describe('school presets', () => {
  it('the default ruleset is the Quanshu preset', () => {
    expect(presetOf(DEFAULT_RULESET)?.id).toBe('quanshu');
    expect(SCHOOL_PRESETS[0]!.verified).toBe(true);
  });

  it('Zhongzhou differs in transformations and brightness, and is not yet verified', () => {
    const z = SCHOOL_PRESETS.find((p) => p.id === 'zhongzhou')!;
    expect(z.verified).toBe(false);
    expect(z.ruleset.transformations).toBe('zhongzhou');
    expect(presetOf(z.ruleset)).toBe(z);
  });

  it('a changed school setting makes the ruleset custom; true solar time does not', () => {
    expect(presetOf({ ...DEFAULT_RULESET, lateZiHour: 'sameDay' })).toBeNull();
    expect(presetOf({ ...DEFAULT_RULESET, trueSolarTime: true })?.id).toBe('quanshu');
  });

  it('applying a preset keeps the true-solar-time choice', () => {
    const r = applyPreset(
      { ...DEFAULT_RULESET, trueSolarTime: true, kuiYue: 'variant' },
      SCHOOL_PRESETS[1]!,
    );
    expect(r.trueSolarTime).toBe(true);
    expect(r.kuiYue).toBe('standard');
    expect(presetOf(r)?.id).toBe('zhongzhou');
  });
});

describe('adjacent-hour chart', () => {
  it('is null away from an hour boundary', () => {
    expect(computeAdjacentHourChart(at('2024-02-20', '10:00'), DEFAULT_RULESET)).toBeNull();
    const unknownTime: ChartInput = {
      birth: { calendar: 'solar', date: '2024-02-20' },
      tz: 'UTC',
      gender: 'male',
    };
    expect(computeAdjacentHourChart(unknownTime, DEFAULT_RULESET)).toBeNull();
  });

  it('crosses forward when just before a boundary: 08:55 (辰) → 09:15 (巳)', () => {
    const base = computeChart(at('2024-02-20', '08:55'), DEFAULT_RULESET);
    const adj = computeAdjacentHourChart(at('2024-02-20', '08:55'), DEFAULT_RULESET)!;
    expect(BRANCHES[base.lunar.hourBranch]).toBe('辰');
    expect(BRANCHES[adj.lunar.hourBranch]).toBe('巳');
    expect(adj.time!.used).toBe('2024-02-20 09:15');
  });

  it('crosses back when just after a boundary: 11:05 (午) → 10:45 (巳)', () => {
    const adj = computeAdjacentHourChart(at('2024-02-20', '11:05'), DEFAULT_RULESET)!;
    expect(BRANCHES[adj.lunar.hourBranch]).toBe('巳');
    expect(adj.time!.used).toBe('2024-02-20 10:45');
  });

  it('crosses 23:00 into late Zi, moving to the next day', () => {
    const adj = computeAdjacentHourChart(at('2024-02-20', '22:52'), DEFAULT_RULESET)!;
    expect(BRANCHES[adj.lunar.hourBranch]).toBe('子');
    expect(adj.time!.used).toBe('2024-02-20 23:15');
    expect(adj.time!.lateZiShift).toBe(true);
  });

  it('works on the corrected time when true solar time is on', () => {
    // In February true solar time in Shanghai runs 8 minutes behind the clock
    // (equation of time −14, longitude +6), so 09:05 on the clock is 08:56: still 辰.
    const input = at('2024-02-20', '09:05', {
      tz: 'Asia/Shanghai',
      location: { lat: 31.22, lon: 121.46 },
    });
    const r = { ...DEFAULT_RULESET, trueSolarTime: true };
    const base = computeChart(input, r);
    expect(base.time!.used).toBe('2024-02-20 08:56');
    expect(BRANCHES[base.lunar.hourBranch]).toBe('辰');
    const adj = computeAdjacentHourChart(input, r)!;
    expect(BRANCHES[adj.lunar.hourBranch]).toBe('巳');
    expect(adj.time!.used).toMatch(/^2024-02-20 09:1[4-6]$/);
  });

  it('accepts lunar input', () => {
    const adj = computeAdjacentHourChart(
      {
        birth: { calendar: 'lunar', year: 2024, month: 1, day: 11, isLeapMonth: false },
        time: '08:55',
        tz: 'UTC',
        gender: 'male',
      },
      DEFAULT_RULESET,
    )!;
    expect(BRANCHES[adj.lunar.hourBranch]).toBe('巳');
    expect(adj.lunar).toMatchObject({ year: 2024, month: 1, day: 11 });
  });
});
