/** Birthplace combobox over the offline city list. */
import { useId, useRef, useState } from 'react';
import { cityLabel, loadCities, searchCities, type City } from '../lib/cities';

export function PlaceSearch({
  value,
  onChange,
  loader = loadCities,
}: {
  value: City | null;
  onChange: (c: City | null) => void;
  loader?: () => Promise<City[]>;
}) {
  const [query, setQuery] = useState(value ? cityLabel(value) : '');
  const [cities, setCities] = useState<City[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // When the chosen city changes from outside (e.g. the example), show its label.
  const [shownValue, setShownValue] = useState(value);
  if (value !== shownValue) {
    setShownValue(value);
    if (value) setQuery(cityLabel(value));
  }

  const ensureLoaded = () => {
    if (cities || error) return;
    loader().then(setCities, (e: Error) => setError(e.message));
  };

  const results = cities && open ? searchCities(cities, query) : [];

  const choose = (c: City) => {
    onChange(c);
    setQuery(cityLabel(c));
    setOpen(false);
  };

  return (
    <div className="place-search">
      <input
        ref={inputRef}
        id="place"
        type="text"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Start typing a city"
        value={query}
        onFocus={ensureLoaded}
        onChange={(e) => {
          ensureLoaded();
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
          if (value) onChange(null);
        }}
        onKeyDown={(e) => {
          if (!results.length) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => (a + 1) % results.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => (a - 1 + results.length) % results.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            choose(results[active]!);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {results.length > 0 && (
        <ul id={listId} role="listbox" className="place-results">
          {results.map((c, i) => (
            <li
              key={`${c.name}-${c.lat}-${c.lon}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(c);
              }}
            >
              <span>{cityLabel(c)}</span>
              <span className="muted">{c.tz}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="field-error">{error}</p>}
      {!cities && !error && open && query.length >= 2 && <p className="hint">Loading cities…</p>}
    </div>
  );
}
