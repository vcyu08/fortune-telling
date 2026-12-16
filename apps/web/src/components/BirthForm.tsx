import { useMemo, useRef, useState, type ReactNode } from 'react';
import { SCHOOL_PRESETS, applyPreset, presetOf, type Ruleset } from '@zwds/core';
import type { City } from '../lib/cities';
import { exampleForm, validate, type FormErrors, type FormValues } from '../lib/form';
import { presetName } from '../lib/labels';
import { PlaceSearch } from './PlaceSearch';
import { Segmented } from './Segmented';

const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '臘'];

function timeZones(): string[] {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return [];
  }
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

type ErrorField = keyof FormErrors;

/** Which error message each form value feeds. */
const FIELD_OF: Record<keyof FormValues, ErrorField> = {
  calendar: 'date',
  solarDate: 'date',
  lunarYear: 'date',
  lunarMonth: 'date',
  lunarDay: 'date',
  isLeapMonth: 'date',
  time: 'time',
  timeUnknown: 'time',
  place: 'tz',
  tz: 'tz',
  gender: 'gender',
  ruleset: 'date',
};

const errorProps = (id: string, error?: string) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};

type RuleOption<K extends keyof Ruleset> = { value: Ruleset[K]; label: string };
const RULE_FIELDS: {
  [K in keyof Ruleset]?: { label: string; options: RuleOption<K>[] };
} = {
  yearBoundary: {
    label: 'Year starts at',
    options: [
      { value: 'lunarNewYear', label: 'Lunar New Year (traditional)' },
      { value: 'liChun', label: 'Li Chun 立春 (start of spring)' },
    ],
  },
  monthBoundary: {
    label: 'Months',
    options: [
      { value: 'lunar', label: 'Lunar months' },
      { value: 'solarTerms', label: 'Solar-term months 節氣' },
    ],
  },
  leapMonth: {
    label: 'Leap month',
    options: [
      { value: 'splitAt15', label: 'Days 1–15 this month, 16+ next' },
      { value: 'asCurrent', label: 'Whole leap month as this month' },
      { value: 'asNext', label: 'Whole leap month as next month' },
    ],
  },
  lateZiHour: {
    label: '23:00–24:00 (late Zi)',
    options: [
      { value: 'nextDay', label: 'Counts as the next day' },
      { value: 'sameDay', label: 'Counts as the same day' },
    ],
  },
  transformations: {
    label: 'Four Transformations',
    options: [
      { value: 'quanshu', label: 'Quanshu 全書 (default)' },
      { value: 'zhongzhou', label: 'Zhongzhou 中州 (unverified)' },
    ],
  },
  kuiYue: {
    label: 'Tian Kui / Tian Yue',
    options: [
      { value: 'standard', label: 'Standard' },
      { value: 'variant', label: 'Variant 庚辛逢馬虎 (unverified)' },
    ],
  },
};

