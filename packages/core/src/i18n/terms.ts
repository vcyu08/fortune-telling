import type {
  AuxStarId,
  Brightness,
  BureauElement,
  MajorStarId,
  MovingStarId,
  PalaceRole,
  Transformation,
} from '../types';
import {
  AUX_STAR_GLOSSES,
  MAJOR_STAR_GLOSSES,
  PALACE_GLOSSES,
  TRANSFORMATION_GLOSSES,
} from './glossary';

/**
 * Term dictionary (PLAN.md §5). Every label in the app comes from here, so a
 * renamed term is a one-line change.
 *
 * English renderings of star names vary widely between books; the `en` values
 * for stars are provisional and `enShort` (pinyin, no tones) is the default label.
 * `gloss` comes from ./glossary.ts.
 */
export interface Term {
  zhHant: string;
  zhHans: string;
  pinyin: string;
  en: string;
  enShort: string;
  gloss?: string;
}

export type LabelMode = 'en' | 'pinyin' | 'zh';

function withGlosses<K extends string>(
  terms: Record<K, Term>,
  glosses: Record<K, string>,
): Record<K, Term> {
  const out = {} as Record<K, Term>;
  for (const key of Object.keys(terms) as K[]) out[key] = { ...terms[key], gloss: glosses[key] };
  return out;
}

export const PALACE_TERMS: Record<PalaceRole, Term> = withGlosses(
  {
    life: { zhHant: '命宮', zhHans: '命宫', pinyin: 'Mìng Gōng', en: 'Life', enShort: 'Life' },
    siblings: {
      zhHant: '兄弟宮',
      zhHans: '兄弟宫',
      pinyin: 'Xiōng Dì Gōng',
      en: 'Siblings',
      enShort: 'Siblings',
    },
    spouse: {
      zhHant: '夫妻宮',
      zhHans: '夫妻宫',
      pinyin: 'Fū Qī Gōng',
      en: 'Spouse',
      enShort: 'Spouse',
    },
    children: {
      zhHant: '子女宮',
      zhHans: '子女宫',
      pinyin: 'Zǐ Nǚ Gōng',
      en: 'Children',
      enShort: 'Children',
    },
    wealth: {
      zhHant: '財帛宮',
      zhHans: '财帛宫',
      pinyin: 'Cái Bó Gōng',
      en: 'Wealth',
      enShort: 'Wealth',
    },
    health: {
      zhHant: '疾厄宮',
      zhHans: '疾厄宫',
      pinyin: 'Jí È Gōng',
      en: 'Health',
      enShort: 'Health',
    },
    travel: {
      zhHant: '遷移宮',
      zhHans: '迁移宫',
      pinyin: 'Qiān Yí Gōng',
      en: 'Travel',
      enShort: 'Travel',
    },
    friends: {
      zhHant: '交友宮',
      zhHans: '交友宫',
      pinyin: 'Jiāo Yǒu Gōng',
      en: 'Friends',
      enShort: 'Friends',
    },
    career: {
      zhHant: '官祿宮',
      zhHans: '官禄宫',
      pinyin: 'Guān Lù Gōng',
      en: 'Career',
      enShort: 'Career',
    },
    property: {
      zhHant: '田宅宮',
      zhHans: '田宅宫',
      pinyin: 'Tián Zhái Gōng',
      en: 'Property',
      enShort: 'Property',
    },
    fortune: {
      zhHant: '福德宮',
      zhHans: '福德宫',
      pinyin: 'Fú Dé Gōng',
      en: 'Fortune',
      enShort: 'Fortune',
    },
    parents: {
      zhHant: '父母宮',
      zhHans: '父母宫',
      pinyin: 'Fù Mǔ Gōng',
      en: 'Parents',
      enShort: 'Parents',
    },
  },
  PALACE_GLOSSES,
);

