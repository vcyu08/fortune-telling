import type { LabelMode, Palace } from '@zwds/core';
import { PALACE_TERMS } from '@zwds/core';
import { GRID_POSITION } from '../lib/grid';
import { isMajorStar, langOf, palaceLabel, stemBranchLabel } from '../lib/labels';
import type { Highlight } from '../lib/threeSquares';
import { useTermTrigger } from './Glossary';
import { StarChip } from './StarChip';

export function PalaceCell({
  palace,
  mode,
  highlight,
  selected,
  onSelect,
}: {
  palace: Palace;
  mode: LabelMode;
  highlight: Highlight;
  selected: boolean;
  onSelect: () => void;
}) {
  const { row, col } = GRID_POSITION[palace.branch];
  const key = `p${palace.branch}`;
  // Hover or focus on the palace name shows its glossary entry; a click selects the palace.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { onClick: _toggle, ...nameTrigger } = useTermTrigger(
    `${key}:name`,
    PALACE_TERMS[palace.role],
    'palace',
  );
  const majors = palace.stars.filter((s) => isMajorStar(s.id));
  const minors = palace.stars.filter((s) => !isMajorStar(s.id));
  const roleEn = palaceLabel(palace.role, 'en');

  return (
    <section
      className="palace"
      data-branch={palace.branch}
      data-role={palace.role}
      data-highlight={highlight ?? undefined}
      style={{ gridRow: row, gridColumn: col }}
      aria-label={`${roleEn} palace, ${stemBranchLabel(palace.stem, palace.branch, 'en')}, ages ${palace.decade.startAge} to ${palace.decade.endAge}`}
      onClick={onSelect}
    >
      <ul className="stars stars-majors">
        {majors.map((s) => (
          <StarChip key={s.id} star={s} mode={mode} palaceKey={key} />
        ))}
        {majors.length === 0 && (
          <li className="star-empty" aria-label="No major star">
            —
          </li>
        )}
      </ul>
      <ul className="stars stars-minors">
        {minors.map((s) => (
          <StarChip key={s.id} star={s} mode={mode} palaceKey={key} />
        ))}
      </ul>
      <div className="palace-foot">
        <div className="palace-title">
          <button
            type="button"
            className="palace-select"
            aria-pressed={selected}
            title="Highlight this palace’s three directions and four squares"
            {...nameTrigger}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            <span className="palace-name" lang={langOf(mode)}>
              {palaceLabel(palace.role, mode)}
            </span>
          </button>
          {palace.isBodyPalace && (
            <span className="body-tag" title="Body palace (身宮)">
              {mode === 'zh' ? '身' : 'Body'}
            </span>
          )}
        </div>
        <span className="palace-ages" title="Decade (大限), East Asian age">
          {palace.decade.startAge}–{palace.decade.endAge}
        </span>
        <span className="palace-stem-branch" lang={langOf(mode)}>
          {stemBranchLabel(palace.stem, palace.branch, mode)}
        </span>
      </div>
    </section>
  );
}
