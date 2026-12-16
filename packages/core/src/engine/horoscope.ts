/** Decade and annual overlays (PLAN.md §4.10, step 23). */
import { MAO, back, fwd, toBranch, toStem } from '../cycles';
import { CHILD_LIMIT_ROLES, MOVING_CHANG_BY_STEM, MOVING_QU_BY_STEM } from '../tables/moving';
import {
  KUI_STANDARD,
  KUI_VARIANT,
  LUCUN_BY_STEM,
  TIANMA_BY_TRIAD,
  YUE_STANDARD,
  YUE_VARIANT,
  triadOf,
} from '../tables/stars';
import type {
  Branch,
  Chart,
  Horoscope,
  MovingStarId,
  OverlayKind,
  OverlayLayer,
  Ruleset,
  StarId,
  Stem,
} from '../types';
import { palaceRole } from './palaces';
import { transformationTable, transformationsFor } from './transformations';
import { MAX_AGE } from './limits';

/** Moving stars for a layer's stem and branch. */
export function movingStars(
  stem: Stem,
  branch: Branch,
  ruleset: Pick<Ruleset, 'kuiYue'>,
): { id: MovingStarId; branch: Branch }[] {
  const lu = LUCUN_BY_STEM[stem]!;
  const kui = ruleset.kuiYue === 'variant' ? KUI_VARIANT : KUI_STANDARD;
  const yue = ruleset.kuiYue === 'variant' ? YUE_VARIANT : YUE_STANDARD;
  const luan = back(MAO, branch);
  return [
    { id: 'lu', branch: lu },
    { id: 'yang', branch: fwd(lu, 1) },
    { id: 'tuo', branch: back(lu, 1) },
    { id: 'chang', branch: MOVING_CHANG_BY_STEM[stem]! },
    { id: 'qu', branch: MOVING_QU_BY_STEM[stem]! },
    { id: 'kui', branch: kui[stem]! },
    { id: 'yue', branch: yue[stem]! },
    { id: 'ma', branch: TIANMA_BY_TRIAD[triadOf(branch)]! },
    { id: 'luan', branch: luan },
    { id: 'xi', branch: fwd(luan, 6) },
  ];
}

function layer(
  chart: Chart,
  kind: OverlayKind,
  lifePalace: Branch,
  stem: Stem,
  branch: Branch,
  ages: { startAge: number; endAge: number },
): OverlayLayer {
  const where = new Map<StarId, Branch>();
  for (const p of chart.palaces) for (const s of p.stars) where.set(s.id, p.branch);
  const transformations = [...transformationsFor(stem, transformationTable(chart.ruleset))].map(
    ([star, transformation]) => ({ star, transformation, branch: where.get(star)! }),
  );
  return {
    kind,
    lifePalace,
    stem,
    branch,
    roles: Array.from({ length: 12 }, (_, b) => palaceRole(lifePalace, toBranch(b))),
    transformations,
    movingStars: movingStars(stem, branch, chart.ruleset),
    ages,
  };
}

/** The Gregorian number of the birth year as the chart counts it (its year pillar). */
export function birthYearOf(chart: Chart): number {
  const { stem, branch } = chart.pillars.year;
  for (const y of [chart.lunar.year, chart.lunar.year - 1, chart.lunar.year + 1]) {
    if (toStem(y - 4) === stem && toBranch(y - 4) === branch) return y;
  }
  throw new Error('Year pillar does not match the lunar year');
}

/**
 * Overlays for a lunar year of life. Ages are 虛歲: 1 in the birth year.
 * Throws RangeError for years outside the person's ages 1–120.
 */
export function computeHoroscope(chart: Chart, year: number): Horoscope {
  const age = year - birthYearOf(chart) + 1;
  if (!Number.isInteger(year) || age < 1 || age > MAX_AGE) {
    throw new RangeError(`Year ${year} is outside ages 1–${MAX_AGE} for this chart`);
  }

  // Decade, or the child limit before the first decade starts.
  let decade: OverlayLayer;
  const inDecade = chart.palaces.find((p) => p.decade.startAge <= age && age <= p.decade.endAge);
  if (inDecade) {
    decade = layer(
      chart,
      'decade',
      inDecade.branch,
      inDecade.stem,
      inDecade.branch,
      inDecade.decade,
    );
  } else {
    const role = CHILD_LIMIT_ROLES[age - 1]!;
    const p = chart.palaces.find((x) => x.role === role)!;
    decade = layer(chart, 'childLimit', p.branch, p.stem, p.branch, { startAge: age, endAge: age });
  }

  const yearStem = toStem(year - 4);
  const yearBranch = toBranch(year - 4);
  const annual = layer(chart, 'year', yearBranch, yearStem, yearBranch, {
    startAge: age,
    endAge: age,
  });

  const smallLimit = chart.palaces.find((p) => p.smallLimitAges.includes(age))!.branch;

  return {
    year,
    age,
    yearPillar: { stem: yearStem, branch: yearBranch },
    decade,
    annual,
    smallLimit,
  };
}
