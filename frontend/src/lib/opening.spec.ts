import { describe, expect, it } from 'vitest';
import { opensAt } from './opening';

/** Friday 1 January 2027, 7 in the morning in Sana'a. */
const now = new Date('2027-01-01T04:00:00Z');

describe('opensAt', () => {
  it('says today and tomorrow instead of naming the day', () => {
    expect(opensAt({ weekday: 5, time: '10:00' }, 'Asia/Aden', now)).toBe('اليوم 10 ص');
    expect(opensAt({ weekday: 6, time: '16:30' }, 'Asia/Aden', now)).toBe('غدًا 4:30 م');
    expect(opensAt({ weekday: 1, time: '10:00' }, 'Asia/Aden', now)).toBe('الاثنين 10 ص');
  });

  it('does not say today for the same day of next week', () => {
    expect(opensAt({ weekday: 5, time: '06:00' }, 'Asia/Aden', now)).toBe('الجمعة 6 ص');
  });
});
