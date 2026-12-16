/** Property tests over random valid inputs (PLAN.md §7.4). */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULESET,
  MAJOR_STARS,
  computeCandidateCharts,
  computeChart,
  toBranch,
} from '../src';
import type { Chart } from '../src';

const pad = (n: number) => String(n).padStart(2, '0');
const arbInput = fc.record({
  date: fc.date({
    min: new Date('1901-03-01T00:00:00Z'),
    max: new Date('2099-12-31T00:00:00Z'),
    noInvalidDate: true,
  }),
  hour: fc.integer({ min: 0, max: 23 }),
  minute: fc.integer({ min: 0, max: 59 }),
  gender: fc.constantFrom('male' as const, 'female' as const),
});

function chartFor(i: {
  date: Date;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
}): Chart {
  return computeChart(
    {
      birth: { calendar: 'solar', date: i.date.toISOString().slice(0, 10) },
      time: `${pad(i.hour)}:${pad(i.minute)}`,
      tz: 'UTC',
      gender: i.gender,
    },
    DEFAULT_RULESET,
  );
}

const posOf = (c: Chart, id: string) =>
  c.palaces.find((p) => p.stars.some((s) => s.id === id))!.branch;

describe('chart invariants', () => {
  it('holds for random births', () => {
    fc.assert(
      fc.property(arbInput, (i) => {
        const c = chartFor(i);
        // Exactly 14 major stars, each placed once.
        const majors = c.palaces
          .flatMap((p) => p.stars)
          .filter((s) => (MAJOR_STARS as readonly string[]).includes(s.id));
        expect(majors).toHaveLength(14);
        expect(new Set(majors.map((s) => s.id)).size).toBe(14);
        // 天府 mirrors 紫微.
        expect(posOf(c, 'tianfu')).toBe(toBranch(4 - posOf(c, 'ziwei')));
        // 擎羊 and 陀羅 flank 祿存.
        expect(posOf(c, 'qingyang')).toBe(toBranch(posOf(c, 'lucun') + 1));
        expect(posOf(c, 'tuoluo')).toBe(toBranch(posOf(c, 'lucun') - 1));
        // 12 distinct roles, indexed by branch.
        expect(new Set(c.palaces.map((p) => p.role)).size).toBe(12);
        c.palaces.forEach((p, b) => expect(p.branch).toBe(b));
        expect(c.palaces[c.lifePalace]!.role).toBe('life');
        // Decades cover 12 palaces with no gaps or overlaps.
        const starts = c.palaces.map((p) => p.decade.startAge).sort((a, b) => a - b);
        expect(starts).toEqual(Array.from({ length: 12 }, (_, k) => c.bureau.number + 10 * k));
        // Small-limit ages 1–120 each appear exactly once.
        const ages = c.palaces.flatMap((p) => p.smallLimitAges).sort((a, b) => a - b);
        expect(ages).toEqual(Array.from({ length: 120 }, (_, k) => k + 1));
        // Body palace is in one of the six allowed roles.
        expect(['life', 'spouse', 'wealth', 'travel', 'career', 'fortune']).toContain(
          c.palaces[c.bodyPalace]!.role,
        );
        // Exactly four transformed stars.
        expect(c.palaces.flatMap((p) => p.stars).filter((s) => s.transformation)).toHaveLength(4);
      }),
      { numRuns: 500 },
    );
  });

  it('is deterministic', () => {
    fc.assert(
      fc.property(arbInput, (i) => {
        expect(chartFor(i)).toEqual(chartFor(i));
      }),
      { numRuns: 50 },
    );
  });
});

describe('candidate charts for an unknown time', () => {
  const input = {
    birth: { calendar: 'solar' as const, date: '2024-02-20' },
    tz: 'UTC',
    gender: 'male' as const,
  };

  it('returns one chart per hour branch, matching a chart computed at that hour', () => {
    const candidates = computeCandidateCharts(input, DEFAULT_RULESET);
    expect(candidates).toHaveLength(12);
    candidates.forEach((c, i) => expect(c.lunar.hourBranch).toBe(i));
    const at10 = computeChart({ ...input, time: '10:00' }, DEFAULT_RULESET);
    expect(candidates[5]!.palaces).toEqual(at10.palaces);
  });

  it('computeChart refuses an unknown time', () => {
    expect(() => computeChart(input, DEFAULT_RULESET)).toThrow(/computeCandidateCharts/);
  });
});

describe('input validation', () => {
  const base = { tz: 'UTC', gender: 'male' as const, time: '10:00' };
  it.each([
    [{ ...base, birth: { calendar: 'solar' as const, date: '2024-02-30' } }, /no such day/],
    [{ ...base, birth: { calendar: 'solar' as const, date: '20240220' } }, /YYYY-MM-DD/],
    [
      { ...base, time: '25:00', birth: { calendar: 'solar' as const, date: '2024-02-20' } },
      /Invalid time/,
    ],
    [{ ...base, birth: { calendar: 'solar' as const, date: '1850-01-01' } }, /supported range/],
    [{ ...base, tz: 'Not/AZone', birth: { calendar: 'solar' as const, date: '2024-02-20' } }, /./],
  ])('rejects bad input %#', (input, message) => {
    expect(() => computeChart(input, DEFAULT_RULESET)).toThrow(message);
  });
});
