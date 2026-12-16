/** Four Transformations (PLAN.md §4.7). */
import { QUANSHU_TRANSFORMATIONS, ZHONGZHOU_TRANSFORMATIONS } from '../tables/transformations';
import type { Ruleset, Stem, StarId, Transformation, TransformationTable } from '../types';
import { TRANSFORMATIONS } from '../types';

export function transformationTable(ruleset: Ruleset): TransformationTable {
  switch (ruleset.transformations) {
    case 'quanshu':
      return QUANSHU_TRANSFORMATIONS;
    case 'zhongzhou':
      return ZHONGZHOU_TRANSFORMATIONS;
    case 'custom':
      if (!ruleset.customTransformations || ruleset.customTransformations.length !== 10) {
        throw new RangeError('Custom transformations need a table with one row per stem (10 rows)');
      }
      return ruleset.customTransformations;
  }
}

/** Which star takes which transformation for a stem. */
export function transformationsFor(
  stem: Stem,
  table: TransformationTable,
): Map<StarId, Transformation> {
  const row = table[stem]!;
  return new Map(row.map((star, i) => [star, TRANSFORMATIONS[i]!]));
}
