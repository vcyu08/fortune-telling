import { toBranch, type Branch } from '@zwds/core';

/**
 * 三方四正 (Three Directions and Four Squares): a palace, the palace opposite,
 * and the two palaces in trine with it.
 */
export interface ThreeSquares {
  self: Branch;
  opposite: Branch;
  trines: [Branch, Branch];
}

export function threeSquares(self: Branch): ThreeSquares {
  return {
    self,
    opposite: toBranch(self + 6),
    trines: [toBranch(self + 4), toBranch(self + 8)],
  };
}

export type Highlight = 'self' | 'opposite' | 'trine' | null;

export function highlightOf(selected: Branch | null, branch: Branch): Highlight {
  if (selected === null) return null;
  const s = threeSquares(selected);
  if (branch === s.self) return 'self';
  if (branch === s.opposite) return 'opposite';
  if (s.trines.includes(branch)) return 'trine';
  return null;
}
