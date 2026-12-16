import type { ReactNode } from 'react';
import type { Chart, LabelMode } from '@zwds/core';
import {
  branchLabel,
  bureauLabel,
  hourRange,
  langOf,
  lunarDateLabel,
  presetName,
  starLabel,
  stemBranchLabel,
} from '../lib/labels';

export function CenterPanel({
  chart,
  mode,
  background,
}: {
  chart: Chart;
  mode: LabelMode;
  /** Drawn behind the text (the 三方四正 lines). */
  background?: ReactNode;
}) {
  const { pillars, lunar } = chart;
  const lang = langOf(mode);
  const pillarRows: [string, keyof Chart['pillars']][] = [
    ['Year', 'year'],
    ['Month', 'month'],
    ['Day', 'day'],
    ['Hour', 'hour'],
  ];

  return (
    <div className="center" data-testid="center-panel">
      {background}
      <dl className="center-facts">
        <div>
          <dt>{chart.time ? 'Time used' : 'Hour'}</dt>
          <dd>{chart.time ? chart.time.used : `${branchLabel(lunar.hourBranch, 'en')} hour`}</dd>
        </div>
        <div>
          <dt>Lunar date</dt>
          <dd lang={lang}>{lunarDateLabel(lunar, mode)}</dd>
        </div>
        <div>
          <dt>Birth hour</dt>
          <dd>
            <span lang={lang}>{branchLabel(lunar.hourBranch, mode)}</span>{' '}
            <span className="muted">{hourRange(lunar.hourBranch)}</span>
          </dd>
        </div>
        <div>
          <dt>Bureau</dt>
          <dd lang={lang}>{bureauLabel(chart.bureau.element, mode)}</dd>
        </div>
        <div>
          <dt>Life Master</dt>
          <dd lang={lang}>{starLabel(chart.lifeMaster, mode)}</dd>
        </div>
        <div>
          <dt>Body Master</dt>
          <dd lang={lang}>{starLabel(chart.bodyMaster, mode)}</dd>
        </div>
      </dl>

      <table className="pillars">
        <caption>Four pillars</caption>
        <thead>
          <tr>
            {pillarRows.map(([label]) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {pillarRows.map(([label, key]) => (
              <td key={label} lang={lang}>
                {stemBranchLabel(pillars[key].stem, pillars[key].branch, mode)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {chart.warnings.length > 0 && (
        <ul className="warnings" aria-label="Notes about this chart">
          {chart.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <p className="center-note">
        School: {presetName(chart.ruleset)}. Ages are East Asian reckoning (虛歲): 1 at birth.
      </p>
    </div>
  );
}
