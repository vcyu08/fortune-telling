import { useState } from 'react';
import { BRANCH_TERMS, PALACE_ROLES, PALACE_TERMS, label, type LabelMode } from '@zwds/core';

/**
 * Phase 0 shell: proves the web app can import @zwds/core and switch label
 * modes. The real input form and chart grid arrive in Phase 2.
 */

/** Branch indices laid out on the traditional 4 × 4 square; null = center. */
const GRID: (number | null)[] = [5, 6, 7, 8, 4, null, null, 9, 3, null, null, 10, 2, 1, 0, 11];

const MODES: { mode: LabelMode; name: string }[] = [
  { mode: 'en', name: 'English' },
  { mode: 'pinyin', name: 'Pinyin' },
  { mode: 'zh', name: '中文' },
];

export function App() {
  const [mode, setMode] = useState<LabelMode>('en');

  return (
    <main>
      <h1>Zi Wei Dou Shu</h1>
      <div role="radiogroup" aria-label="Label language" className="modes">
        {MODES.map((m) => (
          <button
            key={m.mode}
            role="radio"
            aria-checked={mode === m.mode}
            onClick={() => setMode(m.mode)}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="grid">
        {GRID.map((branch, i) =>
          branch === null ? (
            i === 5 ? (
              <div key="center" className="center">
                Chart engine arrives in Phase 1
              </div>
            ) : null
          ) : (
            <div key={branch} className="cell">
              <span className="branch">{label(BRANCH_TERMS[branch]!, mode, true)}</span>
            </div>
          ),
        )}
      </div>

      <h2>Palaces</h2>
      <ol className="palaces">
        {PALACE_ROLES.map((role) => (
          <li key={role} title={`${PALACE_TERMS[role].zhHant} · ${PALACE_TERMS[role].pinyin}`}>
            {label(PALACE_TERMS[role], mode)}
          </li>
        ))}
      </ol>
    </main>
  );
}
