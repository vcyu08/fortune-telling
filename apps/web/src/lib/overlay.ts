/**
 * View helpers for the decade and annual overlays (PLAN.md §6, Phase 3).
 */
import {
  PALACE_TERMS,
  birthYearOf,
  type Branch,
  type Chart,
  type Horoscope,
  type LabelMode,
  type MovingStarId,
  type PalaceRole,
  type StarId,
  type Transformation,
} from '@zwds/core';
import { palaceLabel } from './labels';

export type Layer = 'decade' | 'year';

export const MAX_AGE = 120;

/** What the overlays put on one palace. */
export interface PalaceOverlay {
  decadeRole: PalaceRole;
  annualRole: PalaceRole;
  isSmallLimit: boolean;
  moving: { id: MovingStarId; layer: Layer }[];
}

export interface OverlayTransformation {
  transformation: Transformation;
  layer: Layer;
}

/** Overlay transformations, keyed by the natal star they fall on. */
export type OverlayTransformations = Map<StarId, OverlayTransformation[]>;

export function overlayByBranch(h: Horoscope): PalaceOverlay[] {
  const out: PalaceOverlay[] = Array.from({ length: 12 }, (_, b) => ({
    decadeRole: h.decade.roles[b]!,
    annualRole: h.annual.roles[b]!,
    isSmallLimit: h.smallLimit === b,
    moving: [],
  }));
  for (const [layer, l] of [
    ['decade', h.decade],
    ['year', h.annual],
  ] as const) {
    for (const s of l.movingStars) out[s.branch]!.moving.push({ id: s.id, layer });
  }
  return out;
}

export function overlayTransformations(h: Horoscope): OverlayTransformations {
  const map: OverlayTransformations = new Map();
  for (const [layer, l] of [
    ['decade', h.decade],
    ['year', h.annual],
  ] as const) {
    for (const t of l.transformations) {
      const list = map.get(t.star) ?? [];
      list.push({ transformation: t.transformation, layer });
      map.set(t.star, list);
    }
  }
  return map;
}

/** The one-letter (or one-character) mark of a layer. */
export function layerMark(layer: Layer, mode: LabelMode): string {
  if (mode === 'zh') return layer === 'decade' ? '大' : '流';
  return layer === 'decade' ? 'D' : 'A';
}

/**
 * The mark on an overlay transformation badge. In Chinese it is 限 / 年, not
 * 大 / 流: 流祿 is the name of a moving star (annual Lu Cun), so a 流祿 badge
 * would be misread.
 */
export function badgeMark(layer: Layer, mode: LabelMode): string {
  if (mode === 'zh') return layer === 'decade' ? '限' : '年';
  return layerMark(layer, mode);
}

export function layerName(layer: Layer): string {
  return layer === 'decade' ? 'Decade' : 'Annual';
}

/** A palace's role in a layer, e.g. 大官 / "Career" (shown after the layer mark). */
export function overlayRoleLabel(role: PalaceRole, mode: LabelMode): string {
  return mode === 'zh' ? PALACE_TERMS[role].zhHant[0]! : palaceLabel(role, mode);
}

/** A stretch of life on the timeline: one decade, or the years before the first. */
export interface Period {
  kind: 'decade' | 'childLimit';
  startAge: number;
  endAge: number;
  /** The decade's palace; absent for the child-limit years. */
  branch?: Branch;
}

export function periodsOf(chart: Chart): Period[] {
  const decades = chart.palaces
    .map((p) => ({
      kind: 'decade' as const,
      startAge: p.decade.startAge,
      endAge: Math.min(p.decade.endAge, MAX_AGE),
      branch: p.branch,
    }))
    .filter((d) => d.startAge <= MAX_AGE)
    .sort((a, b) => a.startAge - b.startAge);
  const first = decades[0]!.startAge;
  return first > 1 ? [{ kind: 'childLimit', startAge: 1, endAge: first - 1 }, ...decades] : decades;
}

export function periodOfAge(periods: Period[], age: number): Period | undefined {
  return periods.find((p) => p.startAge <= age && age <= p.endAge);
}

/** Converts between the 虛歲 age and the year number for a chart. */
export function lifeYears(chart: Chart) {
  const birthYear = birthYearOf(chart);
  return {
    birthYear,
    yearOfAge: (age: number) => birthYear + age - 1,
    ageInYear: (year: number) => year - birthYear + 1,
    inRange: (year: number) => year >= birthYear && year < birthYear + MAX_AGE,
  };
}
