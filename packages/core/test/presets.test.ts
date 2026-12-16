import { describe, expect, it } from 'vitest';
import { DEFAULT_RULESET, rulesetWarnings } from '../src';

describe('rulesets', () => {
  it('default preset has no warnings', () => {
    expect(rulesetWarnings(DEFAULT_RULESET)).toEqual([]);
  });

  it('warns when Li Chun years are mixed with lunar months', () => {
    expect(rulesetWarnings({ ...DEFAULT_RULESET, yearBoundary: 'liChun' })).toHaveLength(1);
    expect(
      rulesetWarnings({ ...DEFAULT_RULESET, yearBoundary: 'liChun', monthBoundary: 'solarTerms' }),
    ).toEqual([]);
  });
});
