import { useId } from 'react';
import { movingStarTerm, type LabelMode, type MovingStarId } from '@zwds/core';
import { langOf } from '../lib/labels';
import { layerMark, type Layer } from '../lib/overlay';
import { useTermTrigger } from './Glossary';

const MALEFIC = new Set<MovingStarId>(['yang', 'tuo']);

/** A decade (運) or annual (流) moving star, e.g. 流羊. */
export function MovingStarChip({
  id,
  layer,
  mode,
  palaceKey,
}: {
  id: MovingStarId;
  layer: Layer;
  mode: LabelMode;
  palaceKey: string;
}) {
  const descId = useId();
  const term = movingStarTerm(id, layer);
  const malefic = MALEFIC.has(id);
  const trigger = useTermTrigger(
    `${palaceKey}:${layer}:${id}`,
    term,
    malefic ? 'malefic star' : 'star',
  );
  return (
    <li className={`star star-moving${malefic ? ' star-malefic' : ''}`} data-layer={layer}>
      <button
        type="button"
        className="star-button"
        data-moving={`${layer}:${id}`}
        {...trigger}
        aria-describedby={[descId, trigger['aria-describedby']].filter(Boolean).join(' ')}
      >
        {mode === 'zh' ? (
          <span className="star-name" lang="zh-Hant">
            {term.zhHant}
          </span>
        ) : (
          <>
            <span className="layer-mark">{layerMark(layer, mode)}</span>{' '}
            <span className="star-name" lang={langOf(mode)}>
              {mode === 'pinyin' ? term.pinyin.split(' ')[1] : term.enShort}
            </span>
          </>
        )}
      </button>
      <span id={descId} className="visually-hidden">
        {term.en}
      </span>
    </li>
  );
}
