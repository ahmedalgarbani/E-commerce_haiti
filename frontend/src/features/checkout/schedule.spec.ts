import { describe, expect, it } from 'vitest';
import type { DayHours } from '@/lib/api/types';
import { bookableDays } from './schedule';

const week = (open: string, close: string, closedOn: number[] = []): DayHours[] =>
  Array.from({ length: 7 }, (_, i) => ({ open, close, isClosed: closedOn.includes(i) }));

const timeZone = 'Asia/Aden';
/** Friday 1 January 2027, 6 in the evening in Sana'a. */
const now = new Date('2027-01-01T15:00:00Z');

describe('bookableDays', () => {
  it('starts after a fair notice and ends before closing', () => {
    const [today] = bookableDays({ days: week('10:00', '22:00'), timeZone, leadHours: 0 }, now);
    expect(today!.label).toBe('اليوم');
    expect(today!.slots[0]).toEqual({ at: '2027-01-01T16:00:00.000Z', label: '7 م' });
    expect(today!.slots.at(-1)!.label).toBe('9:30 م');
  });

  it('skips closed days and names the rest', () => {
    const days = bookableDays({ days: week('10:00', '22:00', [6]), timeZone, leadHours: 0 }, now);
    expect(days.map((day) => day.label).slice(0, 2)).toEqual(['اليوم', 'الأحد 3/1']);
  });

  it('gives a big order the time it needs', () => {
    const [first] = bookableDays({ days: week('10:00', '22:00'), timeZone, leadHours: 24 }, now);
    expect(first!.label).toBe('غدًا');
    expect(first!.slots[0]!.label).toBe('6 م');
  });

  it('keeps the hours after midnight with the evening they belong to', () => {
    const [today] = bookableDays({ days: week('16:00', '02:00'), timeZone, leadHours: 0 }, now);
    expect(today!.slots.at(-1)).toEqual({ at: '2027-01-01T22:30:00.000Z', label: '1:30 ص بعد منتصف الليل' });
  });

  it('has nothing to offer a restaurant that never opens', () => {
    expect(bookableDays({ days: week('10:00', '22:00', [0, 1, 2, 3, 4, 5, 6]), timeZone, leadHours: 0 }, now)).toEqual([]);
  });
});
