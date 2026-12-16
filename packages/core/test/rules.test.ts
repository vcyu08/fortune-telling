/** Exhaustive tests of each placement rule over its small domain (PLAN.md §7.1). */
import { describe, expect, it } from 'vitest';
import { placeAuxStars } from '../src/engine/auxStars';
import { bureauOf, sexagenaryIndex } from '../src/engine/bureau';
import { decades, decadesClockwise, smallLimits } from '../src/engine/limits';
import { placeMajorStars, tianfuPosition, ziweiPosition } from '../src/engine/majorStars';
import { bodyMaster, lifeMaster } from '../src/engine/masters';
import { bodyPalace, lifePalace, palaceRole, palaceStem } from '../src/engine/palaces';
import { transformationsFor } from '../src/engine/transformations';
import { QUANSHU_TRANSFORMATIONS } from '../src/tables/transformations';
import { toBranch, toStem } from '../src';
import type { Branch, BureauElement, BureauNumber, Stem } from '../src';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const br = (c: string) => BRANCHES.indexOf(c) as Branch;
const st = (c: string) => STEMS.indexOf(c) as Stem;

describe('紫微 position: all 5 bureaus × 30 days against the classic table', () => {
  // Day 1 → 30, written out from the traditional 紫微 lookup table.
  const TABLE: Record<BureauNumber, string> = {
    2: '丑寅寅卯卯辰辰巳巳午午未未申申酉酉戌戌亥亥子子丑丑寅寅卯卯辰',
    3: '辰丑寅巳寅卯午卯辰未辰巳申巳午酉午未戌未申亥申酉子酉戌丑戌亥',
    4: '亥辰丑寅子巳寅卯丑午卯辰寅未辰巳卯申巳午辰酉午未巳戌未申午亥',
    5: '午亥辰丑寅未子巳寅卯申丑午卯辰酉寅未辰巳戌卯申巳午亥辰酉午未',
    6: '酉午亥辰丑寅戌未子巳寅卯亥申丑午卯辰子酉寅未辰巳丑戌卯申巳午',
  };
  for (const n of [2, 3, 4, 5, 6] as BureauNumber[]) {
    it(`bureau ${n}`, () => {
      const got = Array.from({ length: 30 }, (_, i) => BRANCHES[ziweiPosition(n, i + 1)]).join('');
      expect(got).toBe(TABLE[n]);
    });
  }

  it('rejects invalid days', () => {
    expect(() => ziweiPosition(2, 0)).toThrow(RangeError);
    expect(() => ziweiPosition(2, 31)).toThrow(RangeError);
  });
});

describe('major stars', () => {
  it('天府 mirrors 紫微 across the 寅–申 axis', () => {
    const pairs = [
      '寅寅',
      '卯丑',
      '辰子',
      '巳亥',
      '午戌',
      '未酉',
      '申申',
      '酉未',
      '戌午',
      '亥巳',
      '子辰',
      '丑卯',
    ];
    for (const [z, f] of pairs) expect(BRANCHES[tianfuPosition(br(z!))]).toBe(f);
  });

  it('places all 14 stars with the group offsets', () => {
    // Bureau 4, day 11 → 紫微 in 卯.
    const m = placeMajorStars(4, 11);
    const at = Object.fromEntries([...m].map(([id, b]) => [id, BRANCHES[b]]));
    expect(at).toEqual({
      ziwei: '卯',
      tianji: '寅',
      taiyang: '子',
      wuqu: '亥',
      tiantong: '戌',
      lianzhen: '未',
      tianfu: '丑',
      taiyin: '寅',
      tanlang: '卯',
      jumen: '辰',
      tianxiang: '巳',
      tianliang: '午',
      qisha: '未',
      pojun: '亥',
    });
  });
});

