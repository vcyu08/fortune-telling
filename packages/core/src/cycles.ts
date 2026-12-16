import type { Branch, Stem } from './types';

/** Normalize any integer into a branch index (mod 12, always non-negative). */
export function toBranch(n: number): Branch {
  return (((n % 12) + 12) % 12) as Branch;
}

/** Normalize any integer into a stem index (mod 10, always non-negative). */
export function toStem(n: number): Stem {
  return (((n % 10) + 10) % 10) as Stem;
}

/** Move n steps clockwise (子 → 丑 → 寅 …) around the chart. */
export function fwd(b: Branch, n: number): Branch {
  return toBranch(b + n);
}

/** Move n steps counter-clockwise (子 → 亥 → 戌 …) around the chart. */
export function back(b: Branch, n: number): Branch {
  return toBranch(b - n);
}

/** Yang stems and branches have even indices. */
export function isYang(index: Stem | Branch): boolean {
  return index % 2 === 0;
}

/** Named branch indices, for readable placement rules. */
export const ZI = 0 as Branch;
export const CHOU = 1 as Branch;
export const YIN = 2 as Branch;
export const MAO = 3 as Branch;
export const CHEN = 4 as Branch;
export const SI = 5 as Branch;
export const WU = 6 as Branch;
export const WEI = 7 as Branch;
export const SHEN = 8 as Branch;
export const YOU = 9 as Branch;
export const XU = 10 as Branch;
export const HAI = 11 as Branch;
