import { describe, expect, it } from 'vitest';
import { groupHours, opensAt, whyNoOrders } from './opening';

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

describe('whyNoOrders', () => {
  const general = { name: 'قمرية', tagline: '', about: '', logo: null, currency: { code: 'YER', symbol: 'ر.ي', decimals: 0 }, timeZone: 'Asia/Aden' };
  const closed = { isOpen: false, changesAt: { weekday: 5, time: '10:00' } };
  const ordering = { isAccepting: true, acceptWhenClosed: false, pausedMessage: 'نعتذر، زحمة كبيرة' };

  it('has nothing to say while orders are welcome, at night too if the restaurant allows it', () => {
    expect(whyNoOrders({ general, ordering, openState: { isOpen: true, changesAt: null } }, now)).toBeNull();
    expect(whyNoOrders({ general, ordering: { ...ordering, acceptWhenClosed: true }, openState: closed }, now)).toBeNull();
  });

  it('tells the hour of opening when closed, and the restaurant\'s own words when paused', () => {
    expect(whyNoOrders({ general, ordering, openState: closed }, now)).toBe('المطبخ مغلق، ونفتح اليوم 10 ص.');
    expect(whyNoOrders({ general, ordering: { ...ordering, isAccepting: false }, openState: closed }, now)).toBe('نعتذر، زحمة كبيرة.');
  });
});

describe('groupHours', () => {
  const usual = { isClosed: false, open: '10:00', close: '23:30' };
  /** From Sunday, as the settings keep them. */
  const week = (changes: Record<number, typeof usual>) => Array.from({ length: 7 }, (_, weekday) => changes[weekday] ?? usual);

  it('is one line when every day is the same', () => {
    expect(groupHours(week({}))).toEqual([{ label: 'كل يوم', text: '10 ص – 11:30 م' }]);
  });

  it('counts the week from Saturday, so a different Friday leaves two lines', () => {
    expect(groupHours(week({ 5: { ...usual, open: '16:00' } })).map(({ label }) => label)).toEqual(['السبت إلى الخميس', 'الجمعة']);
  });

  it('joins two days with «و», and knows closed days and days without an end', () => {
    const closed = { ...usual, isClosed: true };
    const allDay = { ...usual, open: '00:00', close: '00:00' };
    expect(groupHours(week({ 4: closed, 5: closed, 3: allDay }))).toEqual([
      { label: 'السبت إلى الثلاثاء', text: '10 ص – 11:30 م' },
      { label: 'الأربعاء', text: 'على مدار الساعة' },
      { label: 'الخميس والجمعة', text: 'مغلق' },
    ]);
  });
});