describe('palaces', () => {
  it('month 1, 子 hour puts Life and Body in 寅', () => {
    expect(lifePalace(1, 0)).toBe(br('寅'));
    expect(bodyPalace(1, 0)).toBe(br('寅'));
  });

  it('Life counts back and Body counts forward by hour from the month position', () => {
    // Month 3 lands on 辰; 午 hour (6).
    expect(BRANCHES[lifePalace(3, 6)]).toBe('戌');
    expect(BRANCHES[bodyPalace(3, 6)]).toBe('戌');
    // Month 1 (寅), 巳 hour (5).
    expect(BRANCHES[lifePalace(1, 5)]).toBe('酉');
    expect(BRANCHES[bodyPalace(1, 5)]).toBe('未');
  });

  it('Body palace always falls in Life, Spouse, Wealth, Travel, Career or Fortune', () => {
    const allowed = new Set(['life', 'spouse', 'wealth', 'travel', 'career', 'fortune']);
    for (let month = 1; month <= 12; month++) {
      for (let h = 0; h < 12; h++) {
        const hour = toBranch(h);
        expect(allowed).toContain(palaceRole(lifePalace(month, hour), bodyPalace(month, hour)));
      }
    }
  });

  it('palace stems follow 五虎遁 from 寅, with 子 and 丑 last', () => {
    // Year stem → stems of 寅 卯 辰 巳 午 未 申 酉 戌 亥 子 丑.
    const rows: Record<string, string> = {
      甲: '丙丁戊己庚辛壬癸甲乙丙丁',
      乙: '戊己庚辛壬癸甲乙丙丁戊己',
      丙: '庚辛壬癸甲乙丙丁戊己庚辛',
      丁: '壬癸甲乙丙丁戊己庚辛壬癸',
      戊: '甲乙丙丁戊己庚辛壬癸甲乙',
    };
    for (const [year, expected] of Object.entries(rows)) {
      for (const yearStem of [st(year), toStem(st(year) + 5)]) {
        const got = [...'寅卯辰巳午未申酉戌亥子丑']
          .map((b) => STEMS[palaceStem(yearStem, br(b))])
          .join('');
        expect(got).toBe(expected);
      }
    }
  });

  it('roles run counter-clockwise from Life', () => {
    const life = br('酉');
    const roles = [...'酉申未午巳辰卯寅丑子亥戌'].map((b) => palaceRole(life, br(b)));
    expect(roles).toEqual([
      'life',
      'siblings',
      'spouse',
      'children',
      'wealth',
      'health',
      'travel',
      'friends',
      'career',
      'property',
      'fortune',
      'parents',
    ]);
  });
});

describe('Five Element Bureau (納音)', () => {
  // Yang-stem pair of each Na Yin couple, with its element.
  const PAIRS: [string, BureauElement][] = [
    ['甲子', 'metal'],
    ['丙寅', 'fire'],
    ['戊辰', 'wood'],
    ['庚午', 'earth'],
    ['壬申', 'metal'],
    ['甲戌', 'fire'],
    ['丙子', 'water'],
    ['戊寅', 'earth'],
    ['庚辰', 'metal'],
    ['壬午', 'wood'],
    ['甲申', 'water'],
    ['丙戌', 'earth'],
    ['戊子', 'fire'],
    ['庚寅', 'wood'],
    ['壬辰', 'water'],
    ['甲午', 'metal'],
    ['丙申', 'fire'],
    ['戊戌', 'wood'],
    ['庚子', 'earth'],
    ['壬寅', 'metal'],
    ['甲辰', 'fire'],
    ['丙午', 'water'],
    ['戊申', 'earth'],
    ['庚戌', 'metal'],
    ['壬子', 'wood'],
    ['甲寅', 'water'],
    ['丙辰', 'earth'],
    ['戊午', 'fire'],
    ['庚申', 'wood'],
    ['壬戌', 'water'],
  ];
  it.each(PAIRS)('%s is %s, and so is the yin pair after it', (pair, element) => {
    const [s, b] = [st(pair[0]!), br(pair[1]!)];
    expect(bureauOf(s, b).element).toBe(element);
    expect(bureauOf(toStem(s + 1), toBranch(b + 1)).element).toBe(element);
  });

  it('maps elements to bureau numbers', () => {
    expect(bureauOf(st('壬'), br('子')).number).toBe(3); // wood
    expect(bureauOf(st('丙'), br('子')).number).toBe(2); // water
  });

  it('rejects stem-branch pairs of different parity', () => {
    expect(() => sexagenaryIndex(0, 1)).toThrow(RangeError);
  });
});

