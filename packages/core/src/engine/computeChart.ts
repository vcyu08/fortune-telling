/**
 * computeChart(input, ruleset) → Chart (PLAN.md §2, §4).
 * Pure and deterministic: no I/O, no clock, no randomness.
 */
import { calendarFacts, lunarToSolar } from '../calendar/lunar';
import {
  HOUR_BOUNDARIES,
  fieldsOf,
  formatLocal,
  normalizeTime,
  parseDate,
  parseTime,
  utcMs,
} from '../calendar/time';
import { toBranch } from '../cycles';
import { rulesetWarnings } from '../rules/presets';
import type {
  Branch,
  Chart,
  ChartInput,
  NormalizedTime,
  Palace,
  Ruleset,
  StarId,
  StarPlacement,
} from '../types';
import { AUX_STARS, MAJOR_STARS } from '../types';
import { placeAuxStars } from './auxStars';
import { brightnessOf } from './brightness';
import { bureauOf } from './bureau';
import { decades, decadesClockwise, smallLimits } from './limits';
import { placeMajorStars } from './majorStars';
import { bodyMaster, lifeMaster } from './masters';
import { bodyPalace, lifePalace, palaceRole, palaceStem } from './palaces';
import { transformationTable, transformationsFor } from './transformations';

/** Star order inside a palace: major stars first, then auxiliary stars. */
const STAR_ORDER: readonly StarId[] = [...MAJOR_STARS, ...AUX_STARS];

function solarDateOf(input: ChartInput) {
  const { birth } = input;
  return birth.calendar === 'solar'
    ? parseDate(birth.date)
    : lunarToSolar(birth.year, birth.month, birth.day, birth.isLeapMonth);
}

/** Build the chart once the calendar date and hour branch are fixed. */
function buildChart(
  input: ChartInput,
  ruleset: Ruleset,
  calendarDate: { year: number; month: number; day: number },
  time: { hour: number; minute: number },
  hourBranch: Branch,
  normalized: NormalizedTime | null,
  warnings: string[],
): Chart {
  if (ruleset.brightnessTable !== 'quanshu') {
    warnings.push(
      'The zhongzhou brightness table is not available yet; the quanshu table was used.',
    );
  }
  const facts = calendarFacts(calendarDate, time, hourBranch, ruleset);
  const { yearStem, yearBranch, chartMonth } = facts;

  const life = lifePalace(chartMonth, hourBranch);
  const body = bodyPalace(chartMonth, hourBranch);
  const bureau = bureauOf(palaceStem(yearStem, life), life);

  const positions = new Map<StarId, Branch>([
    ...placeMajorStars(bureau.number, facts.lunar.day),
    ...placeAuxStars({ yearStem, yearBranch, month: chartMonth, hourBranch }, ruleset),
  ]);
  const transformed = transformationsFor(yearStem, transformationTable(ruleset));
  const decadeMap = decades(life, bureau.number, decadesClockwise(yearStem, input.gender));
  const smallLimitMap = smallLimits(yearBranch, input.gender);

  const palaces: Palace[] = [];
  for (let i = 0; i < 12; i++) {
    const branch = toBranch(i);
    const stars: StarPlacement[] = [];
    for (const id of STAR_ORDER) {
      if (positions.get(id) !== branch) continue;
      const placement: StarPlacement = { id };
      const brightness = brightnessOf(id, branch);
      if (brightness) placement.brightness = brightness;
      const transformation = transformed.get(id);
      if (transformation) placement.transformation = transformation;
      stars.push(placement);
    }
    palaces.push({
      branch,
      stem: palaceStem(yearStem, branch),
      role: palaceRole(life, branch),
      isBodyPalace: branch === body,
      stars,
      decade: decadeMap.get(branch)!,
      smallLimitAges: smallLimitMap.get(branch) ?? [],
    });
  }

  return {
    input,
    ruleset,
    time: normalized,
    pillars: facts.pillars,
    lunar: { ...facts.lunar, hourBranch },
    chartMonth,
    bureau,
    lifePalace: life,
    bodyPalace: body,
    lifeMaster: lifeMaster(life),
    bodyMaster: bodyMaster(yearBranch),
    palaces,
    warnings,
  };
}

