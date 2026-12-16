/**
 * Builds public/cities.tsv from GeoNames (CC BY 4.0, https://www.geonames.org).
 *
 *   node scripts/build-cities.mjs
 *
 * Downloads cities15000.zip and admin1CodesASCII.txt into a fresh temporary
 * directory, then writes one line per city:
 *   name \t region \t country code \t lat \t lon \t IANA zone
 * sorted by population (largest first), so search can stop early.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://download.geonames.org/export/dump/';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'cities.tsv');
const work = mkdtempSync(join(tmpdir(), 'geonames-'));

async function download(name) {
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const path = join(work, name);
  writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  return path;
}

try {
  const zip = await download('cities15000.zip');
  execFileSync('unzip', ['-q', '-o', zip, '-d', work]);
  const admin1 = new Map(
    readFileSync(await download('admin1CodesASCII.txt'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [code, name] = line.split('\t');
        return [code, name];
      }),
  );

  const clean = (s) => s.replace(/[\t\n\r]/g, ' ').trim();
  const rows = readFileSync(join(work, 'cities15000.txt'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const f = line.split('\t');
      const country = f[8];
      return {
        name: clean(f[1]),
        region: clean(admin1.get(`${country}.${f[10]}`) ?? ''),
        country,
        lat: Number(f[4]).toFixed(2),
        lon: Number(f[5]).toFixed(2),
        tz: f[17],
        population: Number(f[14]),
      };
    })
    .filter((r) => r.name && r.tz)
    .sort((a, b) => b.population - a.population);

  const tsv = rows
    .map((r) => [r.name, r.region, r.country, r.lat, r.lon, r.tz].join('\t'))
    .join('\n');
  writeFileSync(out, tsv + '\n');
  console.log(`Wrote ${rows.length} cities to ${out} (${(tsv.length / 1e6).toFixed(2)} MB)`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
