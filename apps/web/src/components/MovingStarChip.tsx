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
        aria-label={term.en}
        {...trigger}
      >
        {mode === 'zh' ? (
          <span className="star-name" lang="zh-Hant">
            {term.zhHant}
          </span>
        ) : (
          <>
            <span className="layer-mark" aria-hidden="true">
              {layerMark(layer, mode)}
            </span>
            <span className="star-name" lang={langOf(mode)}>
              {mode === 'pinyin' ? term.pinyin.split(' ')[1] : term.enShort}
            </span>
          </>
        )}
      </button>
    </li>
  );
}
