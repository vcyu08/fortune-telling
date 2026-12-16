import type { SavedChart } from '../lib/saved';

/** Charts saved in this browser. Deleting is undoable from the status line. */
export function SavedCharts({
  charts,
  onOpen,
  onDelete,
}: {
  charts: SavedChart[];
  onOpen: (c: SavedChart) => void;
  onDelete: (c: SavedChart) => void;
}) {
  if (charts.length === 0) return null;
  return (
    <section className="saved" aria-labelledby="saved-heading">
      <h2 id="saved-heading">Saved charts</h2>
      <p className="hint">Kept in this browser only.</p>
      <ul>
        {charts.map((c) => (
          <li key={c.id}>
            <button type="button" className="saved-open" onClick={() => onOpen(c)}>
              {c.name}
            </button>
            <button
              type="button"
              className="saved-delete"
              aria-label={`Delete ${c.name}`}
              title="Delete"
              onClick={() => onDelete(c)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
