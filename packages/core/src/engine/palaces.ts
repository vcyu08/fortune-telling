/** Palaces (PLAN.md §4.3). */
import { YIN, back, fwd, toBranch, toStem } from '../cycles';
import type { Branch, PalaceRole, Stem } from '../types';
import { PALACE_ROLES } from '../types';

/** The branch where the birth month lands: 寅 is month 1, counting forward. */
export function monthPosition(month: number): Branch {
  return fwd(YIN, month - 1);
}

/** 命宮: from the month position, count backward by the hour index. */
export function lifePalace(month: number, hourBranch: Branch): Branch {
  return back(monthPosition(month), hourBranch);
}

/** 身宮: from the month position, count forward by the hour index. */
export function bodyPalace(month: number, hourBranch: Branch): Branch {
  return fwd(monthPosition(month), hourBranch);
}

/** Stem of the 寅 palace (五虎遁): 甲己→丙, 乙庚→戊, 丙辛→庚, 丁壬→壬, 戊癸→甲. */
export function yinPalaceStem(yearStem: Stem): Stem {
  return toStem((yearStem % 5) * 2 + 2);
}

/** Palace stem: start from 寅 and increment clockwise (子 and 丑 come last). */
export function palaceStem(yearStem: Stem, branch: Branch): Stem {
  return toStem(yinPalaceStem(yearStem) + toBranch(branch - YIN));
}

/** Palace role at a branch: roles run counter-clockwise from the Life palace. */
export function palaceRole(life: Branch, branch: Branch): PalaceRole {
  return PALACE_ROLES[toBranch(life - branch)]!;
}
