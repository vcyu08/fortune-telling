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

## Open items

- [ ] Verify the `zhongzhou` (王亭之) transformation cells, especially 庚 (陽武府同?),
      against the primary source before that preset ships.
