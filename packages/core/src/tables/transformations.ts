import type { TransformationTable } from '../types';

/**
 * Four Transformations by stem, [Lu, Quan, Ke, Ji] (PLAN.md §4.7).
 * `quanshu` (紫微斗數全書) is the default preset.
 */
export const QUANSHU_TRANSFORMATIONS: TransformationTable = [
  ['lianzhen', 'pojun', 'wuqu', 'taiyang'], // 甲
  ['tianji', 'tianliang', 'ziwei', 'taiyin'], // 乙
  ['tiantong', 'tianji', 'wenchang', 'lianzhen'], // 丙
  ['taiyin', 'tiantong', 'tianji', 'jumen'], // 丁
  ['tanlang', 'taiyin', 'youbi', 'tianji'], // 戊
  ['wuqu', 'tanlang', 'tianliang', 'wenqu'], // 己
  ['taiyang', 'wuqu', 'taiyin', 'tiantong'], // 庚
  ['jumen', 'taiyang', 'wenqu', 'wenchang'], // 辛
  ['tianliang', 'ziwei', 'zuofu', 'wuqu'], // 壬
  ['pojun', 'jumen', 'taiyin', 'tanlang'], // 癸
];

/**
 * `zhongzhou` (王亭之, 中州派). UNVERIFIED: differs from quanshu at 庚 only, as
 * currently understood (陽武府同). Check against the primary source before this
 * preset ships; see docs/rules.md.
 */
export const ZHONGZHOU_TRANSFORMATIONS: TransformationTable = QUANSHU_TRANSFORMATIONS.map(
  (row, stem) => (stem === 6 ? (['taiyang', 'wuqu', 'tianfu', 'tiantong'] as const) : row),
);
