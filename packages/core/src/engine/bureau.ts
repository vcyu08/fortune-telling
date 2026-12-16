/** Five Element Bureau (PLAN.md §4.4). */
import { BUREAU_NUMBER, NAYIN_ELEMENTS } from '../tables/nayin';
import type { Branch, BureauElement, BureauNumber, Stem } from '../types';

/** Position 0–59 of a stem-branch pair in the 60-cycle (stem and branch must share parity). */
export function sexagenaryIndex(stem: Stem, branch: Branch): number {
  if (stem % 2 !== branch % 2) {
    throw new RangeError(`Stem ${stem} and branch ${branch} do not form a valid pair`);
  }
  return (((6 * stem - 5 * branch) % 60) + 60) % 60;
}

export function bureauOf(
  stem: Stem,
  branch: Branch,
): { element: BureauElement; number: BureauNumber } {
  const element = NAYIN_ELEMENTS[Math.floor(sexagenaryIndex(stem, branch) / 2)]!;
  return { element, number: BUREAU_NUMBER[element] };
}
