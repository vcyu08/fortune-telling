import { describe, expect, it } from 'vitest';
import {
  AUX_STARS,
  AUX_STAR_TERMS,
  BRANCH_TERMS,
  MAJOR_STARS,
  MAJOR_STAR_TERMS,
  PALACE_ROLES,
  PALACE_TERMS,
  STEM_TERMS,
  TRANSFORMATIONS,
  TRANSFORMATION_TERMS,
  label,
  type Term,
} from '../src';

const allTerms: [string, Term][] = [
  ...Object.entries(PALACE_TERMS),
  ...Object.entries(MAJOR_STAR_TERMS),
  ...Object.entries(AUX_STAR_TERMS),
  ...Object.entries(TRANSFORMATION_TERMS),
  ...STEM_TERMS.map((t, i): [string, Term] => [`stem${i}`, t]),
  ...BRANCH_TERMS.map((t, i): [string, Term] => [`branch${i}`, t]),
];

describe('term dictionary', () => {
  it('covers every id', () => {
    expect(Object.keys(PALACE_TERMS).sort()).toEqual([...PALACE_ROLES].sort());
    expect(Object.keys(MAJOR_STAR_TERMS).sort()).toEqual([...MAJOR_STARS].sort());
    expect(Object.keys(AUX_STAR_TERMS).sort()).toEqual([...AUX_STARS].sort());
    expect(Object.keys(TRANSFORMATION_TERMS).sort()).toEqual([...TRANSFORMATIONS].sort());
    expect(STEM_TERMS).toHaveLength(10);
    expect(BRANCH_TERMS).toHaveLength(12);
  });

  it.each(allTerms)('%s has every required field filled', (_id, term) => {
    for (const key of ['zhHant', 'zhHans', 'pinyin', 'en', 'enShort'] as const) {
      expect(term[key].trim()).not.toBe('');
    }
    expect(term.zhHans).toHaveLength(term.zhHant.length);
  });

  it('has 14 major stars', () => {
    expect(MAJOR_STARS).toHaveLength(14);
  });

  it('labels a term in each mode', () => {
    const t = PALACE_TERMS.career;
    expect(label(t, 'en')).toBe('Career');
    expect(label(t, 'pinyin')).toBe('Guān Lù Gōng');
    expect(label(t, 'zh')).toBe('官祿宮');
    expect(label(MAJOR_STAR_TERMS.ziwei, 'en', true)).toBe('Zi Wei');
  });
});

describe('glossary', () => {
  it('every palace, star and transformation has a gloss', () => {
    for (const t of [
      ...Object.values(PALACE_TERMS),
      ...Object.values(MAJOR_STAR_TERMS),
      ...Object.values(AUX_STAR_TERMS),
      ...Object.values(TRANSFORMATION_TERMS),
    ]) {
      expect(t.gloss?.length ?? 0).toBeGreaterThan(20);
    }
  });
});

describe('moving-star terms', () => {
  it('prefix 運 for decades and 流 for years', async () => {
    const { MOVING_STARS, movingStarTerm } = await import('../src');
    for (const id of MOVING_STARS) {
      const d = movingStarTerm(id, 'decade');
      const y = movingStarTerm(id, 'year');
      expect(d.zhHant).toMatch(/^運./);
      expect(y.zhHant).toMatch(/^流./);
      expect(d.en.startsWith('Decade ')).toBe(true);
      expect(y.gloss?.length ?? 0).toBeGreaterThan(40);
    }
    expect(movingStarTerm('yang', 'year')).toMatchObject({
      zhHant: '流羊',
      pinyin: 'Liú Yáng',
      en: 'Annual Qing Yang',
      enShort: 'Yang',
    });
    expect(movingStarTerm('yue', 'decade')).toMatchObject({ zhHant: '運鉞', zhHans: '运钺' });
    expect(MOVING_STARS.map((id) => movingStarTerm(id, 'year').enShort)).toEqual([
      'Lu',
      'Yang',
      'Tuo',
      'Chang',
      'Qu',
      'Kui',
      'Yue',
      'Ma',
      'Luan',
      'Xi',
    ]);
  });
});
