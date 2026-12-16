import { useState, type FormEvent } from 'react';

/** Actions on the drawn chart: save, copy a link, export. */
export function ChartToolbar({
  defaultName,
  onSave,
  onCopyLink,
  onExport,
}: {
  defaultName: string;
  onSave: (name: string) => void;
  onCopyLink: () => void;
  onExport: (format: 'png' | 'svg') => void;
}) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');

  const save = (e: FormEvent) => {
    e.preventDefault();
    onSave(name);
    setNaming(false);
  };

  return (
    <div className="chart-toolbar" role="toolbar" aria-label="Chart actions">
      {naming ? (
        <form className="save-form" onSubmit={save}>
          <label className="visually-hidden" htmlFor="save-name">
            Name for this chart
          </label>
          <input
            id="save-name"
            autoFocus
            value={name}
            placeholder={defaultName}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setNaming(false)}
          />
          <button type="submit" className="tool tool-primary">
            Save
          </button>
          <button type="button" className="tool" onClick={() => setNaming(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="tool"
          onClick={() => {
            setName('');
            setNaming(true);
          }}
        >
          Save…
        </button>
      )}
      <button type="button" className="tool" onClick={onCopyLink}>
        Copy link
      </button>
      <button type="button" className="tool" onClick={() => onExport('png')}>
        PNG
      </button>
      <button type="button" className="tool" onClick={() => onExport('svg')}>
        SVG
      </button>
    </div>
  );
}
