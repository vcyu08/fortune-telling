/**
 * Oracle comparison of the decade and annual overlays against iztro
 * (PLAN.md §7.3). Random births × random years of life, default ruleset.
 * ORACLE_RUNS sets the count (default 1000).
 */
import { astro } from 'iztro';
import { describe, expect, it } from 'vitest';
import {
  AUX_STAR_TERMS,
  DEFAULT_RULESET,
  MAJOR_STAR_TERMS,
  birthYearOf,
  computeChart,
  computeHoroscope,
  type OverlayLayer,
} from '../src';

const RUNS = Number(process.env.ORACLE_RUNS ?? 1000);
const SEED = Number(process.env.ORACLE_SEED ?? 20261216) + 7;

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const PALACE_NAMES: Record<string, string> = {
  命宫: 'life',
  兄弟: 'siblings',
  夫妻: 'spouse',
  子女: 'children',
  财帛: 'wealth',
  疾厄: 'health',
  迁移: 'travel',
  仆役: 'friends',
  官禄: 'career',
  田宅: 'property',
  福德: 'fortune',
  父母: 'parents',
};
const MOVING: Record<string, string> = {
  禄: 'lu',
  羊: 'yang',
  陀: 'tuo',
  昌: 'chang',
  曲: 'qu',
  魁: 'kui',
  钺: 'yue',
  马: 'ma',
  鸾: 'luan',
  喜: 'xi',
};
const STAR_BY_NAME = new Map(
  [...Object.entries(MAJOR_STAR_TERMS), ...Object.entries(AUX_STAR_TERMS)].map(([id, t]) => [
    t.zhHans,
    id,
  ]),
);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ours = (l: OverlayLayer) => ({
  branch: BRANCHES[l.branch],
  stem: STEMS[l.stem],
  roles: l.roles,
  transformations: l.transformations.map((t) => t.star),
  moving: Object.fromEntries(
    [...l.movingStars]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((s) => [s.id, BRANCHES[s.branch]]),
  ),
});

interface IztroLayer {
  index: number;
  heavenlyStem: string;
  earthlyBranch: string;
  palaceNames: string[];
  mutagen: string[];
  stars?: { name: string }[][];
}

const theirs = (l: IztroLayer, prefix: string) => {
  const moving: [string, string][] = [];
  l.stars?.forEach((list, i) => {
    for (const s of list) {
      const id = s.name.startsWith(prefix) ? MOVING[s.name.slice(1)] : undefined;
      if (id) moving.push([id, BRANCHES[(i + 2) % 12]!]);
    }
  });
  const roles: string[] = [];
  l.palaceNames.forEach((name, i) => (roles[(i + 2) % 12] = PALACE_NAMES[name]!));
  return {
    branch: l.earthlyBranch,
    stem: l.heavenlyStem,
    roles,
    transformations: l.mutagen.map((n) => STAR_BY_NAME.get(n)),
    moving: Object.fromEntries(moving.sort((a, b) => a[0].localeCompare(b[0]))),
  };
};

describe(`oracle: decade and annual overlays, ${RUNS} births × years`, () => {
  it(
    'matches iztro',
    () => {
      const next = rng(SEED);
      const start = Date.UTC(1901, 2, 1);
      const days = (Date.UTC(2050, 11, 31) - start) / 86_400_000;
      const mismatches: string[] = [];
      for (let i = 0; i < RUNS; i++) {
        const date = new Date(start + Math.floor(next() * days) * 86_400_000)
          .toISOString()
          .slice(0, 10);
        const timeIndex = Math.floor(next() * 12); // 0 early Zi … 11 Hai
        const gender = next() < 0.5 ? 'male' : 'female';
        const time = timeIndex === 0 ? '00:30' : `${String(2 * timeIndex - 1).padStart(2, '0')}:30`;
        const chart = computeChart(
          { birth: { calendar: 'solar', date }, time, tz: 'UTC', gender },
          DEFAULT_RULESET,
        );
        const age = 1 + Math.floor(next() * 90);
        const year = birthYearOf(chart) + age - 1;
        const h = computeHoroscope(chart, year);

        const a = astro.bySolar(
          date.replace(/-0?/g, '-'),
          timeIndex,
          gender === 'male' ? '男' : '女',
          true,
          'zh-CN',
        );
        // 1 July always falls in the lunar year with the same number.
        const t = a.horoscope(`${year}-7-1`, 0);
        try {
          expect({ age: h.age, kind: h.decade.kind, smallLimit: BRANCHES[h.smallLimit] }).toEqual({
            age: t.age.nominalAge,
            kind: t.decadal.name === '童限' ? 'childLimit' : 'decade',
            smallLimit: BRANCHES[(t.age.index + 2) % 12],
          });
          expect(ours(h.decade)).toEqual(theirs(t.decadal as IztroLayer, '运'));
          expect(ours(h.annual)).toEqual(theirs(t.yearly as IztroLayer, '流'));
        } catch (e) {
          mismatches.push(
            `${date} idx=${timeIndex} ${gender} year=${year}\n${(e as Error).message.slice(0, 1200)}`,
          );
          if (mismatches.length >= 5) break;
        }
      }
      expect(mismatches, mismatches.join('\n\n')).toEqual([]);
    },
    10_000 + RUNS * 30,
  );
});
