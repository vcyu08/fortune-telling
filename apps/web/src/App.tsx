import { useEffect, useMemo, useState } from 'react';
import {
  TRANSFORMATIONS,
  TRANSFORMATION_TERMS,
  computeCandidateCharts,
  computeChart,
  computeHoroscope,
  toBranch,
  type Branch,
  type Chart,
  type LabelMode,
} from '@zwds/core';
import { BirthForm } from './components/BirthForm';
import { ChartGrid, EmptyGrid } from './components/ChartGrid';
import { GlossaryProvider } from './components/Glossary';
import { LabelModeToggle } from './components/LabelModeToggle';
import { Timeline } from './components/Timeline';
import { emptyForm, toChartInput, type FormValues } from './lib/form';
import { branchLabel, hourRange, langOf, transformationLabel } from './lib/labels';
import { badgeMark, layerMark, layerName } from './lib/overlay';

interface Drawn {
  charts: Chart[];
  /** Set when the birth time is unknown: which of the 12 candidates is shown. */
  candidate: number | null;
}

/** True once the page has scrolled, for the header's scroll-edge shadow. */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return scrolled;
}

export function App() {
  const scrolled = useScrolled();
  const [mode, setMode] = useState<LabelMode>('en');
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const [selected, setSelected] = useState<Branch | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The year whose overlays are shown; null shows the natal chart alone. */
  const [year, setYear] = useState<number | null>(null);

  const draw = (v: FormValues) => {
    try {
      const input = toChartInput(v);
      const next: Drawn =
        input.time === undefined
          ? { charts: computeCandidateCharts(input, v.ruleset), candidate: 0 }
          : { charts: [computeChart(input, v.ruleset)], candidate: null };
      setDrawn(next);
      setYear(null);
      setSelected(next.charts[next.candidate ?? 0]!.lifePalace);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const chart = drawn ? drawn.charts[drawn.candidate ?? 0]! : null;
  const horoscope = useMemo(
    () => (chart && year !== null ? computeHoroscope(chart, year) : null),
    [chart, year],
  );

  return (
    <GlossaryProvider>
      <header className="app-header" data-scrolled={scrolled || undefined}>
        <div className="brand">
          <span className="seal" lang="zh-Hant" aria-hidden="true">
            紫微
          </span>
          <h1>
            Zi Wei Dou Shu <span lang="zh-Hant">紫微斗數</span>
          </h1>
        </div>
        <LabelModeToggle mode={mode} onChange={setMode} />
      </header>

      <main className="layout">
        <aside className="form-panel">
          <BirthForm initial={emptyForm()} onSubmit={draw} />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </aside>

        <section className="chart-panel" aria-label="Chart">
          {drawn?.candidate != null && (
            <div className="candidates">
              <p>
                Birth time unknown. Showing the chart for the{' '}
                <strong>{branchLabel(toBranch(drawn.candidate), 'en')}</strong> hour (
                {hourRange(toBranch(drawn.candidate))}). Pick another hour:
              </p>
              <div className="pills" role="radiogroup" aria-label="Birth hour">
                {drawn.charts.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={drawn.candidate === i}
                    title={hourRange(toBranch(i))}
                    lang={langOf(mode)}
                    onClick={() => {
                      setDrawn({ ...drawn, candidate: i });
                      setSelected(drawn.charts[i]!.lifePalace);
                    }}
                  >
                    {branchLabel(toBranch(i), mode)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {chart ? (
            <>
              <ChartGrid
                chart={chart}
                mode={mode}
                selected={selected}
                onSelect={setSelected}
                horoscope={horoscope}
              />
              <Timeline chart={chart} mode={mode} year={year} onYear={setYear} />
              <ul className="legend" aria-label="Legend">
                {TRANSFORMATIONS.map((t) => (
                  <li key={t}>
                    <span className={`badge badge-${t}`} lang={langOf(mode)}>
                      {transformationLabel(t, mode)}
                    </span>{' '}
                    {TRANSFORMATION_TERMS[t].en}
                  </li>
                ))}
                {horoscope &&
                  (['decade', 'year'] as const).map((layer) => (
                    <li key={layer} className="legend-layer" data-layer={layer}>
                      <span className="layer-mark" lang={langOf(mode)}>
                        {/* Chinese uses 大/流 on palace roles and 限/年 on badges. */}
                        {mode === 'zh'
                          ? `${layerMark(layer, mode)} ${badgeMark(layer, mode)}`
                          : layerMark(layer, mode)}
                      </span>{' '}
                      {layerName(layer)}
                    </li>
                  ))}
                <li className="legend-tip">
                  Select a palace name to highlight its three directions and four squares.
                </li>
              </ul>
            </>
          ) : (
            <EmptyGrid>
              <p>Enter birth details to draw a chart.</p>
            </EmptyGrid>
          )}
        </section>
      </main>

      <footer className="app-footer">
        City data © <a href="https://www.geonames.org/">GeoNames</a>, CC BY 4.0. Charts are computed
        in your browser; nothing is sent to a server.
      </footer>
    </GlossaryProvider>
  );
}
