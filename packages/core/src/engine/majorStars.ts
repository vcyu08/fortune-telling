/** The 14 major stars (PLAN.md §4.5). */
import { YIN, back, fwd, toBranch } from '../cycles';
import type { Branch, BureauNumber, MajorStarId } from '../types';

/**
 * 紫微 from the bureau number n and lunar day d: find the smallest x ≥ 0 with
 * (d + x) divisible by n, q = (d + x) / n. Start at 寅 and move q − 1 steps
 * forward; then move back x steps if x is odd, forward x steps if x is even.
 */
export function ziweiPosition(bureau: BureauNumber, lunarDay: number): Branch {
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > 30) {
    throw new RangeError(`Invalid lunar day ${lunarDay}`);
  }
  const x = (bureau - (lunarDay % bureau)) % bureau;
  const q = (lunarDay + x) / bureau;
  const base = fwd(YIN, q - 1);
  return x % 2 === 1 ? back(base, x) : fwd(base, x);
}

/** 天府 mirrors 紫微 across the 寅–申 axis. */
export function tianfuPosition(ziwei: Branch): Branch {
  return toBranch(4 - ziwei);
}

/** Offsets from 紫微 (counter-clockwise) and from 天府 (clockwise). */
const ZIWEI_GROUP: readonly [MajorStarId, number][] = [
  ['ziwei', 0],
  ['tianji', 1],
  ['taiyang', 3],
  ['wuqu', 4],
  ['tiantong', 5],
  ['lianzhen', 8],
];
const TIANFU_GROUP: readonly [MajorStarId, number][] = [
  ['tianfu', 0],
  ['taiyin', 1],
  ['tanlang', 2],
  ['jumen', 3],
  ['tianxiang', 4],
  ['tianliang', 5],
  ['qisha', 6],
  ['pojun', 10],
];

export function placeMajorStars(bureau: BureauNumber, lunarDay: number): Map<MajorStarId, Branch> {
  const ziwei = ziweiPosition(bureau, lunarDay);
  const tianfu = tianfuPosition(ziwei);
  const out = new Map<MajorStarId, Branch>();
  for (const [id, n] of ZIWEI_GROUP) out.set(id, back(ziwei, n));
  for (const [id, n] of TIANFU_GROUP) out.set(id, fwd(tianfu, n));
  return out;
}
