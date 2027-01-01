import { describe, expect, it } from 'vitest';
import { snippet } from './snippet';

describe('snippet', () => {
  it('joins what there is to say', () => {
    expect(snippet('مرق لحم وحلبة.', null, '', 'السعر 3,500 ر.ي')).toBe('مرق لحم وحلبة. السعر 3,500 ر.ي');
    expect(snippet('', undefined)).toBe('');
  });

  it('leaves out a sentence that does not fit, and keeps a later one that does', () => {
    const long = 'كلمة '.repeat(30).trim();
    expect(snippet('سلتة', `${long} ${long}`, 'تكفي شخصين')).toBe('سلتة. تكفي شخصين');
  });

  it('cuts a long first sentence at a word', () => {
    const text = snippet('عصيدة '.repeat(60));
    expect(text.length).toBeLessThanOrEqual(161);
    expect(text.endsWith('عصيدة…')).toBe(true);
  });
});
