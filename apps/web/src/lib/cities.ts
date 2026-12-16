/** Offline city search over GeoNames data (public/cities.tsv). */

export interface City {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  tz: string;
}

export function parseCities(tsv: string): City[] {
  const out: City[] = [];
  for (const line of tsv.split('\n')) {
    if (!line) continue;
    const [name, region, country, lat, lon, tz] = line.split('\t');
    if (!name || !tz) continue;
    out.push({
      name,
      region: region ?? '',
      country: country ?? '',
      lat: Number(lat),
      lon: Number(lon),
      tz,
    });
  }
  return out;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

let countryNames: Intl.DisplayNames | undefined;
export function countryName(code: string): string {
  try {
    countryNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export function cityLabel(c: City): string {
  return [c.name, c.region !== c.name ? c.region : '', countryName(c.country)]
    .filter(Boolean)
    .join(', ');
}

/**
 * Cities are sorted by population, so results come out largest first.
 * Prefix matches on the name rank above matches elsewhere in the label.
 */
export function searchCities(cities: City[], query: string, limit = 8): City[] {
  const q = fold(query.trim());
  if (q.length < 2) return [];
  const [namePart, ...rest] = q.split(',').map((s) => s.trim());
  const qualifier = rest.join(' ');
  const prefix: City[] = [];
  const other: City[] = [];
  for (const c of cities) {
    const name = fold(c.name);
    if (
      qualifier &&
      !fold(`${c.region} ${countryName(c.country)} ${c.country}`).includes(qualifier)
    ) {
      continue;
    }
    if (name.startsWith(namePart!)) prefix.push(c);
    else if (other.length < limit && name.includes(namePart!)) other.push(c);
    if (prefix.length >= limit) break;
  }
  return [...prefix, ...other].slice(0, limit);
}

let loading: Promise<City[]> | undefined;
export function loadCities(): Promise<City[]> {
  loading ??= fetch(`${import.meta.env.BASE_URL}cities.tsv`)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load the city list (HTTP ${r.status})`);
      return r.text();
    })
    .then(parseCities)
    .catch((e: unknown) => {
      loading = undefined;
      throw e;
    });
  return loading;
}
