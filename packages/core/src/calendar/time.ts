/**
 * Time normalization (PLAN.md §4.1). Everything here works on plain numbers so
 * it runs the same in every JS engine; time zones come from Intl (IANA tzdata).
 */
import type { Branch, Ruleset } from '../types';

export interface LocalDateTime {
  year: number;
  month: number; // 1–12
  day: number;
  hour: number; // 0–23
  minute: number;
}

const MS_PER_MINUTE = 60_000;

/** UTC epoch ms for the given fields, valid for any year (Date.UTC treats 0–99 as 1900s). */
export function utcMs(year: number, month: number, day: number, hour = 0, minute = 0, second = 0) {
  const d = new Date(0);
  // Set year, month and day together so that overflow (e.g. Dec 32) rolls into the right year.
  d.setUTCFullYear(year, month - 1, day);
  d.setUTCHours(hour, minute, second, 0);
  return d.getTime();
}

/** Read the UTC fields of an epoch ms value as a LocalDateTime. */
export function fieldsOf(ms: number): LocalDateTime {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function parseDate(date: string): { year: number; month: number; day: number } {
  const m = /^(-?\d{1,4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new RangeError(`Invalid date "${date}": expected YYYY-MM-DD`);
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = fieldsOf(utcMs(year, month, day));
  if (f.year !== year || f.month !== month || f.day !== day) {
    throw new RangeError(`Invalid date "${date}": no such day`);
  }
  return { year, month, day };
}

export function parseTime(time: string): { hour: number; minute: number } {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m) throw new RangeError(`Invalid time "${time}": expected HH:mm`);
  const [hour, minute] = [Number(m[1]), Number(m[2])];
  if (hour > 23 || minute > 59) throw new RangeError(`Invalid time "${time}"`);
  return { hour, minute };
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatterFor(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    // Throws RangeError for an unknown zone.
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      era: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(tz, f);
  }
  return f;
}

/** The zone's UTC offset in minutes at the given instant (may be fractional for LMT). */
export function zoneOffsetMinutes(ms: number, tz: string): number {
  const parts = formatterFor(tz).formatToParts(new Date(ms));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const era = parts.find((p) => p.type === 'era')?.value;
  const year = era === 'BC' || era === 'B' ? 1 - get('year') : get('year');
  const asUtc = utcMs(year, get('month'), get('day'), get('hour'), get('minute'), get('second'));
  // Intl drops milliseconds; compare at whole-second precision.
  return (asUtc - Math.floor(ms / 1000) * 1000) / MS_PER_MINUTE;
}

/** Convert a local civil time in a zone to a UTC instant. */
export function localToUtc(local: LocalDateTime, tz: string): number {
  const naive = utcMs(local.year, local.month, local.day, local.hour, local.minute);
  const guess = naive - zoneOffsetMinutes(naive, tz) * MS_PER_MINUTE;
  return naive - zoneOffsetMinutes(guess, tz) * MS_PER_MINUTE;
}

/** The zone's standard (non-DST) offset for the year: the smaller of January's and July's. */
export function standardOffsetMinutes(year: number, tz: string): number {
  return Math.min(
    zoneOffsetMinutes(utcMs(year, 1, 1), tz),
    zoneOffsetMinutes(utcMs(year, 7, 1), tz),
  );
}

/** Equation of time in minutes (NOAA approximation, accurate to about 30 seconds). */
export function equationOfTimeMinutes(utc: number): number {
  const d = new Date(utc);
  const startOfYear = utcMs(d.getUTCFullYear(), 1, 1);
  const dayOfYear = Math.floor((utc - startOfYear) / 86_400_000) + 1;
  const hour = d.getUTCHours() + d.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (hour - 12) / 24);
  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g))
  );
}

/** Hour branch index: 23:00–00:59 is Zi (0), 01:00–02:59 is Chou (1), … */
export function hourBranchOf(hour: number): Branch {
  return (hour === 23 ? 0 : Math.floor((hour + 1) / 2)) as Branch;
}

export interface NormalizeResult {
  /** The local time after DST and true solar corrections. */
  used: LocalDateTime;
  /** The calendar date to convert to lunar (may be the next day for late Zi). */
  calendarDate: { year: number; month: number; day: number };
  hourBranch: Branch;
  dstCorrectionMinutes: number;
  trueSolarCorrectionMinutes?: number;
  nearHourBoundary: boolean;
  lateZiShift: boolean;
  warnings: string[];
}

const BOUNDARY_WINDOW_MINUTES = 10;

/** Hour boundaries in minutes after midnight: 丑 starts at 01:00, …, 子 at 23:00. */
export const HOUR_BOUNDARIES: readonly number[] = [
  60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140, 1260, 1380,
];

export function normalizeTime(
  date: { year: number; month: number; day: number },
  time: { hour: number; minute: number },
  tz: string,
  location: { lat: number; lon: number } | undefined,
  ruleset: Ruleset,
): NormalizeResult {
  const warnings: string[] = [];
  const civil: LocalDateTime = { ...date, ...time };
  const utc = localToUtc(civil, tz);
  const offset = zoneOffsetMinutes(utc, tz);

  let used: LocalDateTime;
  let dstCorrectionMinutes = 0;
  let trueSolarCorrectionMinutes: number | undefined;

  if (ruleset.trueSolarTime && location) {
    // Apparent solar time depends only on the instant and the longitude.
    const solarOffset = location.lon * 4 + equationOfTimeMinutes(utc);
    used = fieldsOf(utc + solarOffset * MS_PER_MINUTE);
    trueSolarCorrectionMinutes = Math.round(solarOffset - offset);
  } else {
    if (ruleset.trueSolarTime) {
      warnings.push('True solar time is on but no birth location was given; it was not applied.');
    }
    const dst = offset - standardOffsetMinutes(civil.year, tz);
    if (dst > 0) {
      dstCorrectionMinutes = dst;
      warnings.push(
        `Daylight saving time was in effect; the birth time was moved back ${dst} minutes to standard time.`,
      );
    }
    used = fieldsOf(
      utcMs(civil.year, civil.month, civil.day, civil.hour, civil.minute) - dst * MS_PER_MINUTE,
    );
  }

  const minutes = used.hour * 60 + used.minute;
  const boundaries = [...HOUR_BOUNDARIES];
  if (ruleset.lateZiHour === 'sameDay') boundaries.push(0, 1440);
  const nearHourBoundary = boundaries.some((b) => Math.abs(minutes - b) <= BOUNDARY_WINDOW_MINUTES);
  if (nearHourBoundary) {
    warnings.push(
      'The birth time is within 10 minutes of an hour boundary; compare the chart for the adjacent hour.',
    );
  }

  const lateZiShift = used.hour === 23 && ruleset.lateZiHour === 'nextDay';
  const calendarDate = lateZiShift
    ? fieldsOf(utcMs(used.year, used.month, used.day + 1))
    : { year: used.year, month: used.month, day: used.day };

  const result: NormalizeResult = {
    used,
    calendarDate: { year: calendarDate.year, month: calendarDate.month, day: calendarDate.day },
    hourBranch: hourBranchOf(used.hour),
    dstCorrectionMinutes,
    nearHourBoundary,
    lateZiShift,
    warnings,
  };
  if (trueSolarCorrectionMinutes !== undefined) {
    result.trueSolarCorrectionMinutes = trueSolarCorrectionMinutes;
  }
  return result;
}

export function formatLocal(t: LocalDateTime): string {
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(t.year, 4)}-${p(t.month)}-${p(t.day)} ${p(t.hour)}:${p(t.minute)}`;
}
