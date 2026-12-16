/** Auxiliary and malefic stars, v1 set (PLAN.md §4.6). */
import { CHEN, HAI, MAO, XU, back, fwd } from '../cycles';
import {
  HUOXING_START_BY_TRIAD,
  KUI_STANDARD,
  KUI_VARIANT,
  LINGXING_START_BY_TRIAD,
  LUCUN_BY_STEM,
  TIANMA_BY_TRIAD,
  YUE_STANDARD,
  YUE_VARIANT,
  triadOf,
} from '../tables/stars';
import type { AuxStarId, Branch, Ruleset, Stem } from '../types';

export interface AuxInput {
  yearStem: Stem;
  yearBranch: Branch;
  month: number;
  hourBranch: Branch;
}

export function placeAuxStars(
  { yearStem, yearBranch, month, hourBranch }: AuxInput,
  ruleset: Pick<Ruleset, 'kuiYue'>,
): Map<AuxStarId, Branch> {
  const triad = triadOf(yearBranch);
  const lucun = LUCUN_BY_STEM[yearStem]!;
  const kui = ruleset.kuiYue === 'variant' ? KUI_VARIANT : KUI_STANDARD;
  const yue = ruleset.kuiYue === 'variant' ? YUE_VARIANT : YUE_STANDARD;
  const hongluan = back(MAO, yearBranch);

  return new Map<AuxStarId, Branch>([
    // By hour
    ['wenchang', back(XU, hourBranch)],
    ['wenqu', fwd(CHEN, hourBranch)],
    ['dijie', fwd(HAI, hourBranch)],
    ['dikong', back(HAI, hourBranch)],
    ['huoxing', fwd(HUOXING_START_BY_TRIAD[triad]!, hourBranch)],
    ['lingxing', fwd(LINGXING_START_BY_TRIAD[triad]!, hourBranch)],
    // By month
    ['zuofu', fwd(CHEN, month - 1)],
    ['youbi', back(XU, month - 1)],
    // By year stem
    ['lucun', lucun],
    ['qingyang', fwd(lucun, 1)],
    ['tuoluo', back(lucun, 1)],
    ['tiankui', kui[yearStem]!],
    ['tianyue', yue[yearStem]!],
    // By year branch
    ['tianma', TIANMA_BY_TRIAD[triad]!],
    ['hongluan', hongluan],
    ['tianxi', fwd(hongluan, 6)],
  ]);
}
