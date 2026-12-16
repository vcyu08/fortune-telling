import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { HAI, YIN, ZI, back, fwd, isYang, toBranch, toStem } from '../src';

describe('branch arithmetic', () => {
  it('wraps clockwise and counter-clockwise', () => {
    expect(fwd(HAI, 1)).toBe(ZI);
    expect(back(ZI, 1)).toBe(HAI);
    expect(back(YIN, 14)).toBe(ZI);
  });

  it('normalizes negative and large numbers', () => {
    expect(toBranch(-1)).toBe(11);
    expect(toBranch(25)).toBe(1);
    expect(toStem(-1)).toBe(9);
  });

  it('fwd and back are inverses', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 11 }), fc.integer({ min: -100, max: 100 }), (b, n) => {
        const branch = toBranch(b);
        expect(back(fwd(branch, n), n)).toBe(branch);
      }),
    );
  });

  it('marks even indices as yang', () => {
    expect(isYang(0)).toBe(true); // 甲 / 子
    expect(isYang(1)).toBe(false); // 乙 / 丑
  });
});