describe('auxiliary stars', () => {
  const place = (year: string, month: number, hour: string, variant = false) =>
    Object.fromEntries(
      [
        ...placeAuxStars(
          { yearStem: st(year[0]!), yearBranch: br(year[1]!), month, hourBranch: br(hour) },
          { kuiYue: variant ? 'variant' : 'standard' },
        ),
      ].map(([id, b]) => [id, BRANCHES[b]]),
    );

  it('places the full set for 甲辰 year, month 1, 巳 hour', () => {
    expect(place('甲辰', 1, '巳')).toEqual({
      wenchang: '巳',
      wenqu: '酉',
      dijie: '辰',
      dikong: '午',
      huoxing: '未',
      lingxing: '卯',
      zuofu: '辰',
      youbi: '戌',
      lucun: '寅',
      qingyang: '卯',
      tuoluo: '丑',
      tiankui: '丑',
      tianyue: '未',
      tianma: '寅',
      hongluan: '亥',
      tianxi: '巳',
    });
  });

  it('places 祿存 by year stem, with 擎羊 and 陀羅 on either side', () => {
    const lucun = '寅卯巳午巳午申酉亥子';
    [...STEMS].forEach((s, i) => {
      const p = place(`${s}子`, 1, '子');
      expect(p.lucun).toBe(lucun[i]);
      expect(p.qingyang).toBe(BRANCHES[toBranch(br(lucun[i]!) + 1)]);
      expect(p.tuoluo).toBe(BRANCHES[toBranch(br(lucun[i]!) - 1)]);
    });
  });

  it('places 天魁 / 天鉞 by year stem', () => {
    const kui = '丑子亥亥丑子丑午卯卯';
    const yue = '未申酉酉未申未寅巳巳';
    [...STEMS].forEach((s, i) => {
      const p = place(`${s}子`, 1, '子');
      expect([p.tiankui, p.tianyue]).toEqual([kui[i], yue[i]]);
    });
    expect([place('庚子', 1, '子', true).tiankui, place('庚子', 1, '子', true).tianyue]).toEqual([
      '午',
      '寅',
    ]);
  });

  it('places 天馬, 火星 and 鈴星 by year-branch triad', () => {
    // [year branch, 天馬, 火星 at 子 hour, 鈴星 at 子 hour]
    const rows = [
      ['寅', '申', '丑', '卯'],
      ['午', '申', '丑', '卯'],
      ['戌', '申', '丑', '卯'],
      ['申', '寅', '寅', '戌'],
      ['子', '寅', '寅', '戌'],
      ['辰', '寅', '寅', '戌'],
      ['巳', '亥', '卯', '戌'],
      ['酉', '亥', '卯', '戌'],
      ['丑', '亥', '卯', '戌'],
      ['亥', '巳', '酉', '戌'],
      ['卯', '巳', '酉', '戌'],
      ['未', '巳', '酉', '戌'],
    ];
    for (const [year, ma, huo, ling] of rows) {
      const p = place(`甲${year}`, 1, '子');
      expect([p.tianma, p.huoxing, p.lingxing]).toEqual([ma, huo, ling]);
    }
    // 火星 and 鈴星 count forward by hour.
    expect(place('甲寅', 1, '卯').huoxing).toBe('辰');
    expect(place('甲寅', 1, '卯').lingxing).toBe('午');
  });

  it('places the hour stars for every hour', () => {
    const chang = '戌酉申未午巳辰卯寅丑子亥';
    const qu = '辰巳午未申酉戌亥子丑寅卯';
    const jie = '亥子丑寅卯辰巳午未申酉戌';
    const kong = '亥戌酉申未午巳辰卯寅丑子';
    [...BRANCHES].forEach((h, i) => {
      const p = place('甲子', 1, h);
      expect([p.wenchang, p.wenqu, p.dijie, p.dikong]).toEqual([chang[i], qu[i], jie[i], kong[i]]);
    });
  });

  it('places the month stars for every month', () => {
    const zuo = '辰巳午未申酉戌亥子丑寅卯';
    const you = '戌酉申未午巳辰卯寅丑子亥';
    for (let m = 1; m <= 12; m++) {
      const p = place('甲子', m, '子');
      expect([p.zuofu, p.youbi]).toEqual([zuo[m - 1], you[m - 1]]);
    }
  });

  it('places 紅鸞 back from 卯 by year branch, with 天喜 opposite', () => {
    const luan = '卯寅丑子亥戌酉申未午巳辰';
    [...BRANCHES].forEach((b, i) => {
      const p = place(`甲${b}`, 1, '子');
      expect(p.hongluan).toBe(luan[i]);
      expect(p.tianxi).toBe(BRANCHES[toBranch(br(luan[i]!) + 6)]);
    });
  });
});

