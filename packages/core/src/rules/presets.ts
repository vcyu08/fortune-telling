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