/** Compute a natal chart. Throws RangeError for invalid input or an unknown birth time. */
export function computeChart(input: ChartInput, ruleset: Ruleset): Chart {
  if (input.time === undefined) {
    throw new RangeError('Birth time is unknown: use computeCandidateCharts() instead');
  }
  const warnings = rulesetWarnings(ruleset);
  const n = normalizeTime(
    solarDateOf(input),
    parseTime(input.time),
    input.tz,
    input.location,
    ruleset,
  );
  warnings.push(...n.warnings);

  const normalized: NormalizedTime = {
    used: formatLocal(n.used),
    dstCorrectionMinutes: n.dstCorrectionMinutes,
    nearHourBoundary: n.nearHourBoundary,
    lateZiShift: n.lateZiShift,
  };
  if (n.trueSolarCorrectionMinutes !== undefined) {
    normalized.trueSolarCorrectionMinutes = n.trueSolarCorrectionMinutes;
  }
  // After a late-Zi shift the calendar day starts at midnight.
  const time = n.lateZiShift
    ? { hour: 0, minute: 0 }
    : { hour: n.used.hour, minute: n.used.minute };
  return buildChart(input, ruleset, n.calendarDate, time, n.hourBranch, normalized, warnings);
}

/**
 * The 12 candidate charts for an unknown birth time, one per hour branch
 * (PLAN.md §6). Index i is the chart for hour branch i; Zi is the early Zi hour,
 * so the date never shifts. Time corrections do not apply.
 */
export function computeCandidateCharts(input: ChartInput, ruleset: Ruleset): Chart[] {
  const date = solarDateOf(input);
  return Array.from({ length: 12 }, (_, i) => {
    const hourBranch = toBranch(i);
    const hour = i === 0 ? 0 : 2 * i - 1;
    return buildChart(
      input,
      ruleset,
      date,
      { hour, minute: 30 },
      hourBranch,
      null,
      rulesetWarnings(ruleset),
    );
  });
}

/**
 * When the birth time is near an hour boundary, the chart for the hour on the
 * other side of it (PLAN.md §10), computed for 15 minutes past the boundary.
 * Returns null when the time is not near a boundary or is unknown.
 */
export function computeAdjacentHourChart(input: ChartInput, ruleset: Ruleset): Chart | null {
  if (input.time === undefined) return null;
  const chart = computeChart(input, ruleset);
  if (!chart.time?.nearHourBoundary) return null;

  const used = chart.time.used; // "YYYY-MM-DD HH:MM", after DST and true-solar corrections
  const minutes = Number(used.slice(11, 13)) * 60 + Number(used.slice(14, 16));
  const boundaries = [...HOUR_BOUNDARIES, ...(ruleset.lateZiHour === 'sameDay' ? [0, 1440] : [])];
  const nearest = boundaries.reduce((a, b) =>
    Math.abs(minutes - b) < Math.abs(minutes - a) ? b : a,
  );
  const target = minutes < nearest ? nearest + 15 : nearest - 15;

  // Shift the clock time given by the same amount; the corrections barely change in 25 minutes.
  const date = solarDateOf(input);
  const time = parseTime(input.time);
  const shifted = fieldsOf(
    utcMs(date.year, date.month, date.day, time.hour, time.minute + (target - minutes)),
  );
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return computeChart(
    {
      ...input,
      birth: {
        calendar: 'solar',
        date: `${p(shifted.year, 4)}-${p(shifted.month)}-${p(shifted.day)}`,
      },
      time: `${p(shifted.hour)}:${p(shifted.minute)}`,
    },
    ruleset,
  );
}
