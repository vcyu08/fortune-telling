/**
 * Placement tables for the auxiliary stars and masters (PLAN.md §4.6, §4.9).
 * Branch indices: 子0 丑1 寅2 卯3 辰4 巳5 午6 未7 申8 酉9 戌10 亥11.
 */
import type { Branch, StarId } from '../types';

const b = (...xs: number[]) => xs as Branch[];

/** 祿存 by year stem: 甲寅 乙卯 丙巳 丁午 戊巳 己午 庚申 辛酉 壬亥 癸子. */
export const LUCUN_BY_STEM = b(2, 3, 5, 6, 5, 6, 8, 9, 11, 0);

/** 天魁 / 天鉞 by year stem: 甲戊庚 丑未, 乙己 子申, 丙丁 亥酉, 辛 午寅, 壬癸 卯巳. */
export const KUI_STANDARD = b(1, 0, 11, 11, 1, 0, 1, 6, 3, 3);
export const YUE_STANDARD = b(7, 8, 9, 9, 7, 8, 7, 2, 5, 5);
/**
 * Variant (庚辛逢馬虎): 庚 takes 午 / 寅 like 辛. UNVERIFIED which of 午/寅 is Kui
 * for 庚 in this lineage; see docs/rules.md.
 */
export const KUI_VARIANT = KUI_STANDARD.map((x, stem) => (stem === 6 ? 6 : x)) as Branch[];
export const YUE_VARIANT = YUE_STANDARD.map((x, stem) => (stem === 6 ? 2 : x)) as Branch[];

/**
 * Year-branch triads, keyed by branch % 4:
 * 0 = 申子辰, 1 = 巳酉丑, 2 = 寅午戌, 3 = 亥卯未.
 */
export const triadOf = (branch: Branch) => branch % 4;

/** 天馬: 申子辰→寅, 巳酉丑→亥, 寅午戌→申, 亥卯未→巳. */
export const TIANMA_BY_TRIAD = b(2, 11, 8, 5);

/** 火星 / 鈴星 starting branch (for the Zi hour), then count forward by hour. */
export const HUOXING_START_BY_TRIAD = b(2, 3, 1, 9);
export const LINGXING_START_BY_TRIAD = b(10, 10, 3, 10);

/** 小限 starting branch: 申子辰→戌, 巳酉丑→未, 寅午戌→辰, 亥卯未→丑. */
export const SMALL_LIMIT_START_BY_TRIAD = b(10, 7, 4, 1);

/** 命主 by the Life palace branch. */
export const LIFE_MASTER_BY_BRANCH: readonly StarId[] = [
  'tanlang', // 子
  'jumen', // 丑
  'lucun', // 寅
  'wenqu', // 卯
  'lianzhen', // 辰
  'wuqu', // 巳
  'pojun', // 午
  'wuqu', // 未
  'lianzhen', // 申
  'wenqu', // 酉
  'lucun', // 戌
  'jumen', // 亥
];

/** 身主 by the year branch. */
export const BODY_MASTER_BY_BRANCH: readonly StarId[] = [
  'huoxing', // 子
  'tianxiang', // 丑
  'tianliang', // 寅
  'tiantong', // 卯
  'wenchang', // 辰
  'tianji', // 巳
  'huoxing', // 午
  'tianxiang', // 未
  'tianliang', // 申
  'tiantong', // 酉
  'wenchang', // 戌
  'tianji', // 亥
];
