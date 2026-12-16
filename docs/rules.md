# Rule choices and sources

Every school-dependent rule the engine uses is recorded here with its source.
See PLAN.md §4 and §10.

## Default preset

| Setting           | Default                  | Notes                                   |
| ----------------- | ------------------------ | --------------------------------------- |
| `yearBoundary`    | `lunarNewYear`           | Traditional ZWDS                        |
| `monthBoundary`   | `lunar`                  | `solarTerms` is paired with `liChun`    |
| `leapMonth`       | `splitAt15`              | Days 1–15 current month, 16+ next month |
| `lateZiHour`      | `nextDay`                | 23:00–24:00 counts as the next day      |
| `trueSolarTime`   | off                      |                                         |
| `transformations` | `quanshu` (紫微斗數全書) | 庚 = 陽武陰同                           |
| `kuiYue`          | `standard`               |                                         |
| `brightnessTable` | `quanshu`                |                                         |

## Engine behaviour that is not a ruleset option

- **Daylight saving time** is always removed: when tzdata says DST was in effect,
  the birth time is moved back to standard time and the chart carries a warning.
  (Skipped when true solar time is on, since that works from the UTC instant.)
- **Solar-term moments** (Li Chun, and the month boundaries under `solarTerms`)
  come from `lunar-typescript`, which gives them in China Standard Time (UTC+8).
  The engine compares them with the local time of the birth zone, so births in
  other zones within a few hours of a solar term can land on the wrong side.
- **Supported years:** 1900–2100.
- **Zhongzhou brightness table** is not available yet; choosing it falls back to
  `quanshu` with a warning.

## Validation against iztro (Phase 1)

`packages/core/test/oracle.test.ts` compares every field both engines produce
(palaces, stems, roles, bureau, all 30 v1 stars with brightness and
transformations, decades, small limits, Life and Body Masters).

- Default ruleset, 10,000 random births 1901–2099: **0 mismatches**.
- `leapMonth: 'asCurrent'` (iztro `fixLeap=false`), 2,500 births: 0 mismatches.
- `lateZiHour: 'sameDay'` (iztro `dayDivide='current'`), 2,500 births: 0 mismatches.
- CI runs 1,000 births on every push; set `ORACLE_RUNS=10000` for the full run.
- The oracle found one engine bug (late-Zi shift on 31 December lost a year),
  now fixed with a regression test.

## Time overlays (Phase 3)

`computeHoroscope(chart, year)` builds the decade and annual layers for one lunar year
of life (ages 1–120, 虛歲, counted from the chart's own year pillar, so a Li Chun
chart counts from the Li Chun year).

- **Decade (大限):** the palace whose decade contains the age. Its stem sets the
  decade's Four Transformations and moving stars (運祿, 運羊 …); the roles count from it
  as a second Life palace.
- **Child limit (童限):** before the first decade (ages 1 to bureau − 1; at least age 1,
  since the smallest bureau is 2) the decade layer uses a fixed palace for each age:
  1 Life, 2 Wealth, 3 Health, 4 Spouse, 5 Fortune, 6 Career.
- **Annual (流年):** the palace at the year branch is the annual Life palace. The year
  stem sets the annual transformations and moving stars (流祿, 流羊 …).
- **Moving stars**, the same rules for both layers, from the layer's stem and branch:
  祿 羊 陀 魁 鉞 follow the natal 祿存 and 魁鉞 rules (the `kuiYue` option applies); 馬
  follows the branch triad; 鸞 counts back from 卯 by the branch and 喜 is opposite it;
  昌 and 曲 have their own stem tables (`tables/moving.ts`):

  | Stem | 甲  | 乙  | 丙  | 丁  | 戊  | 己  | 庚  | 辛  | 壬  | 癸  |
  | ---- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | 昌   | 巳  | 午  | 申  | 酉  | 申  | 酉  | 亥  | 子  | 寅  | 卯  |
  | 曲   | 酉  | 申  | 午  | 巳  | 午  | 巳  | 卯  | 寅  | 子  | 亥  |

- **Small limit (小限):** shown for the year's age, from the natal small-limit ages.

Validation: `test/oracle-horoscope.test.ts` compares the layer stems and branches,
all 12 roles, the transformations, the 20 moving stars, the child-limit choice, the
age and the small limit with iztro's `horoscope()`. 5,000 random births × random ages
1–90: **0 mismatches** (CI runs 1,000). A planted error in the 流曲 table was caught.

In Chinese label mode, overlay transformation badges are marked 限 / 年 (限祿, 年忌)
rather than 大 / 流, because 流祿 is also the name of a moving star. Palace roles keep
the usual 大命 / 流命 shorthand.

## Choices taken from iztro rather than an independent source

The brightness table was written from the traditional tables. Two cells where
that reading was uncertain were set to iztro's values:

| Star | Branch | Value used | Alternative seen |
| ---- | ------ | ---------- | ---------------- |
| 太陽 | 酉     | 平         | 陷               |
| 太陰 | 酉     | 旺         | 不               |

Auxiliary-star brightness (文昌, 文曲, 火星, 鈴星, 擎羊, 陀羅) follows the common
traditional pattern and matches iztro. 祿存, 天馬, 左輔, 右弼, 天魁, 天鉞, 地空,
地劫, 紅鸞 and 天喜 are not rated.

## Notes for the `zhongzhou` preset

- iztro's `zhongzhou` algorithm takes the **Life Master from the year branch**
  rather than the Life palace branch. If that matches 王亭之's texts, the preset
  needs a `lifeMaster` rule as well as a transformation table.

## Open items

- [ ] Verify the `zhongzhou` (王亭之) transformation cells, especially 庚 (陽武府同?),
      against the primary source before that preset ships.
- [ ] Verify the two brightness cells above (太陽 酉, 太陰 酉) against 紫微斗數全書.
- [ ] Verify the `kuiYue: 'variant'` placement for 庚 (currently 魁 午, 鉞 寅).
- [ ] Add golden charts from published books, and pre-1949 and post-2030 births.
      The current golden charts are hand-derived from the rules.
- [ ] Confirm the 童限 sequence (Life, Wealth, Health, Spouse, Fortune, Career) against
      a book source; some schools read the child years from the small limit instead.
- [ ] Check Lunar New Year dates 1900–2100 against an independent source such as
      the Hong Kong Observatory tables (PLAN.md §7.5).
