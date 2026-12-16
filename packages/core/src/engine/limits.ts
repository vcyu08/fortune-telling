/** Decades and small limits (PLAN.md §4.10, steps 21–22). Ages are 虛歲. */
import { back, fwd, isYang } from '../cycles';
import { SMALL_LIMIT_START_BY_TRIAD, triadOf } from '../tables/stars';
import type { Branch, BureauNumber, Stem } from '../types';

export const MAX_AGE = 120;

/** Yang-year males and yin-year females move clockwise; the others counter-clockwise. */
export function decadesClockwise(yearStem: Stem, gender: 'male' | 'female'): boolean {
  return isYang(yearStem) === (gender === 'male');
}

/** Decade age range for every branch. The first decade is in the Life palace. */
export function decades(
  lifePalace: Branch,
  bureau: BureauNumber,
  clockwise: boolean,
): Map<Branch, { startAge: number; endAge: number }> {
  const out = new Map<Branch, { startAge: number; endAge: number }>();
  for (let i = 0; i < 12; i++) {
    const branch = clockwise ? fwd(lifePalace, i) : back(lifePalace, i);
    const startAge = bureau + 10 * i;
    out.set(branch, { startAge, endAge: startAge + 9 });
  }
  return out;
}

/** Small-limit ages (1 … MAX_AGE) for every branch. Males count clockwise, females back. */
export function smallLimits(yearBranch: Branch, gender: 'male' | 'female'): Map<Branch, number[]> {
  const start = SMALL_LIMIT_START_BY_TRIAD[triadOf(yearBranch)]!;
  const out = new Map<Branch, number[]>();
  for (let age = 1; age <= MAX_AGE; age++) {
    const branch = gender === 'male' ? fwd(start, age - 1) : back(start, age - 1);
    out.set(branch, [...(out.get(branch) ?? []), age]);
  }
  return out;
}
