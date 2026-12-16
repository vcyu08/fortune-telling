import type { LabelMode, Palace } from '@zwds/core';
import { PALACE_ROLES, PALACE_TERMS } from '@zwds/core';
import { GRID_POSITION } from '../lib/grid';
import { isMajorStar, langOf, palaceLabel, stemBranchLabel } from '../lib/labels';
import {
  layerMark,
  layerName,
  overlayRoleLabel,
  type OverlayTransformations,
  type PalaceOverlay,
} from '../lib/overlay';
import type { Highlight } from '../lib/threeSquares';
import { useTermTrigger } from './Glossary';
import { MovingStarChip } from './MovingStarChip';
import { StarChip } from './StarChip';

export function PalaceCell({
  palace,
  mode,
  highlight,
  selected,
  onSelect,
  overlay,
  overlayTransformations,
}: {
  palace: Palace;
  mode: LabelMode;
  highlight: Highlight;
  selected: boolean;
  onSelect: () => void;
  overlay?: PalaceOverlay | undefined;
  overlayTransformations?: OverlayTransformations | undefined;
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
      id={`palace-${palace.branch}`}
      // On phones the grid becomes a list in role order (Life first).
      style={
        {
          gridRow: row,
          gridColumn: col,
          '--role-order': PALACE_ROLES.indexOf(palace.role),
        } as React.CSSProperties
      }
      aria-label={[
        `${roleEn} palace, ${stemBranchLabel(palace.stem, palace.branch, 'en')}, ages ${palace.decade.startAge} to ${palace.decade.endAge}`,
        overlay &&
          `decade ${palaceLabel(overlay.decadeRole, 'en')}, annual ${palaceLabel(overlay.annualRole, 'en')}`,
        overlay?.isSmallLimit && 'small limit',
      ]
        .filter(Boolean)
        .join('; ')}
      data-decade-life={overlay?.decadeRole === 'life' || undefined}
      data-annual-life={overlay?.annualRole === 'life' || undefined}
      onClick={onSelect}
    >
      <ul className="stars stars-majors">
        {majors.map((s) => (
          <StarChip
            key={s.id}
            star={s}
            mode={mode}
            palaceKey={key}
            overlay={overlayTransformations?.get(s.id)}
          />
        ))}
        {majors.length === 0 && (
          <li className="star-empty" aria-label="No major star">
            —
          </li>
        )}
      </ul>
      <ul className="stars stars-minors">
        {minors.map((s) => (
          <StarChip
            key={s.id}
            star={s}
            mode={mode}
            palaceKey={key}
            overlay={overlayTransformations?.get(s.id)}
          />
        ))}
      </ul>
      {overlay && overlay.moving.length > 0 && (
        <ul className="stars stars-moving" aria-label="Moving stars">
          {overlay.moving.map((m) => (
            <MovingStarChip
              key={`${m.layer}:${m.id}`}
              id={m.id}
              layer={m.layer}
              mode={mode}
              palaceKey={key}
            />
          ))}
        </ul>
      )}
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
        {overlay && (
          <div className="overlay-roles">
            {(
              [
                ['decade', overlay.decadeRole],
                ['year', overlay.annualRole],
              ] as const
            ).map(([layer, role]) => (
              <span
                key={layer}
                className="role-tag"
                data-layer={layer}
                data-life={role === 'life' || undefined}
                lang={langOf(mode)}
                title={`${layerName(layer)} ${palaceLabel(role, 'en')}`}
              >
                <span className="layer-mark">{layerMark(layer, mode)}</span>
                {overlayRoleLabel(role, mode)}
              </span>
            ))}
            {overlay.isSmallLimit && (
              <span className="role-tag" data-layer="small" title="Small limit (小限) this year">
                {mode === 'zh' ? '小限' : 'Small limit'}
              </span>
            )}
          </div>
        )}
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
