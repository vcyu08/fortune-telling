/**
 * Saved charts, kept in this browser only (localStorage). Each is stored as a
 * share fragment, so saved charts and links use one format.
 */
import { decodeShare, encodeShare, type SharedChart } from './share';

export const SAVED_KEY = 'zwds.savedCharts.v1';

export interface SavedChart {
  id: string;
  name: string;
  savedAt: string;
  fragment: string;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSaved(): SavedChart[] {
  try {
    const raw = storage()?.getItem(SAVED_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list.filter(
      (c): c is SavedChart =>
        typeof c === 'object' &&
        c !== null &&
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        typeof c.fragment === 'string',
    );
  } catch {
    return [];
  }
}

/** Write the list. Returns false when storage is full or unavailable. */
export function storeSaved(list: SavedChart[]): boolean {
  try {
    const s = storage();
    if (!s) return false;
    s.setItem(SAVED_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function makeSaved(name: string, shared: SharedChart, now = new Date()): SavedChart {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${now.getTime()}-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    name: name.trim() || defaultName(shared),
    savedAt: now.toISOString(),
    fragment: encodeShare(shared),
  };
}

export function openSaved(c: SavedChart): SharedChart | null {
  return decodeShare(c.fragment);
}

/** A name for a chart that has none: "2024-02-20 10:00 · Shanghai". */
export function defaultName({ values: v }: SharedChart): string {
  const date =
    v.calendar === 'solar'
      ? v.solarDate
      : `Lunar ${v.lunarYear}-${v.lunarMonth}-${v.lunarDay}${v.isLeapMonth ? ' (leap)' : ''}`;
  const time = v.timeUnknown ? 'time unknown' : v.time;
  return [`${date} ${time}`, v.place?.name].filter(Boolean).join(' · ');
}
