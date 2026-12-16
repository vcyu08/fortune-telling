import type { AuxStarId, MajorStarId, PalaceRole, Transformation } from '../types';

/**
 * Short original descriptions shown in the glossary pop-ups (PLAN.md §5).
 * Written for beginners; cultural reference, not predictions.
 */

export const PALACE_GLOSSES: Record<PalaceRole, string> = {
  life: 'The core of the chart. Its stars describe temperament, outlook and the overall shape of a life; every other palace is read in relation to it.',
  siblings:
    'Brothers and sisters, and by extension close peers and colleagues of similar standing.',
  spouse:
    'Marriage and long-term partnership: the kind of partner one is drawn to and how the relationship tends to run.',
  children:
    'Children and the younger generation, students and protégés; also creativity and what one brings into being.',
  wealth:
    'How money comes and goes: earning style, attitude to spending, and the kind of income one is suited to.',
  health:
    'The body and its tendencies: constitution and how one handles strain. A traditional reading, not a medical one.',
  travel:
    'Life away from home: travel, moving, and how one comes across in the outside world. It sits opposite the Life palace.',
  friends:
    'Friends, acquaintances, staff and the wider social circle. Older books call it the Servants palace (僕役).',
  career:
    'Work and vocation: the field one is suited to, ambition, and how one performs in a role. It forms a trine with Life and Wealth.',
  property:
    'Home, land and property, and the atmosphere of the household; also family assets and inheritance.',
  fortune:
    'Inner life: contentment, tastes, spiritual outlook and how one enjoys life. Sometimes called the Mental palace.',
  parents:
    'Parents and elders, authority figures and one’s relationship with them; also documents and official matters.',
};

export const MAJOR_STAR_GLOSSES: Record<MajorStarId, string> = {
  ziwei:
    'The Emperor star, head of the northern group: dignity, leadership and a wish to be at the centre. It needs supporting stars to rule well.',
  tianji:
    'The strategist: intelligence, planning, adaptability and restless thought. Good at advising, prone to overthinking.',
  taiyang:
    'The Sun: generosity, openness and public life. It gives freely and is strongest in the daytime palaces.',
  wuqu: 'The general and wealth star: decisiveness, discipline and financial ability; can be blunt or solitary.',
  tiantong:
    'The star of ease and harmony: good nature, enjoyment and a youthful quality; tends to avoid conflict and hardship.',
  lianzhen:
    'A complex star of integrity and desire: principled, intense and political; can swing between discipline and indulgence.',
  tianfu:
    'The Treasury, head of the southern group: stability, prudence, care with resources and a steady temperament.',
  taiyin:
    'The Moon: gentleness, refinement and accumulated wealth, especially property. Strongest in the night palaces.',
  tanlang:
    'The Greedy Wolf: desire, charm, talent and appetite for life; social, artistic and drawn to pleasure and mystery.',
  jumen:
    'The Great Gate, star of speech: analysis, debate and doubt. Gifted with words, but prone to disputes.',
  tianxiang:
    'The Minister: service, fairness, diplomacy and good manners. It is shaped strongly by the stars beside it.',
  tianliang:
    'The Elder: protection, seniority and moral sense. A sheltering star, said to turn danger into safety.',
  qisha:
    'Seven Killings, the general on the front line: courage, independence and decisive action; lives by its own rules.',
  pojun:
    'The Army Breaker: change, clearing away the old, pioneering energy and impatience with convention.',
};

export const AUX_STAR_GLOSSES: Record<AuxStarId, string> = {
  wenchang: 'Literary talent: formal learning, writing and examinations. Paired with Wen Qu.',
  wenqu:
    'Artistic talent: eloquence, music and the arts, and informal learning. Paired with Wen Chang.',
  zuofu:
    'The left assistant: steady help from others and a talent for organising. Paired with You Bi.',
  youbi: 'The right assistant: flexible, behind-the-scenes help. Paired with Zuo Fu.',
  tiankui: 'The day noble: help from seniors and benefactors, and openly offered opportunities.',
  tianyue: 'The night noble: quieter help from benefactors behind the scenes.',
  lucun:
    'Stored wealth: steady, carefully kept resources and caution. Always flanked by Qing Yang and Tuo Luo.',
  qingyang:
    'A malefic star: sharp, forceful and confrontational; brings open obstacles and quick conflict.',
  tuoluo:
    'A malefic star: delay, entanglement and drawn-out problems; the slow partner of Qing Yang.',
  huoxing: 'A malefic star: sudden, fiery and impulsive energy; quick success or quick trouble.',
  lingxing: 'A malefic star: hidden, smouldering pressure; the quieter partner of Huo Xing.',
  dikong:
    'A void star: emptiness and loss in material matters, but openness to unconventional ideas.',
  dijie: 'A robbery star: sudden loss and reversal. Paired with Di Kong.',
  tianma:
    'The Sky Horse: movement, travel and change. Beside Lu Cun or a Lu transformation it suggests wealth through movement.',
  hongluan: 'The Red Phoenix: romance, marriage and celebration.',
  tianxi: 'Sky Joy: happy events, festivities and births. Always opposite Hong Luan.',
};

export const TRANSFORMATION_GLOSSES: Record<Transformation, string> = {
  lu: 'The transformation of prosperity. It adds ease, resources and good fortune to the star and palace it touches.',
  quan: 'The transformation of power. It adds authority, control and drive.',
  ke: 'The transformation of fame. It adds reputation, refinement and help in difficulty.',
  ji: 'The transformation of obstruction. It marks where effort, worry or attachment concentrate.',
};
