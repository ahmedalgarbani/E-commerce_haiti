import { describe, expect, it } from 'vitest';
import { ago, ITEMS, money, plural, timeLeft, wallClock } from './format';

describe('plural', () => {
  it('follows Arabic counting', () => {
    expect([1, 2, 3, 10, 11, 100, 103].map((n) => plural(n, ITEMS))).toEqual([
      'صنف واحد', 'صنفين', '3 أصناف', '10 أصناف', '11 صنفًا', '100 صنفًا', '103 أصناف',
    ]);
  });
});

describe('money', () => {
  it('shows only the digits the currency uses', () => {
    expect(money(12500, { code: 'YER', symbol: 'ر.ي', decimals: 0 })).toBe('12,500 ر.ي');
    expect(money(12.5, { code: 'SAR', symbol: 'ر.س', decimals: 2 })).toBe('12.5 ر.س');
  });
});

describe('time', () => {
  it('says the two largest units that are left', () => {
    const now = Date.parse('2027-01-01T00:00:00Z');
    expect(timeLeft('2027-01-03T05:30:00Z', now)).toBe('يومين و5 ساعات');
    expect(timeLeft('2027-01-01T01:20:00Z', now)).toBe('ساعة و20 دقيقة');
    expect(timeLeft('2026-12-31T00:00:00Z', now)).toBeNull();
  });

  it('says how long ago in one unit', () => {
    const now = Date.parse('2027-01-10T12:00:00Z');
    expect(ago('2027-01-10T11:59:40Z', now)).toBe('الآن');
    expect(ago('2027-01-10T11:55:00Z', now)).toBe('قبل 5 دقائق');
    expect(ago('2027-01-10T10:00:00Z', now)).toBe('قبل ساعتين');
    expect(ago('2027-01-09T10:00:00Z', now)).toBe('قبل يوم');
  });

  it('reads a 24-hour clock aloud', () => {
    expect([wallClock('00:00'), wallClock('10:00'), wallClock('12:30'), wallClock('23:30')]).toEqual(['12 ص', '10 ص', '12:30 م', '11:30 م']);
  });
});