export const MAJOR_STAR_TERMS: Record<MajorStarId, Term> = withGlosses(
  {
    ziwei: { zhHant: '紫微', zhHans: '紫微', pinyin: 'Zǐ Wēi', en: 'Emperor', enShort: 'Zi Wei' },
    tianji: {
      zhHant: '天機',
      zhHans: '天机',
      pinyin: 'Tiān Jī',
      en: 'Strategist',
      enShort: 'Tian Ji',
    },
    taiyang: { zhHant: '太陽', zhHans: '太阳', pinyin: 'Tài Yáng', en: 'Sun', enShort: 'Tai Yang' },
    wuqu: { zhHant: '武曲', zhHans: '武曲', pinyin: 'Wǔ Qǔ', en: 'General', enShort: 'Wu Qu' },
    tiantong: {
      zhHant: '天同',
      zhHans: '天同',
      pinyin: 'Tiān Tóng',
      en: 'Harmony',
      enShort: 'Tian Tong',
    },
    lianzhen: {
      zhHant: '廉貞',
      zhHans: '廉贞',
      pinyin: 'Lián Zhēn',
      en: 'Integrity',
      enShort: 'Lian Zhen',
    },
    tianfu: {
      zhHant: '天府',
      zhHans: '天府',
      pinyin: 'Tiān Fǔ',
      en: 'Treasury',
      enShort: 'Tian Fu',
    },
    taiyin: { zhHant: '太陰', zhHans: '太阴', pinyin: 'Tài Yīn', en: 'Moon', enShort: 'Tai Yin' },
    tanlang: {
      zhHant: '貪狼',
      zhHans: '贪狼',
      pinyin: 'Tān Láng',
      en: 'Greedy Wolf',
      enShort: 'Tan Lang',
    },
    jumen: {
      zhHant: '巨門',
      zhHans: '巨门',
      pinyin: 'Jù Mén',
      en: 'Great Gate',
      enShort: 'Ju Men',
    },
    tianxiang: {
      zhHant: '天相',
      zhHans: '天相',
      pinyin: 'Tiān Xiàng',
      en: 'Minister',
      enShort: 'Tian Xiang',
    },
    tianliang: {
      zhHant: '天梁',
      zhHans: '天梁',
      pinyin: 'Tiān Liáng',
      en: 'Elder',
      enShort: 'Tian Liang',
    },
    qisha: {
      zhHant: '七殺',
      zhHans: '七杀',
      pinyin: 'Qī Shā',
      en: 'Seven Killings',
      enShort: 'Qi Sha',
    },
    pojun: {
      zhHant: '破軍',
      zhHans: '破军',
      pinyin: 'Pò Jūn',
      en: 'Army Breaker',
      enShort: 'Po Jun',
    },
  },
  MAJOR_STAR_GLOSSES,
);

