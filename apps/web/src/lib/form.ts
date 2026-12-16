/** Birth form values, validation, and conversion to a ChartInput. */
import { DEFAULT_RULESET, type ChartInput, type Ruleset } from '@zwds/core';
import type { City } from './cities';

export interface FormValues {
  calendar: 'solar' | 'lunar';
  solarDate: string;
  lunarYear: string;
  lunarMonth: string;
  lunarDay: string;
  isLeapMonth: boolean;
  time: string;
  timeUnknown: boolean;
  place: City | null;
  tz: string;
  gender: 'male' | 'female' | '';
  ruleset: Ruleset;
}

export type FormErrors = Partial<Record<'date' | 'time' | 'tz' | 'gender', string>>;

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function emptyForm(): FormValues {
  return {
    calendar: 'solar',
    solarDate: '',
    lunarYear: '',
    lunarMonth: '1',
    lunarDay: '1',
    isLeapMonth: false,
    time: '',
    timeUnknown: false,
    place: null,
    tz: browserTimeZone(),
    gender: '',
    ruleset: { ...DEFAULT_RULESET },
  };
}

function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function validate(v: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (v.calendar === 'solar') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.solarDate)) errors.date = 'Enter the date of birth.';
    else {
      const year = Number(v.solarDate.slice(0, 4));
      if (year < 1900 || year > 2100) errors.date = 'Dates from 1900 to 2100 are supported.';
    }
  } else {
    const year = Number(v.lunarYear);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      errors.date = 'Enter a lunar year from 1900 to 2100.';
    }
  }
  if (!v.timeUnknown && !/^\d{2}:\d{2}$/.test(v.time)) {
    errors.time = 'Enter the time of birth, or tick “Time unknown”.';
  }
  if (!isTimeZone(v.tz)) errors.tz = 'Choose a birthplace or a valid time zone.';
  if (!v.gender)
    errors.gender = 'Choose one: it sets the direction of the decades and small limits.';
  return errors;
}

export function toChartInput(v: FormValues): ChartInput {
  const input: ChartInput = {
    birth:
      v.calendar === 'solar'
        ? { calendar: 'solar', date: v.solarDate }
        : {
            calendar: 'lunar',
            year: Number(v.lunarYear),
            month: Number(v.lunarMonth),
            day: Number(v.lunarDay),
            isLeapMonth: v.isLeapMonth,
          },
    tz: v.tz,
    gender: v.gender as 'male' | 'female',
  };
  if (!v.timeUnknown) input.time = v.time;
  if (v.place) input.location = { lat: v.place.lat, lon: v.place.lon };
  return input;
}

/** A filled-in example: Shanghai, 20 February 2024, 10:00. */
export function exampleForm(): FormValues {
  return {
    ...emptyForm(),
    solarDate: '2024-02-20',
    time: '10:00',
    place: {
      name: 'Shanghai',
      region: 'Shanghai',
      country: 'CN',
      lat: 31.22,
      lon: 121.46,
      tz: 'Asia/Shanghai',
    },
    tz: 'Asia/Shanghai',
    gender: 'male',
  };
}
