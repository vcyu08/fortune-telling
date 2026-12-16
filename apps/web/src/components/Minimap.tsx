import { PALACE_TERMS, type Branch, type Chart, type LabelMode } from '@zwds/core';
import { BRANCHES_IN_READING_ORDER, GRID_POSITION } from '../lib/grid';
import { palaceLabel } from '../lib/labels';
import { highlightOf } from '../lib/threeSquares';

/**
 * The traditional square in miniature, for the phone layout where palaces are
 * listed one under another. Tapping a palace selects it and scrolls to it.
 */
export function Minimap({
  chart,
  mode,
  selected,
  onSelect,
}: {
  chart: Chart;
  mode: LabelMode;
  selected: Branch | null;
  onSelect: (b: Branch) => void;
}) {
  return (
    <nav className="minimap" aria-label="Palace map">
      {BRANCHES_IN_READING_ORDER.map((b) => {
        const p = chart.palaces[b]!;
        const { row, col } = GRID_POSITION[b];
        return (
          <button
            key={b}
            type="button"
            style={{ gridRow: row, gridColumn: col }}
            data-highlight={highlightOf(selected, b) ?? undefined}
            aria-current={selected === b || undefined}
            aria-label={`${palaceLabel(p.role, 'en')} palace`}
            onClick={() => {
              onSelect(b);
              document
                .getElementById(`palace-${b}`)
                ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }}
          >
            <span
              lang={mode === 'zh' ? 'zh-Hant' : mode === 'pinyin' ? 'zh-Latn-pinyin' : undefined}
            >
              {mode === 'zh'
                ? PALACE_TERMS[p.role].zhHant.replace(/宮$/, '')
                : palaceLabel(p.role, mode)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