export const AUX_STAR_TERMS: Record<AuxStarId, Term> = withGlosses(
  {
    wenchang: {
      zhHant: '文昌',
      zhHans: '文昌',
      pinyin: 'Wén Chāng',
      en: 'Literary Talent',
      enShort: 'Wen Chang',
    },
    wenqu: {
      zhHant: '文曲',
      zhHans: '文曲',
      pinyin: 'Wén Qǔ',
      en: 'Artistic Talent',
      enShort: 'Wen Qu',
    },
    zuofu: {
      zhHant: '左輔',
      zhHans: '左辅',
      pinyin: 'Zuǒ Fǔ',
      en: 'Left Assistant',
      enShort: 'Zuo Fu',
    },
    youbi: {
      zhHant: '右弼',
      zhHans: '右弼',
      pinyin: 'Yòu Bì',
      en: 'Right Assistant',
      enShort: 'You Bi',
    },
    tiankui: {
      zhHant: '天魁',
      zhHans: '天魁',
      pinyin: 'Tiān Kuí',
      en: 'Day Noble',
      enShort: 'Tian Kui',
    },
    tianyue: {
      zhHant: '天鉞',
      zhHans: '天钺',
      pinyin: 'Tiān Yuè',
      en: 'Night Noble',
      enShort: 'Tian Yue',
    },
    lucun: {
      zhHant: '祿存',
      zhHans: '禄存',
      pinyin: 'Lù Cún',
      en: 'Stored Wealth',
      enShort: 'Lu Cun',
    },
    qingyang: {
      zhHant: '擎羊',
      zhHans: '擎羊',
      pinyin: 'Qíng Yáng',
      en: 'Ram Blade',
      enShort: 'Qing Yang',
    },
    tuoluo: {
      zhHant: '陀羅',
      zhHans: '陀罗',
      pinyin: 'Tuó Luó',
      en: 'Spinning Top',
      enShort: 'Tuo Luo',
    },
    huoxing: {
      zhHant: '火星',
      zhHans: '火星',
      pinyin: 'Huǒ Xīng',
      en: 'Fire Star',
      enShort: 'Huo Xing',
    },
    lingxing: {
      zhHant: '鈴星',
      zhHans: '铃星',
      pinyin: 'Líng Xīng',
      en: 'Bell Star',
      enShort: 'Ling Xing',
    },
    dikong: {
      zhHant: '地空',
      zhHans: '地空',
      pinyin: 'Dì Kōng',
      en: 'Earth Void',
      enShort: 'Di Kong',
    },
    dijie: {
      zhHant: '地劫',
      zhHans: '地劫',
      pinyin: 'Dì Jié',
      en: 'Earth Robbery',
      enShort: 'Di Jie',
    },
    tianma: {
      zhHant: '天馬',
      zhHans: '天马',
      pinyin: 'Tiān Mǎ',
      en: 'Sky Horse',
      enShort: 'Tian Ma',
    },
    hongluan: {
      zhHant: '紅鸞',
      zhHans: '红鸾',
      pinyin: 'Hóng Luán',
      en: 'Red Phoenix',
      enShort: 'Hong Luan',
    },
    tianxi: {
      zhHant: '天喜',
      zhHans: '天喜',
      pinyin: 'Tiān Xǐ',
      en: 'Sky Joy',
      enShort: 'Tian Xi',
    },
  },
  AUX_STAR_GLOSSES,
);

export const TRANSFORMATION_TERMS: Record<Transformation, Term> = withGlosses(
  {
    lu: { zhHant: '化祿', zhHans: '化禄', pinyin: 'Huà Lù', en: 'Prosperity', enShort: 'Lu' },
    quan: { zhHant: '化權', zhHans: '化权', pinyin: 'Huà Quán', en: 'Power', enShort: 'Quan' },
    ke: { zhHant: '化科', zhHans: '化科', pinyin: 'Huà Kē', en: 'Fame', enShort: 'Ke' },
    ji: { zhHant: '化忌', zhHans: '化忌', pinyin: 'Huà Jì', en: 'Obstacle', enShort: 'Ji' },
  },
  TRANSFORMATION_GLOSSES,
);

/** Indexed by Stem. */
export const STEM_TERMS: readonly Term[] = [
  { zhHant: '甲', zhHans: '甲', pinyin: 'Jiǎ', en: 'Yang Wood', enShort: 'Jia' },
  { zhHant: '乙', zhHans: '乙', pinyin: 'Yǐ', en: 'Yin Wood', enShort: 'Yi' },
  { zhHant: '丙', zhHans: '丙', pinyin: 'Bǐng', en: 'Yang Fire', enShort: 'Bing' },
  { zhHant: '丁', zhHans: '丁', pinyin: 'Dīng', en: 'Yin Fire', enShort: 'Ding' },
  { zhHant: '戊', zhHans: '戊', pinyin: 'Wù', en: 'Yang Earth', enShort: 'Wu' },
  { zhHant: '己', zhHans: '己', pinyin: 'Jǐ', en: 'Yin Earth', enShort: 'Ji' },
  { zhHant: '庚', zhHans: '庚', pinyin: 'Gēng', en: 'Yang Metal', enShort: 'Geng' },
  { zhHant: '辛', zhHans: '辛', pinyin: 'Xīn', en: 'Yin Metal', enShort: 'Xin' },
  { zhHant: '壬', zhHans: '壬', pinyin: 'Rén', en: 'Yang Water', enShort: 'Ren' },
  { zhHant: '癸', zhHans: '癸', pinyin: 'Guǐ', en: 'Yin Water', enShort: 'Gui' },
];

