/**
 * Moving-star tables for the decade and annual overlays (PLAN.md §4.10).
 * 祿 羊 陀 魁 鉞 馬 鸞 喜 reuse the natal rules; 昌 曲 follow their own
 * stem tables.
 */
import type { Branch } from '../types';

const b = (...xs: number[]) => xs as Branch[];

/** 流昌 by stem: 甲巳 乙午 丙申 丁酉 戊申 己酉 庚亥 辛子 壬寅 癸卯. */
export const MOVING_CHANG_BY_STEM = b(5, 6, 8, 9, 8, 9, 11, 0, 2, 3);

/** 流曲 by stem: 甲酉 乙申 丙午 丁巳 戊午 己巳 庚卯 辛寅 壬子 癸亥. */
export const MOVING_QU_BY_STEM = b(9, 8, 6, 5, 6, 5, 3, 2, 0, 11);

/**
 * 童限 (child limit) before the first decade: age 1 Life, 2 Wealth, 3 Health,
 * 4 Spouse, 5 Fortune, 6 Career.
 */
export const CHILD_LIMIT_ROLES = [
  'life',
  'wealth',
  'health',
  'spouse',
  'fortune',
  'career',
] as const;
