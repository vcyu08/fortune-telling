import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  TRANSFORMATIONS,
  TRANSFORMATION_TERMS,
  computeAdjacentHourChart,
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
import { ChartToolbar } from './components/ChartToolbar';
import { GlossaryProvider } from './components/Glossary';
import { LabelModeToggle } from './components/LabelModeToggle';
import { SavedCharts } from './components/SavedCharts';
import { Status, useStatus } from './components/Status';
import { Timeline } from './components/Timeline';
import { chartSvg, downloadPng, downloadSvg, exportFilename } from './lib/exportChart';
import { emptyForm, toChartInput, type FormValues } from './lib/form';
import { branchLabel, hourRange, langOf, transformationLabel } from './lib/labels';
import { badgeMark, layerMark, layerName, lifeYears } from './lib/overlay';
import {
  defaultName,
  loadSaved,
  makeSaved,
  openSaved,
  storeSaved,
  type SavedChart,
} from './lib/saved';
import { decodeShare, shareUrl, type SharedChart } from './lib/share';

interface Drawn {
  values: FormValues;
  charts: Chart[];
  /** Set when the birth time is unknown: which of the 12 candidates is shown. */
  candidate: number | null;
  /** The chart for the neighbouring hour, when the birth time is near a boundary. */
  adjacent: Chart | null;
}

interface View {
  drawn: Drawn;
  year: number | null;
  selected: Branch | null;
}

function compute(values: FormValues, candidate: number | null = null): Drawn {
  const input = toChartInput(values);
  if (input.time === undefined) {
    return {
      values,
      charts: computeCandidateCharts(input, values.ruleset),
      candidate: candidate ?? 0,
      adjacent: null,
    };
  }
  return {
    values,
    charts: [computeChart(input, values.ruleset)],
    candidate: null,
    adjacent: computeAdjacentHourChart(input, values.ruleset),
  };
}

/** Open a shared chart; null if its year is out of range or it fails to compute. */
function viewOf(shared: SharedChart): View | null {
  try {
    const drawn = compute(shared.values, shared.candidate);
    const chart = drawn.charts[drawn.candidate ?? 0]!;
    const year = shared.year !== null && lifeYears(chart).inRange(shared.year) ? shared.year : null;
    return { drawn, year, selected: chart.lifePalace };
  } catch {
    return null;
  }
}

/** The chart in the address-bar fragment when the page was opened from a link. */
function initialView(): View | null {
  if (typeof window === 'undefined' || !window.location.hash) return null;
  const shared = decodeShare(window.location.hash);
  return shared ? viewOf(shared) : null;
}

function clearFragment() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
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

/** Publishes the header's height as --header-height, so the phone minimap sticks just below it. */
function useHeaderHeight() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty('--header-height', `${el.offsetHeight}px`),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return ref;
}

/** On a phone the chart sits below the form: bring it into view once drawn. */
function revealChart() {
  if (typeof window.matchMedia !== 'function') return;
  if (!window.matchMedia('(max-width: 56rem)').matches) return;
  requestAnimationFrame(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.getElementById('chart');
    el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el?.focus({ preventScroll: true });
  });
}

