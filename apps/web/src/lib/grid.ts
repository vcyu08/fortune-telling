import type { Branch } from '@zwds/core';

/**
 * Where each branch sits on the traditional 4 × 4 square (1-based row, col).
 * 巳 午 未 申 across the top, 寅 丑 子 亥 across the bottom; the centre 2 × 2
 * holds the birth details.
 */
export const GRID_POSITION: Record<Branch, { row: number; col: number }> = {
  5: { row: 1, col: 1 },
  6: { row: 1, col: 2 },
  7: { row: 1, col: 3 },
  8: { row: 1, col: 4 },
  4: { row: 2, col: 1 },
  9: { row: 2, col: 4 },
  3: { row: 3, col: 1 },
  10: { row: 3, col: 4 },
  2: { row: 4, col: 1 },
  1: { row: 4, col: 2 },
  0: { row: 4, col: 3 },
  11: { row: 4, col: 4 },
};

/** Branches in reading order (row by row), for DOM order. */
export const BRANCHES_IN_READING_ORDER: Branch[] = (
  Object.keys(GRID_POSITION) as unknown as string[]
)
  .map((k) => Number(k) as Branch)
  .sort((a, b) => {
    const pa = GRID_POSITION[a];
    const pb = GRID_POSITION[b];
    return pa.row - pb.row || pa.col - pb.col;
  });

/**
 * The point on a cell's edge nearest the chart centre, in a 0–100 square.
 * Lines between palaces start here so they run through the centre panel
 * instead of across other palaces.
 */
export function innerAnchor(branch: Branch): { x: number; y: number } {
  const { row, col } = GRID_POSITION[branch];
  const centre = (i: number) => (i - 0.5) * 25;
  return {
    x: col === 1 ? 25 : col === 4 ? 75 : centre(col),
    y: row === 1 ? 25 : row === 4 ? 75 : centre(row),
  };
}
