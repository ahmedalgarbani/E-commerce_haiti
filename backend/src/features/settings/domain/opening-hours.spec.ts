import { describe, expect, it } from 'vitest';
import { openState, type DayHours } from './opening-hours.js';

const ZONE = 'Asia/Aden';
const week = (day: Partial<DayHours>): DayHours[] => Array.from({ length: 7 }, () => ({ isClosed: false, open: '11:00', close: '01:00', ...day }));
/** Aden is three hours ahead of UTC all year. 2027-01-03 is a Sunday. */
const at = (time: string) => new Date(`2027-01-03T${time}:00+03:00`);

describe('openState', () => {
  it('is open during the day', () => {
    expect(openState(week({}), at('15:00'), ZONE)).toEqual({ isOpen: true, changesAt: { weekday: 0, time: '01:00' } });
  });

  it('stays open past midnight on the previous day’s shift', () => {
    expect(openState(week({}), at('00:30'), ZONE).isOpen).toBe(true);
    expect(openState(week({}), at('01:00'), ZONE).isOpen).toBe(false);
  });

  it('tells when it opens next, skipping days off', () => {
    const days = week({ close: '20:00' });
    days[1] = { ...days[1]!, isClosed: true };
    expect(openState(days, at('08:00'), ZONE).changesAt).toEqual({ weekday: 0, time: '11:00' });
    expect(openState(days, at('21:00'), ZONE).changesAt).toEqual({ weekday: 2, time: '11:00' });
  });

  it('treats equal times as open around the clock', () => {
    expect(openState(week({ open: '00:00', close: '00:00' }), at('03:00'), ZONE).isOpen).toBe(true);
  });

  it('has no next opening when every day is off', () => {
    expect(openState(week({ isClosed: true }), at('12:00'), ZONE)).toEqual({ isOpen: false, changesAt: null });
  });
});
