import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { OVERLAY_TERMS, toBranch, toStem, type Chart, type LabelMode } from '@zwds/core';
import { langOf, stemBranchLabel } from '../lib/labels';
import { MAX_AGE, lifeYears, periodOfAge, periodsOf, type Period } from '../lib/overlay';

/**
 * Decade and year scrubber (PLAN.md §6). The top strip picks a decade, the
 * bottom one a year in it; arrow keys step a year at a time across decades.
 */
export function Timeline({
  chart,
  mode,
  year,
  onYear,
  thisYear = new Date().getFullYear(),
}: {
  chart: Chart;
  mode: LabelMode;
  /** null shows the natal chart alone. */
  year: number | null;
  onYear: (year: number | null) => void;
  thisYear?: number;
}) {
  const periods = periodsOf(chart);
  const life = lifeYears(chart);
  const age = year === null ? null : life.ageInYear(year);
  const period = age === null ? undefined : periodOfAge(periods, age);
  const lang = langOf(mode);

  const pickPeriod = (p: Period) => {
    const thisAge = life.ageInYear(thisYear);
    // Keep the same place in the decade when moving between decades.
    const offset = age !== null && period ? age - period.startAge : null;
    const target =
      thisAge >= p.startAge && thisAge <= p.endAge
        ? thisAge
        : offset !== null
          ? Math.min(p.startAge + offset, p.endAge)
          : p.startAge;
    onYear(life.yearOfAge(target));
  };

  // After a key moves the selection, keep focus on the newly checked radio. Crossing a
  // decade replaces the year buttons, so this runs after the re-render, before paint.
  const decadesRef = useRef<HTMLDivElement>(null);
  const yearsRef = useRef<HTMLDivElement>(null);
  const refocusIn = useRef<typeof decadesRef | null>(null);
  useLayoutEffect(() => {
    const group = refocusIn.current?.current;
    refocusIn.current = null;
    group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [year]);
  const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

  // Years: arrows step one year, crossing into the next decade; Home and End go to the ends of life.
  const stepYear = (e: KeyboardEvent<HTMLElement>) => {
    if (year === null) return;
    const next =
      e.key === 'Home'
        ? life.birthYear
        : e.key === 'End'
          ? life.yearOfAge(MAX_AGE)
          : KEYS[e.key] !== undefined
            ? year + KEYS[e.key]!
            : null;
    if (next === null) return;
    e.preventDefault();
    if (!life.inRange(next)) return;
    refocusIn.current = yearsRef;
    onYear(next);
  };

  // Decades: arrows step one decade.
  const stepPeriod = (e: KeyboardEvent<HTMLElement>) => {
    const i = period ? periods.indexOf(period) : -1;
    const j =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? periods.length - 1
          : KEYS[e.key] !== undefined
            ? Math.max(i, 0) + KEYS[e.key]!
            : null;
    if (j === null) return;
    e.preventDefault();
    const p = periods[j];
    if (!p) return;
    refocusIn.current = decadesRef;
    pickPeriod(p);
  };

  const years = period
    ? Array.from({ length: period.endAge - period.startAge + 1 }, (_, i) =>
        life.yearOfAge(period.startAge + i),
      )
    : [];

  return (
    <section className="timeline" aria-label="Time overlays">
      <div className="timeline-head">
        <h2>Time overlays</h2>
        <p className="timeline-summary" aria-live="polite">
          {year === null || age === null ? (
            'Natal chart only. Pick a decade or a year to lay its stars over the chart.'
          ) : (
            <>
              <strong>{year}</strong>{' '}
              <span lang={lang}>{stemBranchLabel(toStem(year - 4), toBranch(year - 4), mode)}</span>
              {' · '}age {age}{' '}
              <span className="muted">
                (Western {Math.max(age - 2, 0)}–{age - 1})
              </span>
              {' · '}
              {period?.kind === 'childLimit' ? OVERLAY_TERMS.childLimit.en : 'Decade'}{' '}
              {period?.kind === 'childLimit'
                ? `age ${age}`
                : `${period?.startAge}–${period?.endAge}`}
            </>
          )}
        </p>
        <div className="timeline-actions">
          <button type="button" aria-pressed={year === null} onClick={() => onYear(null)}>
            Natal
          </button>
          <button
            type="button"
            disabled={!life.inRange(thisYear)}
            aria-pressed={year === thisYear}
            onClick={() => onYear(thisYear)}
          >
            This year
          </button>
        </div>
      </div>

      <div
        ref={decadesRef}
        className="timeline-decades"
        role="radiogroup"
        aria-label="Decade"
        onKeyDown={stepPeriod}
      >
        {periods.map((p) => {
          const checked = period?.startAge === p.startAge;
          const palace = p.branch === undefined ? undefined : chart.palaces[p.branch]!;
          return (
            <button
              key={p.startAge}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked || (period === undefined && p === periods[0]) ? 0 : -1}
              data-kind={p.kind}
              onClick={() => pickPeriod(p)}
            >
              <span className="period-ages">
                {p.startAge}–{p.endAge}
              </span>
              <span className="period-detail" lang={palace ? lang : undefined}>
                {palace
                  ? stemBranchLabel(palace.stem, palace.branch, mode)
                  : mode === 'zh'
                    ? '童限'
                    : 'Child'}
              </span>
            </button>
          );
        })}
      </div>

      {period && (
        <div
          ref={yearsRef}
          className="timeline-years"
          role="radiogroup"
          aria-label="Year"
          onKeyDown={stepYear}
        >
          {years.map((y) => (
            <button
              key={y}
              type="button"
              role="radio"
              aria-checked={y === year}
              tabIndex={y === year ? 0 : -1}
              data-now={y === thisYear || undefined}
              aria-label={`${y}, age ${life.ageInYear(y)}`}
              onClick={() => onYear(y)}
            >
              <span className="year-number">{y}</span>
              <span className="year-detail" lang={lang}>
                {stemBranchLabel(toStem(y - 4), toBranch(y - 4), mode)}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
