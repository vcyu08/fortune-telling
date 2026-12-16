/**
 * Oracle comparison against iztro (PLAN.md §7.3).
 *
 * Random births are computed by both engines with equivalent settings: UTC (no
 * DST), true solar time off, Lunar New Year boundary, leap months split at
 * day 15, late Zi moves to the next day. Every field both engines produce is
 * compared. Known, documented differences are listed in KNOWN_DIFFERENCES and
 * docs/rules.md; anything else fails the test.
 *
 * ORACLE_RUNS sets the number of births (default 1000; the Phase 1 exit check
 * uses 10000).
 */
import { astro } from 'iztro';
import { describe, expect, it } from 'vitest';
import {
  AUX_STAR_TERMS,
  DEFAULT_RULESET,
  MAJOR_STAR_TERMS,
  computeChart,
  type Brightness,
  type Ruleset,
  type Chart,
  type StarId,
  type Transformation,
} from '../src';

const RUNS = Number(process.env.ORACLE_RUNS ?? 1000);
const SEED = Number(process.env.ORACLE_SEED ?? 20261216);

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
const BRIGHTNESS: Record<string, Brightness> = {
  庙: 'miao',
  旺: 'wang',
  得: 'de',
  利: 'li',
  平: 'ping',
  不: 'bu',
  陷: 'xian',
};
const MUTAGEN: Record<string, Transformation> = { 禄: 'lu', 权: 'quan', 科: 'ke', 忌: 'ji' };
const BUREAU: Record<string, string> = {
  水二局: 'water2',
  木三局: 'wood3',
  金四局: 'metal4',
  土五局: 'earth5',
  火六局: 'fire6',
};
const STAR_BY_NAME = new Map<string, StarId>(
  [...Object.entries(MAJOR_STAR_TERMS), ...Object.entries(AUX_STAR_TERMS)].map(([id, t]) => [
    t.zhHans,
    id as StarId,
  ]),
);

/**
 * Brightness cells where iztro rates a star and our table does not, or the
 * reverse. Key: `${star}@${branch}`. Each one is recorded in docs/rules.md.
 */
const KNOWN_DIFFERENCES = new Set<string>([]);

/** mulberry32: small deterministic PRNG so failures are reproducible. */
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

interface Birth {
  date: string; // YYYY-MM-DD
  timeIndex: number; // iztro: 0 early Zi … 11 Hai, 12 late Zi
  gender: 'male' | 'female';
}

function randomBirths(n: number, seed: number): Birth[] {
  const next = rng(seed);
  const start = Date.UTC(1901, 2, 1);
  const end = Date.UTC(2099, 11, 31);
  return Array.from({ length: n }, () => {
    const day = new Date(start + Math.floor(next() * ((end - start) / 86_400_000)) * 86_400_000);
    return {
      date: day.toISOString().slice(0, 10),
      timeIndex: Math.floor(next() * 13),
      gender: next() < 0.5 ? 'male' : 'female',
    };
  });
}

/** A representative time inside iztro's hour index. */
const timeFor = (i: number) =>
  i === 0 ? '00:30' : i === 12 ? '23:30' : `${String(2 * i - 1).padStart(2, '0')}:30`;

/** Everything comparable, in one plain object, from our chart. */
function summarizeOurs(c: Chart) {
  const palaces: Record<string, unknown> = {};
  for (const p of c.palaces) {
    palaces[BRANCHES[p.branch]!] = {
      stem: STEMS[p.stem],
      role: p.role,
      body: p.isBodyPalace,
      decade: [p.decade.startAge, p.decade.endAge],
      ages: p.smallLimitAges.slice(0, 10),
      stars: Object.fromEntries(
        p.stars.map((s) => [s.id, `${s.brightness ?? '-'}/${s.transformation ?? '-'}`]),
      ),
    };
  }
  return {
    life: BRANCHES[c.lifePalace],
    body: BRANCHES[c.bodyPalace],
    bureau: `${c.bureau.element}${c.bureau.number}`,
    lifeMaster: c.lifeMaster,
    bodyMaster: c.bodyMaster,
    palaces,
  };
}

