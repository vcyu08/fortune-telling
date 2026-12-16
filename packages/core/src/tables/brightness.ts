import type { Brightness, StarId } from '../types';

/**
 * Brightness (廟旺得利平不陷) by palace branch, each row listed from 寅 to 丑
 * (寅 卯 辰 巳 午 未 申 酉 戌 亥 子 丑), as most printed tables do.
 * null = the star never sits there, or no rating is given.
 *
 * Two cells were checked against iztro and adopted from it because my own
 * reading was uncertain: 太陽 in 酉 (平) and 太陰 in 酉 (旺). See docs/rules.md.
 */
type Row = readonly (Brightness | null)[];

// prettier-ignore
const M = 'miao', W = 'wang', D = 'de', L = 'li', P = 'ping', B = 'bu', X = 'xian';

// prettier-ignore
export const QUANSHU_BRIGHTNESS: Partial<Record<StarId, Row>> = {
  //          寅 卯 辰 巳 午 未 申 酉 戌 亥 子 丑
  ziwei:     [W, W, D, W, M, M, W, W, D, W, P, M],
  tianji:    [D, W, L, P, M, X, D, W, L, P, M, X],
  taiyang:   [W, M, W, W, W, D, D, P, B, X, X, B],
  wuqu:      [D, L, M, P, W, M, D, L, M, P, W, M],
  tiantong:  [L, P, P, M, X, B, W, P, P, M, W, B],
  lianzhen:  [M, P, L, X, P, L, M, P, L, X, P, L],
  tianfu:    [M, D, M, D, W, M, D, W, M, D, M, M],
  taiyin:    [W, X, X, X, B, B, L, W, W, M, M, M],
  tanlang:   [P, L, M, X, W, M, P, L, M, X, W, M],
  jumen:     [M, M, X, W, W, B, M, M, X, W, W, B],
  tianxiang: [M, X, D, D, M, D, M, X, D, D, M, M],
  tianliang: [M, M, M, X, M, W, X, D, M, X, M, W],
  qisha:     [M, W, M, P, W, M, M, W, M, P, W, M],
  pojun:     [D, X, W, P, M, W, D, X, W, P, M, W],
  wenchang:  [X, L, D, M, X, L, D, M, X, L, D, M],
  wenqu:     [P, W, D, M, X, W, D, M, X, W, D, M],
  huoxing:   [M, L, X, D, M, L, X, D, M, L, X, D],
  lingxing:  [M, L, X, D, M, L, X, D, M, L, X, D],
  qingyang:  [null, X, M, null, X, M, null, X, M, null, X, M],
  tuoluo:    [X, null, M, X, null, M, X, null, M, X, null, M],
};
