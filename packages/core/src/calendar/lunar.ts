/**
 * Calendar conversion (PLAN.md §4.2), backed by lunar-typescript.
 * Index conventions match ours: stem 0 = 甲, branch 0 = 子.
 */
import { Lunar, Solar } from 'lunar-typescript';
import { toBranch, toStem } from '../cycles';
import type { Branch, Pillar, Ruleset, Stem } from '../types';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

export interface CalendarFacts {
  lunar: { year: number; month: number; day: number; isLeap: boolean };
  yearStem: Stem;
  yearBranch: Branch;
  /** Month number 1–12 used to place the palaces. */
  chartMonth: number;
  pillars: Record<'year' | 'month' | 'day' | 'hour', Pillar>;
}

function checkYear(year: number) {
  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError(`Year ${year} is outside the supported range ${MIN_YEAR}–${MAX_YEAR}`);
  }
}

/** Convert a lunar date to the solar date it falls on. */
export function lunarToSolar(
  year: number,
  month: number,
  day: number,
  isLeapMonth: boolean,
): { year: number; month: number; day: number } {
  checkYear(year);
  if (month < 1 || month > 12 || day < 1 || day > 30) {
    throw new RangeError(`Invalid lunar date ${year}-${month}-${day}`);
  }
  let solar: Solar;
  try {
    solar = Lunar.fromYmd(year, isLeapMonth ? -month : month, day).getSolar();
  } catch {
    throw new RangeError(`Invalid lunar date ${year}-${isLeapMonth ? 'leap ' : ''}${month}-${day}`);
  }
  // The library can roll an invalid day 30 into the next month; reject that.
  const back = solar.getLunar();
  if (back.getDay() !== day || Math.abs(back.getMonth()) !== month) {
    throw new RangeError(`Invalid lunar date ${year}-${isLeapMonth ? 'leap ' : ''}${month}-${day}`);
  }
  return { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() };
}

/**
 * Hour stem from the day stem (五鼠遁): 甲己 → 甲子, 乙庚 → 丙子, 丙辛 → 戊子,
 * 丁壬 → 庚子, 戊癸 → 壬子.
 */
export function hourStem(dayStem: Stem, hourBranch: Branch): Stem {
  return toStem((dayStem % 5) * 2 + hourBranch);
}

/**
 * @param date the calendar date (already shifted for late Zi)
 * @param time the local time used, for moment-exact solar-term boundaries
 */
export function calendarFacts(
  date: { year: number; month: number; day: number },
  time: { hour: number; minute: number },
  hourBranch: Branch,
  ruleset: Ruleset,
): CalendarFacts {
  checkYear(date.year);
  const lunar = Solar.fromYmdHms(
    date.year,
    date.month,
    date.day,
    time.hour,
    time.minute,
    0,
  ).getLunar();

  const rawMonth = lunar.getMonth();
  const isLeap = rawMonth < 0;
  const month = Math.abs(rawMonth);
  const day = lunar.getDay();

  const byLiChun = ruleset.yearBoundary === 'liChun';
  const yearStem = toStem(byLiChun ? lunar.getYearGanIndexExact() : lunar.getYearGanIndex());
  const yearBranch = toBranch(byLiChun ? lunar.getYearZhiIndexExact() : lunar.getYearZhiIndex());

  let chartMonth: number;
  if (ruleset.monthBoundary === 'solarTerms') {
    // 寅 month (after 立春) is month 1.
    chartMonth = toBranch(lunar.getMonthZhiIndexExact() - 2) + 1;
  } else {
    chartMonth = month;
    if (isLeap) {
      const toNext =
        ruleset.leapMonth === 'asNext' || (ruleset.leapMonth === 'splitAt15' && day > 15);
      if (toNext) chartMonth = (month % 12) + 1;
    }
  }

  const dayStem = toStem(lunar.getDayGanIndex());
  return {
    lunar: { year: lunar.getYear(), month, day, isLeap },
    yearStem,
    yearBranch,
    chartMonth,
    pillars: {
      year: { stem: yearStem, branch: yearBranch },
      month: {
        stem: toStem(lunar.getMonthGanIndexExact()),
        branch: toBranch(lunar.getMonthZhiIndexExact()),
      },
      day: { stem: dayStem, branch: toBranch(lunar.getDayZhiIndex()) },
      hour: { stem: hourStem(dayStem, hourBranch), branch: hourBranch },
    },
  };
}
