# Zi Wei Dou Shu (紫微斗數) Chart App — Implementation Plan

An English-language web app that takes a birth date, time, place and gender, computes a
complete Zi Wei Dou Shu natal chart, and shows it in the traditional 12-palace square
layout with English labels (Chinese and pinyin shown next to them), plus decade and
annual overlays.

---

## 1. Goals and non-goals

**v1 goals**
- A chart that is correct by the mainstream San He / Zhongzhou (三合 / 中州) conventions:
  14 major stars, the key auxiliary and malefic stars, the Four Transformations, brightness,
  decade limits and annual (flowing year) overlays.
- English first: every term has an English name, with pinyin and Chinese available
  (a toggle, plus hover or tap).
- Settings for the places where schools disagree, so users of different lineages can
  match the charts they already know.
- Short original explanations of each palace, star and transformation for beginners.

**Non-goals for v1**
- Full readings or predictions. A later phase adds layered interpretation (Section 9).
- Flying-star (Fei Xing 飛星 / 四化派) analysis, including self-transformations (自化).
  Planned for Phase 5.
- Accounts and syncing. Charts are saved locally first.

---

## 2. Architecture

```
┌─────────────────────────────┐
│  web (React + Vite)         │  input form · chart grid · overlays · glossary
└──────────────┬──────────────┘
               │ ChartInput → Chart (plain JSON)
┌──────────────▼──────────────┐
│  @zwds/core (pure TS)       │  calendar → palaces → stars → transformations → limits
│   ├─ calendar/              │  solar→lunar, stem-branch, hour branch, true solar time
│   ├─ engine/                │  placement rules (data-driven tables + small functions)
│   ├─ rules/                 │  school presets (variant tables)
│   └─ i18n/                  │  term dictionary: id → { zhHant, zhHans, pinyin, en, enShort, gloss }
└─────────────────────────────┘
```

- **Monorepo** (pnpm workspaces): `packages/core`, `apps/web`, and later `apps/api` if
  server-side rendering or sharing needs it.
- **TypeScript throughout.** The core has no dependencies except the calendar library, so
  the same code runs in the browser, in Node and in tests.
- **The engine is deterministic and pure:** `computeChart(input, ruleset) → Chart`. No I/O.
  The output is serializable JSON, so charts can be shared as URLs.
- **Data-driven tables:** star placements, brightness and transformation tables live in
  typed constant tables keyed by stem and branch indices, not in branching code. Each
  school variant is a table override.

