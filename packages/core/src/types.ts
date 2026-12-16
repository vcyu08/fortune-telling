/**
 * Core domain types (PLAN.md §3).
 *
 * Stems and branches are plain indices so that every placement rule can be
 * written as mod-10 / mod-12 arithmetic.
 */

/** Heavenly Stem index: 0 = 甲 Jia … 9 = 癸 Gui. */
export type Stem = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Earthly Branch index: 0 = 子 Zi … 11 = 亥 Hai. */
export type Branch = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export const PALACE_ROLES = [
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
] as const;
/** The 12 palace roles, in order counter-clockwise from the Life palace. */
export type PalaceRole = (typeof PALACE_ROLES)[number];

export const MAJOR_STARS = [
  // Zi Wei group
  'ziwei',
  'tianji',
  'taiyang',
  'wuqu',
  'tiantong',
  'lianzhen',
  // Tian Fu group
  'tianfu',
  'taiyin',
  'tanlang',
  'jumen',
  'tianxiang',
  'tianliang',
  'qisha',
  'pojun',
] as const;
export type MajorStarId = (typeof MAJOR_STARS)[number];

export const AUX_STARS = [
  'wenchang',
  'wenqu',
  'zuofu',
  'youbi',
  'tiankui',
  'tianyue',
  'lucun',
  'qingyang',
  'tuoluo',
  'huoxing',
  'lingxing',
  'dikong',
  'dijie',
  'tianma',
  'hongluan',
  'tianxi',
] as const;
/** The v1 auxiliary and malefic stars (PLAN.md §4.6). */
export type AuxStarId = (typeof AUX_STARS)[number];

/**
 * Moving stars of the decade and annual overlays (運 / 流 + this star):
 * 祿 羊 陀 昌 曲 魁 鉞 馬 鸞 喜.
 */
export const MOVING_STARS = [
  'lu',
  'yang',
  'tuo',
  'chang',
  'qu',
  'kui',
  'yue',
  'ma',
  'luan',
  'xi',
] as const;
export type MovingStarId = (typeof MOVING_STARS)[number];

/** Minor stars arrive in Phase 5; the union grows then. */
export type StarId = MajorStarId | AuxStarId;

export const TRANSFORMATIONS = ['lu', 'quan', 'ke', 'ji'] as const;
/** 化祿 / 化權 / 化科 / 化忌 */
export type Transformation = (typeof TRANSFORMATIONS)[number];

export const BRIGHTNESS_LEVELS = ['miao', 'wang', 'de', 'li', 'ping', 'bu', 'xian'] as const;
/** 廟 旺 得 利 平 不 陷, brightest first. */
export type Brightness = (typeof BRIGHTNESS_LEVELS)[number];

export type BureauElement = 'water' | 'wood' | 'metal' | 'earth' | 'fire';
export type BureauNumber = 2 | 3 | 4 | 5 | 6;

/** 長生 twelve growth stages; populated in Phase 5. */
export type StageId = string;

export type BirthDate =
  | { calendar: 'solar'; date: string } // ISO 'YYYY-MM-DD'
  | { calendar: 'lunar'; year: number; month: number; day: number; isLeapMonth: boolean };

export interface ChartInput {
  birth: BirthDate;
  /** 'HH:mm' local civil time. Omitted = unknown: use computeCandidateCharts(). */
  time?: string;
  /** IANA zone, e.g. "Asia/Hong_Kong". */
  tz: string;
  /** Needed for true solar time. */
  location?: { lat: number; lon: number };
  gender: 'male' | 'female';
}