/** Indexed by Branch. */
export const BRANCH_TERMS: readonly Term[] = [
  { zhHant: '子', zhHans: '子', pinyin: 'Zǐ', en: 'Rat', enShort: 'Zi' },
  { zhHant: '丑', zhHans: '丑', pinyin: 'Chǒu', en: 'Ox', enShort: 'Chou' },
  { zhHant: '寅', zhHans: '寅', pinyin: 'Yín', en: 'Tiger', enShort: 'Yin' },
  { zhHant: '卯', zhHans: '卯', pinyin: 'Mǎo', en: 'Rabbit', enShort: 'Mao' },
  { zhHant: '辰', zhHans: '辰', pinyin: 'Chén', en: 'Dragon', enShort: 'Chen' },
  { zhHant: '巳', zhHans: '巳', pinyin: 'Sì', en: 'Snake', enShort: 'Si' },
  { zhHant: '午', zhHans: '午', pinyin: 'Wǔ', en: 'Horse', enShort: 'Wu' },
  { zhHant: '未', zhHans: '未', pinyin: 'Wèi', en: 'Goat', enShort: 'Wei' },
  { zhHant: '申', zhHans: '申', pinyin: 'Shēn', en: 'Monkey', enShort: 'Shen' },
  { zhHant: '酉', zhHans: '酉', pinyin: 'Yǒu', en: 'Rooster', enShort: 'You' },
  { zhHant: '戌', zhHans: '戌', pinyin: 'Xū', en: 'Dog', enShort: 'Xu' },
  { zhHant: '亥', zhHans: '亥', pinyin: 'Hài', en: 'Pig', enShort: 'Hai' },
];

export const BRIGHTNESS_TERMS: Record<Brightness, Term> = {
  miao: { zhHant: '廟', zhHans: '庙', pinyin: 'Miào', en: 'Brilliant', enShort: 'Bril' },
  wang: { zhHant: '旺', zhHans: '旺', pinyin: 'Wàng', en: 'Bright', enShort: 'Brt' },
  de: { zhHant: '得', zhHans: '得', pinyin: 'Dé', en: 'Favourable', enShort: 'Fav' },
  li: { zhHant: '利', zhHans: '利', pinyin: 'Lì', en: 'Advantageous', enShort: 'Adv' },
  ping: { zhHant: '平', zhHans: '平', pinyin: 'Píng', en: 'Neutral', enShort: 'Neu' },
  bu: { zhHant: '不', zhHans: '不', pinyin: 'Bù', en: 'Weak', enShort: 'Wk' },
  xian: { zhHant: '陷', zhHans: '陷', pinyin: 'Xiàn', en: 'Fallen', enShort: 'Fall' },
};

export const BUREAU_TERMS: Record<BureauElement, Term> = {
  water: {
    zhHant: '水二局',
    zhHans: '水二局',
    pinyin: 'Shuǐ Èr Jú',
    en: 'Water 2',
    enShort: 'Water 2',
  },
  wood: {
    zhHant: '木三局',
    zhHans: '木三局',
    pinyin: 'Mù Sān Jú',
    en: 'Wood 3',
    enShort: 'Wood 3',
  },
  metal: {
    zhHant: '金四局',
    zhHans: '金四局',
    pinyin: 'Jīn Sì Jú',
    en: 'Metal 4',
    enShort: 'Metal 4',
  },
  earth: {
    zhHant: '土五局',
    zhHans: '土五局',
    pinyin: 'Tǔ Wǔ Jú',
    en: 'Earth 5',
    enShort: 'Earth 5',
  },
  fire: {
    zhHant: '火六局',
    zhHans: '火六局',
    pinyin: 'Huǒ Liù Jú',
    en: 'Fire 6',
    enShort: 'Fire 6',
  },
};

/** Pick the label for a term in the given mode. Stars default to pinyin in 'en' mode. */
export function label(term: Term, mode: LabelMode, preferShort = false): string {
  switch (mode) {
    case 'zh':
      return term.zhHant;
    case 'pinyin':
      return term.pinyin;
    case 'en':
      return preferShort ? term.enShort : term.en;
  }
}