### Build vs. buy
- **Calendar:** use [`lunar-javascript`](https://github.com/6tail/lunar-javascript) (6tail),
  a mature library for lunar dates, stem-branch pillars and solar terms. Writing our own
  lunar calendar would be a large source of bugs with no benefit.
- **ZWDS engine:** write our own, so we control the variant rules, the English terms and
  how the code is structured. Use the open-source [`iztro`](https://github.com/SylarLong/iztro)
  library as a **test oracle**: comparing thousands of random birth dates against it catches
  placement bugs quickly. If time to market matters more than control, iztro has en-US
  support and could be the engine itself. Wrapping it is the fallback plan.

---

## 3. Domain model (core types)

```ts
type Stem   = 0..9    // 甲乙丙丁戊己庚辛壬癸  (Jia … Gui)
type Branch = 0..11   // 子丑寅卯辰巳午未申酉戌亥 (Zi … Hai)

type BirthDate =
  | { calendar: 'solar'; date: string }                                  // ISO 'YYYY-MM-DD'
  | { calendar: 'lunar'; year: number; month: number; day: number; isLeapMonth: boolean }

interface ChartInput {
  birth: BirthDate
  time?: string                                       // 'HH:mm' local civil time; omitted = unknown:
                                                      // use computeCandidateCharts() (see §6)
  tz: string                                          // IANA tz, e.g. "Asia/Hong_Kong"
  location?: { lat: number; lon: number }             // needed for true solar time
  gender: 'male' | 'female'
}
// If ruleset.trueSolarTime is on but location is missing, the correction is skipped
// and the chart carries a warning saying so.

interface Ruleset {
  yearBoundary: 'lunarNewYear' | 'liChun'
  monthBoundary: 'lunar' | 'solarTerms'                // solarTerms = 節氣 months (立春 starts month 1)
  leapMonth: 'splitAt15' | 'asCurrent' | 'asNext'      // used only when monthBoundary is 'lunar'
  lateZiHour: 'nextDay' | 'sameDay'                    // 晚子時 handling (23:00–24:00)
  trueSolarTime: boolean
  transformations: 'quanshu' | 'zhongzhou' | 'custom'  // named after sources; see §4.7
  kuiYue: 'standard' | 'variant'
  brightnessTable: 'quanshu' | 'zhongzhou'
}

interface Chart {
  input: ChartInput; ruleset: Ruleset
  pillars: Record<'year' | 'month' | 'day' | 'hour', { stem: Stem; branch: Branch }>
  lunar: { year: number; month: number; day: number; isLeap: boolean; hourBranch: Branch }
  bureau: { element: 'water'|'wood'|'metal'|'earth'|'fire'; number: 2|3|4|5|6 }
  lifePalace: Branch; bodyPalace: Branch
  lifeMaster: StarId; bodyMaster: StarId
  palaces: Palace[]                                    // length 12, indexed by Branch
}

interface Palace {
  branch: Branch; stem: Stem
  role: PalaceRole                                     // 'life' | 'siblings' | … | 'parents'
  isBodyPalace: boolean
  stars: StarPlacement[]                               // { id, brightness?, transformation? }
  decade: { startAge: number; endAge: number }        // the only place decades are stored
  smallLimitAges: number[]
  changsheng?: StageId                                 // 12 growth stages (Phase 5)
}
```

Use **branch-indexed arrays** with mod-12 arithmetic everywhere: `fwd(b, n)` (clockwise)
and `back(b, n)` (counter-clockwise). Almost every placement rule reduces to "start at
branch X, count N steps in direction D."

---

## 4. Calculation pipeline

Each step is its own small, separately tested function.

### 4.1 Time normalization
1. Read the local civil time in its IANA zone and resolve the historical UTC offset,
   including DST. Historical DST in China (1986–91), Hong Kong and Taiwan catches people out.
2. *(Optional)* **True solar time**: add a longitude correction (4 min per degree away from
   the zone meridian) and the equation of time. Show the corrected time to the user.
3. Find the **hour branch**: 23:00–00:59 is Zi, 01:00–02:59 is Chou, and so on. Apply the
   `lateZiHour` rule. Flag births within ±10 minutes of a boundary so the user can check
   both charts. Do this check on the final time, after any true solar time correction.
4. If the correction moves the time past midnight, the civil date changes too. Finish all
   time normalization before the calendar conversion, because a different date means a
   different lunar day, and so a different Zi Wei position.

### 4.2 Calendar conversion
5. Convert the solar date to a lunar date (year, month, day, leap flag) with `lunar-javascript`.
6. Find the year stem and branch, using the year-boundary rule. ZWDS traditionally uses
   Lunar New Year. This setting matters beyond the year pillar: the year stem's yin/yang
   sets the decade direction, and the year stem sets every palace stem (五虎遁). Switching
   to Li Chun can therefore change a large part of the chart for births between the two dates.
7. Find the birth month using `monthBoundary`. With `lunar` (the default), use the lunar
   month. Leap month: by default, days 1–15 count as the current month and days 16 onward
   count as the next month (`splitAt15`); this is configurable. With `solarTerms`, the month
   is set by the 12 節 solar terms (立春 starts month 1, 驚蟄 month 2, …) and leap months
   do not arise. `lunar-javascript` provides the solar-term times.
   The schools that start the year at Li Chun also count months by solar terms, so the
   ruleset ties the two together: `yearBoundary: 'liChun'` comes with
   `monthBoundary: 'solarTerms'` in the presets, and the settings panel warns if a user
   mixes Li Chun years with lunar months. The lunar *day* is still used for Zi Wei in both modes.

### 4.3 Palaces
8. **Life palace (命宮):** start at Yin (寅) as month 1, count forward to the birth month (step 7),
   then count *backward* by the hour index (Zi = 0).
9. **Body palace (身宮):** from the same month position, count *forward* by the hour index.
10. **The 12 palace roles** run counter-clockwise from Life: Life → Siblings → Spouse →
   Children → Wealth → Health → Travel → Friends → Career → Property → Fortune → Parents.
11. **Palace stems (五虎遁):** the year stem sets the stem of the Yin palace: 甲/己 → 丙,
    乙/庚 → 戊, 丙/辛 → 庚, 丁/壬 → 壬, 戊/癸 → 甲. Then increment clockwise.

### 4.4 Five Element Bureau (五行局)
12. Take the Na Yin (納音) element of the Life palace's stem and branch: Water 2, Wood 3,
    Metal 4, Earth 5, Fire 6. Implement it as a 60-pair lookup table.

### 4.5 Major stars (14 主星)
13. **Zi Wei position** from the bureau number *n* and lunar day *d*: find the smallest
    *x* ≥ 0 such that (d + x) is divisible by *n*, and let q = (d + x) / n. Start at Yin and
    move q − 1 steps clockwise. Then, if *x* is odd, move back *x* steps; if *x* is even,
    move forward *x* steps. Test all 5 × 30 combinations against the classic lookup table.
14. **Zi Wei group** (counter-clockwise from Zi Wei): Tian Ji −1, Tai Yang −3, Wu Qu −4,
    Tian Tong −5, Lian Zhen −8.
15. **Tian Fu** mirrors Zi Wei across the Yin–Shen axis: `tf = (4 − zw) mod 12`, with Zi = 0.
16. **Tian Fu group** (clockwise from Tian Fu): Tai Yin +1, Tan Lang +2, Ju Men +3,
    Tian Xiang +4, Tian Liang +5, Qi Sha +6, Po Jun +10.

### 4.6 Auxiliary and malefic stars (v1 set)
| Star | Rule |
|---|---|
| Wen Chang 文昌 / Wen Qu 文曲 | by hour: Chang starts at Xu (戌) and counts back; Qu starts at Chen (辰) and counts forward |
| Zuo Fu 左輔 / You Bi 右弼 | by month: Fu starts at Chen and counts forward; Bi starts at Xu and counts back |
| Tian Kui 天魁 / Tian Yue 天鉞 | by year stem (table, with a variant for 庚/辛) |
| Lu Cun 祿存 | by year stem: 甲寅 乙卯 丙巳 丁午 戊巳 己午 庚申 辛酉 壬亥 癸子 |
| Qing Yang 擎羊 / Tuo Luo 陀羅 | Lu Cun +1 / −1 |
| Huo Xing 火星 / Ling Xing 鈴星 | year-branch triad sets the starting branch, then count forward by hour |
| Di Kong 地空 / Di Jie 地劫 | start at Hai (亥): Jie counts forward by hour, Kong counts back |
| Tian Ma 天馬 | year-branch triad: 寅午戌→申, 申子辰→寅, 巳酉丑→亥, 亥卯未→巳 |
| Hong Luan 紅鸞 / Tian Xi 天喜 | Luan starts at Mao (卯) and counts back by year branch; Xi is opposite it |

Milestone Phase 5 adds the minor stars (天刑, 天姚, 三台, 八座, 恩光, 天貴, 台輔, 封誥, 天官, 天福,
孤辰, 寡宿, 蜚廉, 破碎, 華蓋, 咸池, 天空, 旬空, 截空 …) and the 12-star cycles: 長生 (growth
stages), 博士, 歲前 (Tai Sui) and 將前. Each one is a table entry plus a rule function.

### 4.7 Four Transformations (四化)
17. Look up the year stem in the transformation table (Lu / Quan / Ke / Ji, rendered as
    Prosperity / Power / Fame / Obstacle):

| Stem | 祿 Lu | 權 Quan | 科 Ke | 忌 Ji |
|---|---|---|---|---|
| 甲 | Lian Zhen | Po Jun | Wu Qu | Tai Yang |
| 乙 | Tian Ji | Tian Liang | Zi Wei | Tai Yin |
| 丙 | Tian Tong | Tian Ji | Wen Chang | Lian Zhen |
| 丁 | Tai Yin | Tian Tong | Tian Ji | Ju Men |
| 戊 | Tan Lang | Tai Yin | You Bi* | Tian Ji |
| 己 | Wu Qu | Tan Lang | Tian Liang | Wen Qu |
| 庚 | Tai Yang | Wu Qu | Tai Yin* | Tian Tong* |
| 辛 | Ju Men | Tai Yang | Wen Qu | Wen Chang |
| 壬 | Tian Liang | Zi Wei | Zuo Fu* | Wu Qu |
| 癸 | Po Jun | Ju Men | Tai Yin | Tan Lang |

This table is the **`quanshu` preset** (紫微斗數全書), the default. Lineages disagree on
the cells marked \*. The ruleset sets them, and the app shows which preset is active.

Presets are named after their source, not after a region, and each differing cell is
recorded in `docs/rules.md` with a citation:
- `quanshu`: the table above (庚 = 陽武陰同, 壬 Ke = Zuo Fu, 戊 Ke = You Bi).
- `zhongzhou` (王亭之, 中州派): differs at 庚, which is 陽武府同 (Tian Fu takes Fame instead
  of Tai Yin). **Verify against the primary source before shipping**, along with any other
  cells where it differs.
- `custom`: the user edits any cell.
More lineages can be added later as presets, each with a cited source.

18. The same function applies to the decade, year and month stems for the overlays, and to
    each palace's own stem for the flying-star view in Phase 5.

### 4.8 Brightness (廟旺得利平不陷)
19. A 14 × 12 table for the major stars, plus rows for the auxiliary stars that have
    brightness. Store both the Quanshu and Zhongzhou tables, since they differ in a few cells.

### 4.9 Life and Body Masters
20. **Life Master (命主)** comes from the Life palace branch; **Body Master (身主)** comes
    from the year branch. Both are lookup tables.

### 4.10 Time limits
Decades and small limits are part of the natal chart (every palace cell shows its decade),
so they are built in Phase 1. The annual overlay is built in Phase 3.

21. **Decades (大限):** the first decade is in the Life palace and starts at age = bureau
    number. Yang-year males and Yin-year females move clockwise; the other two move
    counter-clockwise. Each step adds 10 years.
22. **Small limits (小限):** the year-branch triad sets the starting branch (寅午戌→辰,
    申子辰→戌, 巳酉丑→未, 亥卯未→丑). Males count clockwise and females counter-clockwise.
23. **Annual (流年):** the palace at the current year's branch becomes the annual Life palace.
    Apply that year's stem transformations and its moving stars (流羊, 流陀, 流昌, 流曲, 流馬, 流魁鉞).
24. **Monthly and daily (流月/流日):** Phase 5.

All ages use **East Asian reckoning** (虛歲): age 1 at birth. The UI says so and shows the
Western age too.

---

## 5. English terminology layer

No single English convention exists for these terms, so make translation a first-class part of the data.

- `i18n/terms.ts` holds one entry per term id:
  `{ zhHant, zhHans, pinyin, en, enShort, gloss }`.
  Example: `ziwei: { zhHant:'紫微', pinyin:'Zǐ Wēi', en:'Emperor Star', enShort:'Zi Wei' }`.
- Three label modes: **English** (Career palace, Power), **Pinyin** (Guan Lu, Hua Quan) and
  **Chinese** (官祿, 化權). Hovering or tapping a label always shows the other two.
- Use pinyin names as the default for stars, since English renderings of them vary a lot,
  and English names for palaces and transformations, since those renderings are fairly settled.
- Write the glossary content (one or two original paragraphs per star and palace) ourselves.
  Do not copy translated book text, for copyright reasons.

---

## 6. UI / UX

**Input form**
- Date picker with a solar/lunar toggle (lunar input needs a leap-month checkbox).
- Time picker plus an "unknown time" option. With an unknown time the app shows the 12
  candidate charts, one per two-hour period, as thumbnails the user can open and compare
  (`computeCandidateCharts(input, ruleset) → Chart[12]`). It does not offer a partial
  chart: the hour sets the Life palace, which sets the bureau, which sets Zi Wei and so all
  14 major stars, the palace roles and the decades. Only the year- and month-based stars
  and the palace stems are independent of the hour, which is too little to be useful.
- City search that resolves to lat/lon and an IANA zone, using an offline GeoNames
  `cities15000` subset with no external calls. Gender is required, and the form explains why:
  it sets the direction of the decades and the small limits.
- A collapsible "Advanced / School settings" panel holding the `Ruleset`.

**Chart view**: the traditional 4 × 4 square.
```
┌──────┬──────┬──────┬──────┐
│  巳  │  午  │  未  │  申  │
├──────┼──────┴──────┼──────┤
│  辰  │   center:   │  酉  │
├──────┤  pillars,   ├──────┤
│  卯  │  bureau,    │  戌  │
│      │  masters    │      │
├──────┼──────┬──────┼──────┤
│  寅  │  丑  │  子  │  亥  │
└──────┴──────┴──────┴──────┘
```
- Each cell shows: major stars with brightness and transformation badges, auxiliary stars
  in a smaller tier, then palace name, stem-branch and decade age range. Minor stars (a
  third tier) and the growth stage arrive with Phase 5; leave room for them in the layout.
- Clicking a palace highlights its **Three Directions and Four Squares** (三方四正): the
  palace itself, the palace opposite, and the two in trine. Draw connecting lines in SVG.
- A timeline scrubber for decade and year. Overlay stars and transformations use a distinct
  colour, and palace labels change to show annual roles ("Annual Career").
- Responsive layout: on small phones the grid becomes a palace list plus a minimap, since
  12 dense cells do not fit at 360 px.
- Export as PNG or SVG, and share as a URL that encodes the input and ruleset in the URL
  fragment (`#…`), so birth details are never sent to a server or written to its logs.

**Stack:** React with TypeScript, Vite, Tailwind or CSS modules, and SVG for the chart
overlay lines. Zustand or React state is enough here. Local storage holds saved charts.

**Mobile (iOS) strategy**

The engine is plain TypeScript with no browser or server dependencies, so every route below
reuses it. Only the UI layer differs.

1. **Installable web app (PWA), Phase 4.** Add a web app manifest, icons and a service
   worker (e.g. `vite-plugin-pwa`) that caches the app shell and the city database, so the
   app works fully offline once installed. On iOS users install it with Safari's
   "Add to Home Screen"; the form shows a short hint for this. Home Screen web apps are not
   subject to Safari's 7-day storage limit for websites, so saved charts persist. Also needed:
   safe-area insets (`env(safe-area-inset-*)`), `apple-touch-icon`, a standalone display
   mode, and touch targets of at least 44 pt.
2. **Native shell with Capacitor, Phase 7 (optional).** Wrap the same Vite build in an iOS
   app for an App Store listing. Add native touches so it is more than a website in a
   wrapper: share sheet for chart images, haptics, and optionally a Home Screen widget
   showing the current year's annual palace. Store charts with Capacitor Preferences or
   SQLite instead of web storage. Needs a Mac with Xcode and an Apple Developer account
   ($99/year). See the App Store risk in §10.
3. **React Native / Expo (not planned).** Only if the web view proves too slow for the
   12-palace grid. It would reuse `@zwds/core` but redo all Phase 2 UI work.

---

## 7. Testing strategy (the most important part)

Errors in the chart logic are silent: a wrong chart still looks plausible. So:

1. **Unit tables:** each rule function is tested exhaustively over its small domain
   (e.g. Zi Wei placement for 5 bureaus × 30 days = 150 cases, against the classic table).
2. **Golden charts:** about 30 hand-checked charts from published books and well-known
   public figures' charts with documented birth data. Cover edge cases: leap months, births
   at 23:30, births on Lunar New Year's Eve and Day, a DST-period birth, the Southern
   Hemisphere, and births before 1949 and after 2030.
3. **Oracle fuzzing:** 10,000 random birth datetimes, comparing `@zwds/core` against
   `iztro` with an equivalent ruleset and true solar time off (iztro does not apply that
   correction). Each mismatch either reveals a bug or gets documented as a variant difference.
4. **Invariants (property tests with fast-check):** exactly 14 major stars are placed; Tian Fu
   mirrors Zi Wei; Qing Yang and Tuo Luo flank Lu Cun; the 12 palaces have distinct roles;
   the decades cover 12 palaces with no gaps; the Body palace always falls in Life, Spouse,
   Wealth, Travel, Career or Fortune.
5. **Calendar boundaries:** solar-to-lunar conversion at every Lunar New Year from 1900 to 2100,
   checked against an independent second source (e.g. Hong Kong Observatory tables).
   Comparing `lunar-javascript` with its own tables proves nothing.

---

## 8. Milestones

| Phase | Scope | Exit criteria |
|---|---|---|
| **0. Setup** (2–3 days) | Monorepo, TypeScript, Vitest, lint, CI; term dictionary skeleton | CI green |
| **1. Core engine** (1.5–2 weeks) | §4.1–4.9 plus decades and small limits (§4.10 steps 21–22): palaces, bureau, 14 major stars, v1 auxiliary stars, transformations, brightness, masters | Unit tables and about 10 golden charts pass; zero unexplained oracle mismatches (each remaining one documented as a variant difference) |
| **2. Chart UI** (1.5 weeks) | Input form, 4 × 4 grid, label modes, 三方四正 highlight, glossary popovers | Chart data for golden charts matches the reference; visual snapshot tests of the grid pass |
| **3. Time overlays** (1 week) | Annual chart plus moving stars (§4.10 step 23), decade/year timeline scrubber | Golden annual charts pass |
| **4. Polish** (1–1.5 weeks) | Mobile layout, installable PWA (manifest, service worker, offline cache, iOS safe areas), PNG/SVG export, share URL, saved charts, unknown-time mode, school presets | Usability pass on mobile; installs from Safari on iPhone and works in airplane mode; accessibility audit (contrast, screen-reader palace summaries) |
| **5. Depth** (later) | Minor stars and 12-star cycles (including 長生 growth stages), monthly and daily limits, Flying-star / palace-stem transformations, self-transformations (自化) | — |
| **6. Interpretation** (later) | Rule-based snippets (star + palace + brightness + transformation), then an optional LLM-written reading grounded in the computed chart JSON | Content reviewed by a practitioner |
| **7. iOS app** (optional, 1–2 weeks) | Capacitor shell around the web build (`apps/ios`), native share sheet, haptics, native storage, optional widget, App Store listing | Passes App Review; TestFlight build used on a real device |

---

## 9. Interpretation roadmap (post-v1)
- **Layer 1, static:** original text per star, per palace, and per star in each palace.
- **Layer 2, pattern detection:** recognize named star patterns (格局) such as 紫府同宮,
  機月同梁 and 殺破狼, plus 祿馬交馳 and 羊陀夾忌, as rules over the computed chart.
- **Layer 3, optional AI reading:** send the structured chart JSON and the detected patterns
  to an LLM with a fixed system prompt. The prompt says it must cite placements and must not
  give medical, legal or financial directives. Present this as cultural or entertainment
  content.

---

## 10. Risks and decisions to settle early
- **School differences:** the default preset is `quanshu` (紫微斗數全書) transformations,
  Lunar New Year year boundary, lunar months, and leap months split at day 15. Record each
  choice in `docs/rules.md` with sources, and verify the `zhongzhou` cells against
  王亭之's texts before that preset ships.
- **Time accuracy:** many users know their birth time only to within an hour. Show a warning
  near hour boundaries and offer a one-click comparison of the adjacent hour.
- **Historical time zones:** rely on IANA tzdata, not fixed offsets. Before 1970, tzdata for
  some regions is approximate; note this in the UI.
- **Privacy:** birth date, time and place identify a person. Store charts locally by default,
  add no analytics on chart contents, and keep share URLs opt-in (data in the URL fragment only).
- **Terminology drift:** all labels come from the single term dictionary, so renaming a term
  is a one-line change.
- **App Store review (Phase 7 only):** Apple's guideline 4.3 names fortune-telling apps as
  an example of a saturated category, and guideline 4.2 rejects apps that are only a website
  in a wrapper. The submission must make the case on what is distinctive (an accurate
  English Zi Wei Dou Shu engine, school presets, the glossary) and on native features
  (offline use, share sheet, widget). The PWA from Phase 4 does not depend on approval, so
  a rejection does not block iPhone users.

---

## 11. Suggested repo layout
```
packages/core/src/
  calendar/   time.ts  lunar.ts  pillars.ts  trueSolar.ts
  engine/     palaces.ts  bureau.ts  majorStars.ts  auxStars.ts  transformations.ts
              brightness.ts  masters.ts  limits.ts  computeChart.ts
  tables/     nayin.ts  sihua.ts  brightness.ts  starRules.ts
  rules/      presets.ts
  i18n/       terms.ts
  test/       golden/*.json  oracle.test.ts  invariants.test.ts
apps/web/src/
  components/ BirthForm  ChartGrid  PalaceCell  CenterPanel  TimelineScrubber  Glossary
  state/      chartStore.ts
apps/ios/     Capacitor project (Phase 7, optional)
docs/rules.md  docs/glossary.md
```