export function BirthForm({
  initial,
  onSubmit,
}: {
  initial: FormValues;
  onSubmit: (v: FormValues) => void;
}) {
  const [v, setV] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const zones = useMemo(() => timeZones(), []);
  const formRef = useRef<HTMLFormElement>(null);
  /** Fields the person has changed: only these are checked when they leave them. */
  const touched = useRef(new Set<ErrorField>());

  /** Re-check one field. Existing errors clear as soon as the value is fixed. */
  const recheck = (field: ErrorField, values: FormValues, show: boolean) =>
    setErrors((cur) => {
      if (!show && !cur[field]) return cur;
      const next = { ...cur };
      const message = validate(values)[field];
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });

  const update = (next: FormValues, field: ErrorField) => {
    touched.current.add(field);
    setV(next);
    recheck(field, next, false);
  };
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    update({ ...v, [key]: value }, FIELD_OF[key]);
  const blur = (field: ErrorField) => {
    if (touched.current.has(field)) recheck(field, v, true);
  };
  const setRule = <K extends keyof Ruleset>(key: K, value: Ruleset[K]) =>
    setV((cur) => ({ ...cur, ruleset: { ...cur.ruleset, [key]: value } }));
  const clearTouched = () => touched.current.clear();

  const submit = (values: FormValues) => {
    const e = validate(values);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      onSubmit(values);
      return;
    }
    // Take the person straight to the first problem.
    const first = (['date', 'time', 'tz', 'gender'] as const).find((f) => e[f]);
    const selector = first === 'gender' ? 'input[name="gender"]' : `#${first}`;
    formRef.current?.querySelector<HTMLElement>(selector)?.focus();
  };

  return (
    <form
      ref={formRef}
      className="birth-form"
      aria-label="Birth details"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
    >
      <fieldset className="field">
        <legend>Calendar</legend>
        <Segmented
          label="Calendar"
          value={v.calendar}
          onChange={(c) => set('calendar', c)}
          options={[
            { value: 'solar', label: 'Solar (Gregorian)' },
            { value: 'lunar', label: 'Lunar' },
          ]}
        />
      </fieldset>

      {v.calendar === 'solar' ? (
        <Field id="date" label="Date of birth" error={errors.date}>
          <input
            id="date"
            type="date"
            min="1900-01-01"
            max="2100-12-31"
            value={v.solarDate}
            onChange={(e) => set('solarDate', e.target.value)}
            onBlur={() => blur('date')}
            {...errorProps('date', errors.date)}
          />
        </Field>
      ) : (
        <fieldset className="field lunar-date">
          <legend>Lunar date of birth</legend>
          <div className="row">
            <label>
              Year
              <input
                id="date"
                type="number"
                inputMode="numeric"
                min={1900}
                max={2100}
                value={v.lunarYear}
                onChange={(e) => set('lunarYear', e.target.value)}
                onBlur={() => blur('date')}
                {...errorProps('date', errors.date)}
              />
            </label>
            <label>
              Month
              <select value={v.lunarMonth} onChange={(e) => set('lunarMonth', e.target.value)}>
                {LUNAR_MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {i + 1} ({m}月)
                  </option>
                ))}
              </select>
            </label>
            <label>
              Day
              <select value={v.lunarDay} onChange={(e) => set('lunarDay', e.target.value)}>
                {Array.from({ length: 30 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={v.isLeapMonth}
              onChange={(e) => set('isLeapMonth', e.target.checked)}
            />
            Leap month (閏月)
          </label>
          {errors.date && (
            <p className="field-error" id="date-error">
              {errors.date}
            </p>
          )}
        </fieldset>
      )}

      <Field id="time" label="Time of birth" error={errors.time} hint="Local clock time.">
        <input
          id="time"
          type="time"
          value={v.time}
          disabled={v.timeUnknown}
          onChange={(e) => set('time', e.target.value)}
          onBlur={() => blur('time')}
          {...errorProps('time', errors.time)}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={v.timeUnknown}
            onChange={(e) => set('timeUnknown', e.target.checked)}
          />
          Time unknown
        </label>
      </Field>

      <Field
        id="place"
        label="Birthplace"
        hint={
          v.place ? (
            <>
              {v.place.lat.toFixed(2)}°, {v.place.lon.toFixed(2)}° · {v.place.tz}
            </>
          ) : (
            'Sets the time zone, including historical daylight saving time.'
          )
        }
      >
        <PlaceSearch
          value={v.place}
          onChange={(c: City | null) => update({ ...v, place: c, tz: c ? c.tz : v.tz }, 'tz')}
        />
      </Field>

      <Field id="tz" label="Time zone" error={errors.tz}>
        <input
          id="tz"
          type="text"
          list="tz-list"
          value={v.tz}
          onChange={(e) => update({ ...v, tz: e.target.value, place: null }, 'tz')}
          onBlur={() => blur('tz')}
          {...errorProps('tz', errors.tz)}
        />
        <datalist id="tz-list">
          {zones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
      </Field>

      <fieldset className="field" {...errorProps('gender', errors.gender)}>
        <legend>Gender</legend>
        <div className="row">
          {(['male', 'female'] as const).map((g) => (
            <label key={g} className="check">
              <input
                type="radio"
                name="gender"
                value={g}
                checked={v.gender === g}
                onChange={() => set('gender', g)}
              />
              {g === 'male' ? 'Male' : 'Female'}
            </label>
          ))}
        </div>
        <p className="hint">Sets the direction of the decades and small limits.</p>
        {errors.gender && (
          <p className="field-error" id="gender-error">
            {errors.gender}
          </p>
        )}
      </fieldset>

      <details className="advanced">
        <summary>
          School settings
          <span className="summary-value">{presetName(v.ruleset)}</span>
        </summary>
        <div className="rule rule-preset">
          <label htmlFor="rule-preset">School</label>
          <select
            id="rule-preset"
            value={presetOf(v.ruleset)?.id ?? 'custom'}
            onChange={(e) => {
              const preset = SCHOOL_PRESETS.find((p) => p.id === e.target.value);
              if (preset) setV((cur) => ({ ...cur, ruleset: applyPreset(cur.ruleset, preset) }));
            }}
          >
            {SCHOOL_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.zh}
                {p.verified ? '' : ' (unverified)'}
              </option>
            ))}
            <option value="custom" disabled>
              Custom
            </option>
          </select>
        </div>
        <p className="hint">
          {presetOf(v.ruleset)?.source ?? 'Your own combination of the settings below.'}
        </p>
        {(Object.keys(RULE_FIELDS) as (keyof Ruleset)[]).map((key) => {
          const f = RULE_FIELDS[key]!;
          return (
            <div key={key} className="rule">
              <label htmlFor={`rule-${key}`}>{f.label}</label>
              <select
                id={`rule-${key}`}
                value={String(v.ruleset[key])}
                onChange={(e) => setRule(key, e.target.value as never)}
              >
                {f.options.map((o) => (
                  <option key={String(o.value)} value={String(o.value)}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
        <label className="check">
          <input
            type="checkbox"
            checked={v.ruleset.trueSolarTime}
            onChange={(e) => setRule('trueSolarTime', e.target.checked)}
          />
          Use true solar time (needs a birthplace)
        </label>
      </details>

      <div className="actions">
        <button type="submit" className="primary">
          Draw chart
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            const ex = exampleForm();
            clearTouched();
            setV(ex);
            submit(ex);
          }}
        >
          Try an example
        </button>
      </div>
    </form>
  );
}
