import type { LabelMode } from '@zwds/core';
import { Segmented } from './Segmented';

export function LabelModeToggle({
  mode,
  onChange,
}: {
  mode: LabelMode;
  onChange: (m: LabelMode) => void;
}) {
  return (
    <Segmented<LabelMode>
      label="Label language"
      value={mode}
      onChange={onChange}
      options={[
        { value: 'en', label: 'English' },
        { value: 'pinyin', label: 'Pinyin' },
        { value: 'zh', label: '中文', lang: 'zh-Hant' },
      ]}
    />
  );
}
