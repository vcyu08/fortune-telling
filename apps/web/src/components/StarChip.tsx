import type { LabelMode, StarPlacement } from '@zwds/core';
import { TRANSFORMATION_TERMS } from '@zwds/core';
import {
  brightnessLabel,
  isMajorStar,
  isMalefic,
  langOf,
  starKind,
  starLabel,
  starTerm,
  transformationLabel,
} from '../lib/labels';
import { badgeMark, layerName, type OverlayTransformation } from '../lib/overlay';
import { useTermTrigger } from './Glossary';

export function StarChip({
  star,
  mode,
  palaceKey,
  overlay,
}: {
  star: StarPlacement;
  mode: LabelMode;
  palaceKey: string;
  /** Decade and annual transformations that fall on this star. */
  overlay?: OverlayTransformation[] | undefined;
}) {
  const term = starTerm(star.id);
  const trigger = useTermTrigger(`${palaceKey}:${star.id}`, term, starKind(star.id));
  const major = isMajorStar(star.id);
  const t = star.transformation;
  const describe = [
    term.en,
    star.brightness && `brightness ${brightnessLabel(star.brightness, 'en')}`,
    t && `Hua ${TRANSFORMATION_TERMS[t].enShort} (${TRANSFORMATION_TERMS[t].en})`,
    ...(overlay ?? []).map(
      (o) =>
        `${layerName(o.layer)} Hua ${TRANSFORMATION_TERMS[o.transformation].enShort} (${TRANSFORMATION_TERMS[o.transformation].en})`,
    ),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <li
      className={`star ${major ? 'star-major' : 'star-minor'}${isMalefic(star.id) ? ' star-malefic' : ''}`}
    >
      <button
        type="button"
        className="star-button"
        data-star={star.id}
        aria-label={`${starLabel(star.id, mode)}: ${describe}`}
        {...trigger}
      >
        <span className="star-name" lang={langOf(mode)}>
          {starLabel(star.id, mode)}
        </span>
        {star.brightness && (
          <span className="star-brightness" lang={langOf(mode)} aria-hidden="true">
            {brightnessLabel(star.brightness, mode)}
          </span>
        )}
        {t && (
          <span className={`badge badge-${t}`} lang={langOf(mode)} aria-hidden="true">
            {transformationLabel(t, mode)}
          </span>
        )}
        {overlay?.map((o) => (
          <span
            key={o.layer}
            className={`badge badge-overlay badge-${o.transformation}`}
            data-layer={o.layer}
            lang={langOf(mode)}
            aria-hidden="true"
          >
            <span className="layer-mark">{badgeMark(o.layer, mode)}</span>
            {transformationLabel(o.transformation, mode)}
          </span>
        ))}
      </button>
    </li>
  );
}
