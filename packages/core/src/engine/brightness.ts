/** Brightness lookup (PLAN.md §4.8). */
import { YIN, toBranch } from '../cycles';
import { QUANSHU_BRIGHTNESS } from '../tables/brightness';
import type { Branch, Brightness, StarId } from '../types';

export function brightnessOf(star: StarId, branch: Branch): Brightness | undefined {
  return QUANSHU_BRIGHTNESS[star]?.[toBranch(branch - YIN)] ?? undefined;
}
