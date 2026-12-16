import type { CSSProperties } from 'react';

/**
 * iOS-style segmented control: a thumb slides to the selected option on a
 * critically damped spring (see --spring in styles.css).
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange: (v: T) => void;
}) {
  const index = options.findIndex((o) => o.value === value);
  const style = { '--count': options.length, '--index': Math.max(index, 0) } as CSSProperties;
  return (
    <div
      className="segmented"
      role="radiogroup"
      aria-label={label}
      style={style}
      data-empty={index < 0 || undefined}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          lang={o.lang}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