/** The overlay layers and the small limit. */
export const OVERLAY_TERMS: Record<'decade' | 'childLimit' | 'year' | 'smallLimit', Term> = {
  decade: {
    zhHant: '大限',
    zhHans: '大限',
    pinyin: 'Dà Xiàn',
    en: 'Decade',
    enShort: 'D',
    gloss:
      'The ten-year period (大限) in effect. Its palace acts as a second Life palace for those years, with its own Four Transformations.',
  },
  childLimit: {
    zhHant: '童限',
    zhHans: '童限',
    pinyin: 'Tóng Xiàn',
    en: 'Child limit',
    enShort: 'C',
    gloss:
      'Before the first decade starts, each early year is read from a fixed palace: age 1 Life, 2 Wealth, 3 Health, 4 Spouse, 5 Fortune, 6 Career.',
  },
  year: {
    zhHant: '流年',
    zhHans: '流年',
    pinyin: 'Liú Nián',
    en: 'Annual',
    enShort: 'A',
    gloss:
      'The year in focus (流年). The palace of the year’s branch acts as that year’s Life palace, and the year’s stem sets its Four Transformations.',
  },
  smallLimit: {
    zhHant: '小限',
    zhHans: '小限',
    pinyin: 'Xiǎo Xiàn',
    en: 'Small limit',
    enShort: 'S',
    gloss:
      'A second one-year palace (小限) that moves one palace per year of age from a starting point set by the birth year.',
  },
};

const MOVING_BASE: Record<
  MovingStarId,
  { zhHant: string; zhHans: string; pinyin: string; enShort: string; star: AuxStarId }
> = {
  lu: { zhHant: '祿', zhHans: '禄', pinyin: 'Lù', enShort: 'Lu', star: 'lucun' },
  yang: { zhHant: '羊', zhHans: '羊', pinyin: 'Yáng', enShort: 'Yang', star: 'qingyang' },
  tuo: { zhHant: '陀', zhHans: '陀', pinyin: 'Tuó', enShort: 'Tuo', star: 'tuoluo' },
  chang: { zhHant: '昌', zhHans: '昌', pinyin: 'Chāng', enShort: 'Chang', star: 'wenchang' },
  qu: { zhHant: '曲', zhHans: '曲', pinyin: 'Qǔ', enShort: 'Qu', star: 'wenqu' },
  kui: { zhHant: '魁', zhHans: '魁', pinyin: 'Kuí', enShort: 'Kui', star: 'tiankui' },
  yue: { zhHant: '鉞', zhHans: '钺', pinyin: 'Yuè', enShort: 'Yue', star: 'tianyue' },
  ma: { zhHant: '馬', zhHans: '马', pinyin: 'Mǎ', enShort: 'Ma', star: 'tianma' },
  luan: { zhHant: '鸞', zhHans: '鸾', pinyin: 'Luán', enShort: 'Luan', star: 'hongluan' },
  xi: { zhHant: '喜', zhHans: '喜', pinyin: 'Xǐ', enShort: 'Xi', star: 'tianxi' },
};

/** The natal star a moving star mirrors. */
export function movingStarBase(id: MovingStarId): AuxStarId {
  return MOVING_BASE[id].star;
}

/**
 * Term for a moving star: 運 (decade) or 流 (annual) + the star's character,
 * e.g. 流羊 "Annual Qing Yang".
 */
export function movingStarTerm(id: MovingStarId, layer: 'decade' | 'year'): Term {
  const base = MOVING_BASE[id];
  const star = AUX_STAR_TERMS[base.star];
  const decade = layer === 'decade';
  const [zhHant, zhHans, pinyin] = decade ? ['運', '运', 'Yùn'] : ['流', '流', 'Liú'];
  const en = `${decade ? 'Decade' : 'Annual'} ${star.enShort}`;
  return {
    zhHant: zhHant + base.zhHant,
    zhHans: zhHans + base.zhHans,
    pinyin: `${pinyin} ${base.pinyin}`,
    en,
    enShort: base.enShort,
    gloss: `The ${decade ? 'decade' : 'annual'} counterpart of ${star.enShort}, placed from the ${
      decade ? 'decade palace’s' : 'year’s'
    } stem and branch. ${star.gloss ?? ''}`.trim(),
  };
}