export interface Ruleset {
  yearBoundary: 'lunarNewYear' | 'liChun';
  /** solarTerms = 節氣 months (立春 starts month 1). */
  monthBoundary: 'lunar' | 'solarTerms';
  /** Used only when monthBoundary is 'lunar'. */
  leapMonth: 'splitAt15' | 'asCurrent' | 'asNext';
  /** 晚子時 handling (23:00–24:00). */
  lateZiHour: 'nextDay' | 'sameDay';
  trueSolarTime: boolean;
  /** Named after sources; see PLAN.md §4.7. */
  transformations: 'quanshu' | 'zhongzhou' | 'custom';
  /** Required when transformations is 'custom': one [Lu, Quan, Ke, Ji] row per stem. */
  customTransformations?: TransformationTable;
  kuiYue: 'standard' | 'variant';
  brightnessTable: 'quanshu' | 'zhongzhou';
}

/** Indexed by Stem; each row is [Lu, Quan, Ke, Ji]. */
export type TransformationTable = readonly (readonly [StarId, StarId, StarId, StarId])[];

export interface Pillar {
  stem: Stem;
  branch: Branch;
}

export interface StarPlacement {
  id: StarId;
  brightness?: Brightness;
  transformation?: Transformation;
}

export interface Palace {
  branch: Branch;
  stem: Stem;
  role: PalaceRole;
  isBodyPalace: boolean;
  stars: StarPlacement[];
  /** The only place decades are stored. */
  decade: { startAge: number; endAge: number };
  smallLimitAges: number[];
  /** 12 growth stages (Phase 5). */
  changsheng?: StageId;
}

/** The time actually used for the chart, after all corrections (PLAN.md §4.1). */
export interface NormalizedTime {
  /** Local date and time used, 'YYYY-MM-DD HH:mm' (after DST / true solar corrections). */
  used: string;
  /** Minutes subtracted because daylight saving time was in effect. */
  dstCorrectionMinutes: number;
  /** Minutes added by the true solar time correction, if applied. */
  trueSolarCorrectionMinutes?: number;
  /** True if the time is within 10 minutes of an hour-branch boundary. */
  nearHourBoundary: boolean;
  /** True if 23:00–24:00 moved the calendar date to the next day. */
  lateZiShift: boolean;
}

export interface Chart {
  input: ChartInput;
  ruleset: Ruleset;
  /** Null for candidate charts built from an hour branch instead of a time. */
  time: NormalizedTime | null;
  pillars: Record<'year' | 'month' | 'day' | 'hour', Pillar>;
  lunar: { year: number; month: number; day: number; isLeap: boolean; hourBranch: Branch };
  /** The month number (1–12) used to place the palaces, after the leap / solar-term rules. */
  chartMonth: number;
  bureau: { element: BureauElement; number: BureauNumber };
  lifePalace: Branch;
  bodyPalace: Branch;
  lifeMaster: StarId;
  bodyMaster: StarId;
  /** Length 12, indexed by Branch. */
  palaces: Palace[];
  warnings: string[];
}

/** decade = 大限, childLimit = 童限 (before the first decade), year = 流年. */
export type OverlayKind = 'decade' | 'childLimit' | 'year';

export interface OverlayLayer {
  kind: OverlayKind;
  /** The layer's own Life palace. */
  lifePalace: Branch;
  /** Stem and branch of the layer: the palace's for a decade, the year's for a year. */
  stem: Stem;
  branch: Branch;
  /** The layer's role for each branch (length 12, indexed by Branch). */
  roles: PalaceRole[];
  /** The layer's Four Transformations, on natal stars. */
  transformations: { star: StarId; transformation: Transformation; branch: Branch }[];
  movingStars: { id: MovingStarId; branch: Branch }[];
  /** Age range covered: a decade, the child-limit year, or the single year. */
  ages: { startAge: number; endAge: number };
}

/** Time overlays for one year of life (PLAN.md §4.10, step 23). */
export interface Horoscope {
  /** The lunar year shown (Gregorian number of the year it mostly overlaps). */
  year: number;
  /** East Asian age (虛歲) in that year. */
  age: number;
  yearPillar: Pillar;
  decade: OverlayLayer;
  annual: OverlayLayer;
  /** The 小限 palace for this age. */
  smallLimit: Branch;
}
