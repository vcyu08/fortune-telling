/** Life and Body Masters (PLAN.md §4.9). */
import { BODY_MASTER_BY_BRANCH, LIFE_MASTER_BY_BRANCH } from '../tables/stars';
import type { Branch, StarId } from '../types';

export const lifeMaster = (lifePalace: Branch): StarId => LIFE_MASTER_BY_BRANCH[lifePalace]!;
export const bodyMaster = (yearBranch: Branch): StarId => BODY_MASTER_BY_BRANCH[yearBranch]!;
