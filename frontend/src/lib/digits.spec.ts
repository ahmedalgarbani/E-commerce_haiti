import { describe, expect, it } from 'vitest';
import { latinDigits, parseNumber } from './digits';

describe('typed numbers', () => {
  it('reads every keyboard', () => {
    expect(latinDigits('٧٧١ و ۴۵')).toBe('771 و 45');
    expect(parseNumber('١٬٥٠٠')).toBe(1500);
    expect(parseNumber('١٢٫٥')).toBe(12.5);
    expect(parseNumber('1,500')).toBe(1500);
  });

  it('does not guess', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('مجاني')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
  });
});
