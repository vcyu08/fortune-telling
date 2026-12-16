import { Fragment, useId } from 'react';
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
  const descId = useId();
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
      {/* The name is the visible text (so voice control can say what is shown); the
          full English description is read as the button's description. The spaces
          between parts keep the name readable; flex layout ignores them. */}
      <button
        type="button"
        className="star-button"
        data-star={star.id}
        {...trigger}
        aria-describedby={[descId, trigger['aria-describedby']].filter(Boolean).join(' ')}
      >
        <span className="star-name" lang={langOf(mode)}>
          {starLabel(star.id, mode)}
        </span>{' '}
        {star.brightness && (
          <span className="star-brightness" lang={langOf(mode)}>
            {brightnessLabel(star.brightness, mode)}
          </span>
        )}{' '}
        {t && (
          <span className={`badge badge-${t}`} lang={langOf(mode)}>
            {transformationLabel(t, mode)}
          </span>
        )}{' '}
        {overlay?.map((o) => (
          <Fragment key={o.layer}>
            <span
              className={`badge badge-overlay badge-${o.transformation}`}
              data-layer={o.layer}
              lang={langOf(mode)}
            >
              <span className="layer-mark">{badgeMark(o.layer, mode)}</span>
              {mode === 'zh' ? '' : ' '}
              {transformationLabel(o.transformation, mode)}
            </span>{' '}
          </Fragment>
        ))}
      </button>
      <span id={descId} className="visually-hidden">
        {describe}
      </span>
    </li>
  );
}
