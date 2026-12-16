import type { Ruleset } from '../types';

/**
 * Default preset (PLAN.md §10): 紫微斗數全書 transformations, Lunar New Year
 * year boundary, lunar months, leap months split at day 15.
 */
export const DEFAULT_RULESET: Readonly<Ruleset> = Object.freeze({
  yearBoundary: 'lunarNewYear',
  monthBoundary: 'lunar',
  leapMonth: 'splitAt15',
  lateZiHour: 'nextDay',
  trueSolarTime: false,
  transformations: 'quanshu',
  kuiYue: 'standard',
  brightnessTable: 'quanshu',
});

/** Schools that start the year at Li Chun also count months by solar terms. */
export function rulesetWarnings(r: Ruleset): string[] {
  const warnings: string[] = [];
  if (r.yearBoundary === 'liChun' && r.monthBoundary === 'lunar') {
    warnings.push(
      'Li Chun year boundary is normally paired with solar-term months; this ruleset mixes it with lunar months.',
    );
  }
  return warnings;
}

/** A named school preset (PLAN.md §4.7, §10). Presets are named after their source. */
export interface SchoolPreset {
  id: 'quanshu' | 'zhongzhou';
  name: string;
  zh: string;
  source: string;
  /** False until every differing cell is checked against the source (docs/rules.md). */
  verified: boolean;
  ruleset: Readonly<Ruleset>;
}

export const SCHOOL_PRESETS: readonly SchoolPreset[] = Object.freeze([
  {
    id: 'quanshu',
    name: 'Quanshu',
    zh: '全書',
    source: '紫微斗數全書 (Complete Book of Zi Wei Dou Shu)',
    verified: true,
    ruleset: DEFAULT_RULESET,
  },
  {
    id: 'zhongzhou',
    name: 'Zhongzhou',
    zh: '中州',
    source: '王亭之, 中州派',
    verified: false,
    ruleset: Object.freeze({
      ...DEFAULT_RULESET,
      transformations: 'zhongzhou',
      brightnessTable: 'zhongzhou',
    } as const),
  },
]);

/**
 * Settings that belong to a school. True solar time is left out: it is about how
 * precise the birth time is, not a school's rule.
 */
const SCHOOL_KEYS = [
  'yearBoundary',
  'monthBoundary',
  'leapMonth',
  'lateZiHour',
  'transformations',
  'kuiYue',
  'brightnessTable',
] as const satisfies readonly (keyof Ruleset)[];

/** The preset a ruleset matches, or null when it has been customised. */
export function presetOf(r: Ruleset): SchoolPreset | null {
  return SCHOOL_PRESETS.find((p) => SCHOOL_KEYS.every((k) => p.ruleset[k] === r[k])) ?? null;
}

/** Apply a preset's school settings, keeping the person's true-solar-time choice. */
export function applyPreset(r: Ruleset, preset: SchoolPreset): Ruleset {
  return { ...preset.ruleset, trueSolarTime: r.trueSolarTime };
}
