import { describe, expect, it } from 'vitest';
import { slugify } from './arabic.js';
import { normalizePhone } from './phone.js';

describe('normalizePhone', () => {
  it.each(['771234567', '0771234567', '967771234567', '+967 77 123 4567', '00967771234567', '٧٧١٢٣٤٥٦٧', '+967 0771234567'])(
    'reads %s as the same Yemeni mobile',
    (typed) => expect(normalizePhone(typed, '967')).toBe('967771234567'),
  );

  it('accepts a foreign number written internationally', () => {
    expect(normalizePhone('+966 50 123 4567', '967')).toBe('966501234567');
  });

  it.each(['12345', '97112', '', 'hello', '77123456', '+967 12 345'])('rejects %s', (typed) =>
    expect(normalizePhone(typed, '967')).toBeNull(),
  );
});

describe('slugify', () => {
  it('keeps Arabic letters and drops marks and punctuation', () => {
    expect(slugify('  بِنْت الصَّحْن (كبير) ')).toBe('بنت-الصحن-كبير');
  });
});