/** The same summary from iztro's chart, keeping only the stars we place. */
function summarizeIztro(b: Birth, ours: Chart, fixLeap: boolean) {
  const a = astro.bySolar(
    b.date.replace(/-0?/g, '-'),
    b.timeIndex,
    b.gender === 'male' ? '男' : '女',
    fixLeap,
    'zh-CN',
  );
  const palaces: Record<string, unknown> = {};
  for (const p of a.palaces) {
    const branch = p.earthlyBranch;
    const stars: Record<string, string> = {};
    for (const s of [...p.majorStars, ...p.minorStars, ...p.adjectiveStars]) {
      const id = STAR_BY_NAME.get(s.name);
      if (!id) continue; // a star we do not place yet (Phase 5)
      let brightness = s.brightness ? BRIGHTNESS[s.brightness] : undefined;
      const key = `${id}@${branch}`;
      if (KNOWN_DIFFERENCES.has(key)) {
        // Use our value for documented differences.
        const mine = ours.palaces[BRANCHES.indexOf(branch)]!.stars.find((x) => x.id === id);
        brightness = mine?.brightness;
      }
      const mutagen = s.mutagen ? MUTAGEN[s.mutagen] : undefined;
      stars[id] = `${brightness ?? '-'}/${mutagen ?? '-'}`;
    }
    palaces[branch] = {
      stem: p.heavenlyStem,
      role: PALACE_NAMES[p.name],
      body: p.isBodyPalace,
      decade: p.decadal.range,
      ages: p.ages.slice(0, 10),
      stars,
    };
  }
  const byName = (name: string) => STAR_BY_NAME.get(name);
  return {
    life: a.earthlyBranchOfSoulPalace,
    body: a.earthlyBranchOfBodyPalace,
    bureau: BUREAU[a.fiveElementsClass],
    lifeMaster: byName(a.soul),
    bodyMaster: byName(a.body),
    palaces,
  };
}

function compare(runs: number, seed: number, ruleset: Ruleset, fixLeap: boolean): string[] {
  const mismatches: string[] = [];
  for (const b of randomBirths(runs, seed)) {
    const ours = computeChart(
      {
        birth: { calendar: 'solar', date: b.date },
        time: timeFor(b.timeIndex),
        tz: 'UTC',
        gender: b.gender,
      },
      ruleset,
    );
    try {
      expect(summarizeOurs(ours)).toEqual(summarizeIztro(b, ours, fixLeap));
    } catch (e) {
      mismatches.push(
        `${b.date} idx=${b.timeIndex} ${b.gender}\n${(e as Error).message.slice(0, 1500)}`,
      );
      if (mismatches.length >= 5) break;
    }
  }
  return mismatches;
}

const timeout = (runs: number) => 10_000 + runs * 20;

describe(`oracle: random births against iztro`, () => {
  it(
    `default ruleset, ${RUNS} births`,
    () => {
      const mismatches = compare(RUNS, SEED, DEFAULT_RULESET, true);
      expect(mismatches, mismatches.join('\n\n')).toEqual([]);
    },
    timeout(RUNS),
  );

  const variantRuns = Math.ceil(RUNS / 4);

  it(
    `leap month as current month (iztro fixLeap=false), ${variantRuns} births`,
    () => {
      const mismatches = compare(
        variantRuns,
        SEED + 1,
        { ...DEFAULT_RULESET, leapMonth: 'asCurrent' },
        false,
      );
      expect(mismatches, mismatches.join('\n\n')).toEqual([]);
    },
    timeout(variantRuns),
  );

  it(
    `late Zi on the same day (iztro dayDivide=current), ${variantRuns} births`,
    () => {
      astro.config({ dayDivide: 'current' });
      try {
        const mismatches = compare(
          variantRuns,
          SEED + 2,
          { ...DEFAULT_RULESET, lateZiHour: 'sameDay' },
          true,
        );
        expect(mismatches, mismatches.join('\n\n')).toEqual([]);
      } finally {
        astro.resetConfig();
      }
    },
    timeout(variantRuns),
  );
});
