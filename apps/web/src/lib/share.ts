/**
 * Share links (PLAN.md §6). The chart is described in the URL fragment, which
 * browsers never send to a server, so birth details stay out of server logs.
 * Only settings that differ from the defaults are written.
 */
import { DEFAULT_RULESET, type Ruleset } from '@zwds/core';
import { emptyForm, validate, type FormValues } from './form';

export const SHARE_VERSION = '1';

export interface SharedChart {
  values: FormValues;
  /** The year whose overlays were shown, if any. */
  year: number | null;
  /** For an unknown birth time: which of the 12 candidate hours was shown. */
  candidate: number | null;
}

const RULE_KEYS = Object.keys(DEFAULT_RULESET) as (keyof Ruleset)[];

export function encodeShare({ values: v, year, candidate }: SharedChart): string {
  const p = new URLSearchParams({ v: SHARE_VERSION });
  if (v.calendar === 'solar') p.set('d', v.solarDate);
  else {
    p.set('l', `${v.lunarYear}-${v.lunarMonth}-${v.lunarDay}`);
    if (v.isLeapMonth) p.set('leap', '1');
  }
  if (!v.timeUnknown) p.set('t', v.time);
  p.set('tz', v.tz);
  p.set('g', v.gender === 'female' ? 'f' : 'm');
  if (v.place) {
    p.set('place', v.place.name);
    if (v.place.region) p.set('region', v.place.region);
    p.set('cc', v.place.country);
    p.set('lat', String(v.place.lat));
    p.set('lon', String(v.place.lon));
  }
  for (const k of RULE_KEYS) {
    const value = v.ruleset[k];
    if (value !== DEFAULT_RULESET[k] && typeof value !== 'object') {
      p.set(k, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
    }
  }
  if (year !== null) p.set('y', String(year));
  if (candidate !== null && v.timeUnknown) p.set('h', String(candidate));
  return p.toString();
}

/** Read a fragment (with or without the leading #). Null when it is not a valid chart. */
export function decodeShare(fragment: string): SharedChart | null {
  const p = new URLSearchParams(fragment.replace(/^#/, ''));
  if (p.get('v') !== SHARE_VERSION) return null;
  const v = emptyForm();

  const solar = p.get('d');
  const lunar = p.get('l');
  if (solar) v.solarDate = solar;
  else if (lunar) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(lunar);
    if (!m) return null;
    v.calendar = 'lunar';
    [v.lunarYear, v.lunarMonth, v.lunarDay] = [m[1]!, m[2]!, m[3]!];
    v.isLeapMonth = p.get('leap') === '1';
  } else return null;

  const t = p.get('t');
  if (t) v.time = t;
  else v.timeUnknown = true;
  v.tz = p.get('tz') ?? '';
  const g = p.get('g');
  v.gender = g === 'f' ? 'female' : g === 'm' ? 'male' : '';

  const lat = Number(p.get('lat'));
  const lon = Number(p.get('lon'));
  const name = p.get('place');
  if (name && Number.isFinite(lat) && Number.isFinite(lon) && p.has('lat') && p.has('lon')) {
    v.place = {
      name,
      region: p.get('region') ?? '',
      country: p.get('cc') ?? '',
      lat,
      lon,
      tz: v.tz,
    };
  }

  const ruleset: Record<string, unknown> = { ...DEFAULT_RULESET };
  for (const k of RULE_KEYS) {
    const raw = p.get(k);
    if (raw === null) continue;
    ruleset[k] = typeof DEFAULT_RULESET[k] === 'boolean' ? raw === '1' : raw;
  }
  v.ruleset = ruleset as unknown as Ruleset;

  if (Object.keys(validate(v)).length > 0) return null;

  const y = Number(p.get('y'));
  const h = Number(p.get('h'));
  return {
    values: v,
    year: p.has('y') && Number.isInteger(y) ? y : null,
    candidate: v.timeUnknown && p.has('h') && Number.isInteger(h) && h >= 0 && h < 12 ? h : null,
  };
}

/** A full link to the chart at the current page address. */
export function shareUrl(shared: SharedChart, location: { origin: string; pathname: string }) {
  return `${location.origin}${location.pathname}#${encodeShare(shared)}`;
}
