/**
 * Label helpers for the three label modes (PLAN.md §5). Stars use their pinyin
 * name in English mode; palaces and transformations use English.
 */
import {
  AUX_STAR_TERMS,
  BRANCH_TERMS,
  BRIGHTNESS_TERMS,
  BUREAU_TERMS,
  MAJOR_STAR_TERMS,
  PALACE_TERMS,
  STEM_TERMS,
  TRANSFORMATION_TERMS,
  presetOf,
  type Branch,
  type Brightness,
  type BureauElement,
  type LabelMode,
  type PalaceRole,
  type Ruleset,
  type StarId,
  type Stem,
  type Term,
  type Transformation,
} from '@zwds/core';

export type TermKind = 'major star' | 'star' | 'malefic star' | 'palace' | 'transformation';

const MALEFICS = new Set<StarId>(['qingyang', 'tuoluo', 'huoxing', 'lingxing', 'dikong', 'dijie']);

export function starTerm(id: StarId): Term {
  return (
    (MAJOR_STAR_TERMS as Record<string, Term>)[id] ?? (AUX_STAR_TERMS as Record<string, Term>)[id]!
  );
}

export function isMajorStar(id: StarId): boolean {
  return id in MAJOR_STAR_TERMS;
}

export function starKind(id: StarId): TermKind {
  if (isMajorStar(id)) return 'major star';
  return MALEFICS.has(id) ? 'malefic star' : 'star';
}

export function isMalefic(id: StarId): boolean {
  return MALEFICS.has(id);
}

export function starLabel(id: StarId, mode: LabelMode): string {
  const t = starTerm(id);
  return mode === 'zh' ? t.zhHant : mode === 'pinyin' ? t.pinyin : t.enShort;
}

export function palaceLabel(role: PalaceRole, mode: LabelMode): string {
  const t = PALACE_TERMS[role];
  if (mode === 'zh') return t.zhHant;
  if (mode === 'pinyin') return t.pinyin.replace(/ Gōng$/, '');
  return t.en;
}

export function transformationLabel(t: Transformation, mode: LabelMode): string {
  const term = TRANSFORMATION_TERMS[t];
  // The badge is tiny: one character in Chinese, the pinyin syllable otherwise.
  return mode === 'zh' ? term.zhHant.slice(1) : term.enShort;
}

export function brightnessLabel(b: Brightness, mode: LabelMode): string {
  const t = BRIGHTNESS_TERMS[b];
  return mode === 'zh' ? t.zhHant : mode === 'pinyin' ? t.pinyin : t.enShort;
}

export function stemBranchLabel(stem: Stem, branch: Branch, mode: LabelMode): string {
  const s = STEM_TERMS[stem]!;
  const b = BRANCH_TERMS[branch]!;
  if (mode === 'zh') return s.zhHant + b.zhHant;
  if (mode === 'pinyin') return `${s.pinyin} ${b.pinyin}`;
  return `${s.enShort} ${b.enShort}`;
}

export function branchLabel(branch: Branch, mode: LabelMode): string {
  const b = BRANCH_TERMS[branch]!;
  return mode === 'zh' ? b.zhHant : mode === 'pinyin' ? b.pinyin : b.enShort;
}

export function bureauLabel(element: BureauElement, mode: LabelMode): string {
  const t = BUREAU_TERMS[element];
  return mode === 'zh' ? t.zhHant : mode === 'pinyin' ? t.pinyin : `${t.en} Bureau`;
}

const ZH_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '臘'];
const ZH_DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

function zhLunarDay(day: number): string {
  if (day <= 10) return `初${ZH_DIGITS[day]}`;
  if (day < 20) return `十${ZH_DIGITS[day - 10]}`;
  if (day === 20) return '二十';
  if (day < 30) return `廿${ZH_DIGITS[day - 20]}`;
  return '三十';
}

export function lunarDateLabel(
  lunar: { year: number; month: number; day: number; isLeap: boolean },
  mode: LabelMode,
): string {
  if (mode === 'zh') {
    return `${lunar.year}年 ${lunar.isLeap ? '閏' : ''}${ZH_MONTHS[lunar.month - 1]}月${zhLunarDay(lunar.day)}`;
  }
  return `${lunar.year}, ${lunar.isLeap ? 'leap ' : ''}month ${lunar.month}, day ${lunar.day}`;
}

/** Clock range of an hour branch, e.g. 子 → "23:00–00:59". */
export function hourRange(branch: Branch): string {
  const start = (branch * 2 + 23) % 24;
  const end = (start + 1) % 24;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(start)}:00–${p(end)}:59`;
}

/** Language tag for text in a given mode, for correct fonts and screen readers. */
export function langOf(mode: LabelMode): string | undefined {
  return mode === 'zh' ? 'zh-Hant' : mode === 'pinyin' ? 'zh-Latn-pinyin' : undefined;
}

/** "Quanshu 全書", or "Custom" when the settings match no preset. */
export function presetName(r: Ruleset): string {
  const p = presetOf(r);
  return p ? `${p.name} ${p.zh}` : 'Custom';
}
