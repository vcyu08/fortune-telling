import { useMemo } from 'react';
import type { Branch, Chart, Horoscope, LabelMode } from '@zwds/core';
import { overlayByBranch, overlayTransformations } from '../lib/overlay';
import { BRANCHES_IN_READING_ORDER, GRID_POSITION, innerAnchor } from '../lib/grid';
import { highlightOf, threeSquares } from '../lib/threeSquares';
import { CenterPanel } from './CenterPanel';
import { Minimap } from './Minimap';
import { PalaceCell } from './PalaceCell';

/** Lines joining the selected palace to its opposite and trine palaces. */
export function ThreeSquaresLines({ selected }: { selected: Branch }) {
  const s = threeSquares(selected);
  const [a, b, c, d] = [s.self, s.trines[0], s.trines[1], s.opposite].map(innerAnchor);
  // Lines from the selection grow outward from it (transform-origin in view-box units,
  // relative to the view box's 25,25 corner).
  const grow = { transformOrigin: `${a!.x - 25}px ${a!.y - 25}px` };
  const line = (
    p: { x: number; y: number },
    q: { x: number; y: number },
    cls: string,
    style?: React.CSSProperties,
  ) => (
    <line
      x1={p.x}
      y1={p.y}
      x2={q.x}
      y2={q.y}
      className={cls}
      style={style}
      vectorEffect="non-scaling-stroke"
    />
  );
  return (
    // Every anchor lies on the edge of the centre square (25–75), so the lines are
    // drawn inside the centre panel, behind its text.
    <svg
      className="three-squares"
      viewBox="25 25 50 50"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {line(a!, b!, 'trine-line', grow)}
      {line(a!, c!, 'trine-line', grow)}
      {line(a!, d!, 'opposite-line', grow)}
      {line(b!, c!, 'trine-line base-line')}
    </svg>
  );
}

export function ChartGrid({
  chart,
  mode,
  selected,
  onSelect,
  horoscope = null,
}: {
  chart: Chart;
  mode: LabelMode;
  selected: Branch | null;
  onSelect: (b: Branch | null) => void;
  /** Decade and annual overlays to lay over the natal chart. */
  horoscope?: Horoscope | null;
}) {
  const overlay = useMemo(() => (horoscope ? overlayByBranch(horoscope) : null), [horoscope]);
  const transforms = useMemo(
    () => (horoscope ? overlayTransformations(horoscope) : undefined),
    [horoscope],
  );
  return (
    <>
      <Minimap chart={chart} mode={mode} selected={selected} onSelect={(b) => onSelect(b)} />
      <div
        className="chart-grid"
        data-testid="chart-grid"
        data-overlay={horoscope ? 'on' : undefined}
      >
        {BRANCHES_IN_READING_ORDER.map((b) => (
          <PalaceCell
            key={b}
            palace={chart.palaces[b]!}
            mode={mode}
            highlight={highlightOf(selected, b)}
            selected={selected === b}
            onSelect={() => onSelect(selected === b ? null : b)}
            overlay={overlay?.[b]}
            overlayTransformations={transforms}
          />
        ))}
        <CenterPanel
          chart={chart}
          mode={mode}
          background={
            // Keyed by the selection so the lines grow again from each new palace.
            selected !== null ? <ThreeSquaresLines key={selected} selected={selected} /> : null
          }
        />
      </div>
    </>
  );
}

/** The empty square shown before a chart is drawn. */
export function EmptyGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="chart-grid chart-grid-empty" data-testid="chart-grid-empty">
      {BRANCHES_IN_READING_ORDER.map((b) => (
        <div key={b} className="palace palace-empty" style={gridStyle(b)} aria-hidden="true" />
      ))}
      <div className="center center-empty">{children}</div>
    </div>
  );
}

function gridStyle(b: Branch) {
  const { row, col } = GRID_POSITION[b];
  return { gridRow: row, gridColumn: col };
}