export function App() {
  const scrolled = useScrolled();
  const headerRef = useHeaderHeight();
  const [mode, setMode] = useState<LabelMode>('en');
  const [initial] = useState(initialView);
  const [seed, setSeed] = useState(() => ({ values: initial?.drawn.values ?? emptyForm(), n: 0 }));
  const [drawn, setDrawn] = useState<Drawn | null>(initial?.drawn ?? null);
  const [selected, setSelected] = useState<Branch | null>(initial?.selected ?? null);
  /** The year whose overlays are shown; null shows the natal chart alone. */
  const [year, setYear] = useState<number | null>(initial?.year ?? null);
  /** Showing the neighbouring hour's chart instead of the one entered. */
  const [showAdjacent, setShowAdjacent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedChart[]>(loadSaved);
  const status = useStatus();

  const show = (view: View) => {
    setDrawn(view.drawn);
    setYear(view.year);
    setSelected(view.selected);
    setShowAdjacent(false);
    setError(null);
  };

  const draw = (values: FormValues) => {
    try {
      const d = compute(values);
      show({ drawn: d, year: null, selected: d.charts[d.candidate ?? 0]!.lifePalace });
      clearFragment();
      revealChart();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** Open a link or saved chart: refill the form and draw. */
  const open = (shared: SharedChart | null) => {
    const view = shared && viewOf(shared);
    if (!view) {
      status.show({ text: 'That chart could not be opened.' });
      return;
    }
    setSeed((s) => ({ values: view.drawn.values, n: s.n + 1 }));
    show(view);
    revealChart();
  };

  // Opening another link while the page is open (e.g. pasting one into the address bar).
  useEffect(() => {
    const onHash = () => {
      const shared = decodeShare(window.location.hash);
      if (shared) open(shared);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });

  const entered = drawn ? drawn.charts[drawn.candidate ?? 0]! : null;
  const chart = showAdjacent && drawn?.adjacent ? drawn.adjacent : entered;
  const horoscope = useMemo(
    () => (chart && year !== null ? computeHoroscope(chart, year) : null),
    [chart, year],
  );
  const shared: SharedChart | null = drawn
    ? { values: drawn.values, year, candidate: drawn.candidate }
    : null;

  const updateSaved = (list: SavedChart[]) => {
    setSaved(list);
    if (!storeSaved(list)) status.show({ text: 'This browser would not store the chart.' });
  };

  const copyLink = async () => {
    if (!shared) return;
    const url = shareUrl(shared, window.location);
    try {
      await navigator.clipboard.writeText(url);
      status.show({ text: 'Link copied. Anyone with it can see these birth details.' });
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  const exportChart = async (format: 'png' | 'svg') => {
    if (!chart) return;
    const svg = chartSvg(chart, mode, { horoscope });
    const name = exportFilename(chart, format, horoscope?.year);
    try {
      if (format === 'svg') downloadSvg(svg, name);
      else await downloadPng(svg, name);
    } catch {
      status.show({ text: 'Export failed in this browser.' });
    }
  };

  const adjacentHour = drawn?.adjacent?.lunar.hourBranch;

  return (
    <GlossaryProvider>
      <a className="skip-link" href="#chart">
        Skip to chart
      </a>
      <header ref={headerRef} className="app-header" data-scrolled={scrolled || undefined}>
        <div className="brand">
          <span className="seal" lang="zh-Hant" aria-hidden="true">
            <span>紫</span>
            <span>微</span>
          </span>
          <h1>
            Zi Wei Dou Shu <span lang="zh-Hant">紫微斗數</span>
          </h1>
        </div>
        <LabelModeToggle mode={mode} onChange={setMode} />
      </header>

      <main className="layout">
        <aside className="form-panel">
          <BirthForm key={seed.n} initial={seed.values} onSubmit={draw} />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <SavedCharts
            charts={saved}
            onOpen={(c) => open(openSaved(c))}
            onDelete={(c) => {
              const before = saved;
              updateSaved(saved.filter((x) => x.id !== c.id));
              status.show({
                text: `Deleted “${c.name}”.`,
                action: { label: 'Undo', run: () => updateSaved(before) },
              });
            }}
          />
        </aside>

        <section className="chart-panel" id="chart" aria-label="Chart" tabIndex={-1}>
          {drawn && shared && (
            <ChartToolbar
              defaultName={defaultName(shared)}
              onSave={(name) => {
                const entry = makeSaved(name, shared);
                updateSaved([entry, ...saved]);
                status.show({ text: `Saved “${entry.name}” in this browser.` });
              }}
              onCopyLink={copyLink}
              onExport={exportChart}
            />
          )}
          <Status message={status.message} onDone={status.clear} />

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

          {entered && adjacentHour !== undefined && (
            <div className="boundary-note" data-showing={showAdjacent ? 'adjacent' : 'entered'}>
              <p>
                {showAdjacent ? (
                  <>
                    Showing the <strong>{branchLabel(adjacentHour, 'en')}</strong> hour chart, the
                    hour next to the birth time.
                  </>
                ) : (
                  <>
                    The birth time is within 10 minutes of the{' '}
                    <strong>{branchLabel(adjacentHour, 'en')}</strong> hour. If the time is not
                    exact, compare that chart too.
                  </>
                )}
              </p>
              <button
                type="button"
                className="tool"
                aria-pressed={showAdjacent}
                onClick={() => {
                  const next = !showAdjacent;
                  const target = next ? drawn!.adjacent! : entered;
                  setShowAdjacent(next);
                  setSelected(target.lifePalace);
                  if (year !== null && !lifeYears(target).inRange(year)) setYear(null);
                }}
              >
                {showAdjacent
                  ? `Back to the ${branchLabel(entered.lunar.hourBranch, 'en')} hour`
                  : `Show the ${branchLabel(adjacentHour, 'en')} hour`}
              </button>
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