describe('Four Transformations', () => {
  it('甲 year: 廉貞 祿, 破軍 權, 武曲 科, 太陽 忌', () => {
    expect(Object.fromEntries(transformationsFor(0, QUANSHU_TRANSFORMATIONS))).toEqual({
      lianzhen: 'lu',
      pojun: 'quan',
      wuqu: 'ke',
      taiyang: 'ji',
    });
  });

  it('each stem transforms four different stars', () => {
    for (let s = 0; s < 10; s++)
      expect(transformationsFor(toStem(s), QUANSHU_TRANSFORMATIONS).size).toBe(4);
  });
});

describe('masters', () => {
  it('Life Master by Life palace branch', () => {
    const want = [
      'tanlang',
      'jumen',
      'lucun',
      'wenqu',
      'lianzhen',
      'wuqu',
      'pojun',
      'wuqu',
      'lianzhen',
      'wenqu',
      'lucun',
      'jumen',
    ];
    expect(Array.from({ length: 12 }, (_, b) => lifeMaster(toBranch(b)))).toEqual(want);
  });

  it('Body Master by year branch', () => {
    const want = [
      'huoxing',
      'tianxiang',
      'tianliang',
      'tiantong',
      'wenchang',
      'tianji',
      'huoxing',
      'tianxiang',
      'tianliang',
      'tiantong',
      'wenchang',
      'tianji',
    ];
    expect(Array.from({ length: 12 }, (_, b) => bodyMaster(toBranch(b)))).toEqual(want);
  });
});

describe('limits', () => {
  it('decade direction: yang male and yin female go clockwise', () => {
    expect(decadesClockwise(st('甲'), 'male')).toBe(true);
    expect(decadesClockwise(st('乙'), 'female')).toBe(true);
    expect(decadesClockwise(st('甲'), 'female')).toBe(false);
    expect(decadesClockwise(st('乙'), 'male')).toBe(false);
  });

  it('decades start in the Life palace at the bureau number', () => {
    const d = decades(br('酉'), 4, true);
    expect(d.get(br('酉'))).toEqual({ startAge: 4, endAge: 13 });
    expect(d.get(br('戌'))).toEqual({ startAge: 14, endAge: 23 });
    expect(decades(br('酉'), 4, false).get(br('申'))).toEqual({ startAge: 14, endAge: 23 });
  });

  it('small limits start by year-branch triad, males forward and females back', () => {
    const starts: Record<string, string> = {
      寅: '辰',
      午: '辰',
      戌: '辰',
      申: '戌',
      子: '戌',
      辰: '戌',
      巳: '未',
      酉: '未',
      丑: '未',
      亥: '丑',
      卯: '丑',
      未: '丑',
    };
    for (const [year, start] of Object.entries(starts)) {
      const male = smallLimits(br(year), 'male');
      const female = smallLimits(br(year), 'female');
      expect(male.get(br(start))![0]).toBe(1);
      expect(female.get(br(start))![0]).toBe(1);
      expect(male.get(toBranch(br(start) + 1))![0]).toBe(2);
      expect(female.get(toBranch(br(start) - 1))![0]).toBe(2);
    }
  });
});
