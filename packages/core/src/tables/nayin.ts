import type { BureauElement, BureauNumber } from '../types';

/**
 * Na Yin (納音) element for each of the 30 stem-branch pairs of the 60-cycle,
 * in order: 甲子乙丑 海中金, 丙寅丁卯 爐中火, 戊辰己巳 大林木, …
 */
// prettier-ignore
export const NAYIN_NAMES = [
  '海中金', '爐中火', '大林木', '路旁土', '劍鋒金', '山頭火',
  '澗下水', '城頭土', '白蠟金', '楊柳木', '泉中水', '屋上土',
  '霹靂火', '松柏木', '長流水', '沙中金', '山下火', '平地木',
  '壁上土', '金箔金', '覆燈火', '天河水', '大驛土', '釵釧金',
  '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水',
] as const;

const ELEMENT_BY_CHAR: Record<string, BureauElement> = {
  金: 'metal',
  火: 'fire',
  木: 'wood',
  土: 'earth',
  水: 'water',
};

export const NAYIN_ELEMENTS: readonly BureauElement[] = NAYIN_NAMES.map((name) => {
  const element = ELEMENT_BY_CHAR[name.at(-1)!];
  if (!element) throw new Error(`Unknown Na Yin element in ${name}`);
  return element;
});

export const BUREAU_NUMBER: Record<BureauElement, BureauNumber> = {
  water: 2,
  wood: 3,
  metal: 4,
  earth: 5,
  fire: 6,
};
