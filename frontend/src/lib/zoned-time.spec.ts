import { describe, expect, it } from 'vitest';
import { addDays, instantOf, localTime, weekdayOf } from './zoned-time';

describe('zoned time', () => {
  it('reads the restaurant clock, wherever the visitor is', () => {
    expect(localTime('2027-01-10T22:30:00Z', 'Asia/Aden')).toEqual({ date: '2027-01-11', time: '01:30' });
    expect(instantOf({ date: '2027-01-11', time: '01:30' }, 'Asia/Aden').toISOString()).toBe('2027-01-10T22:30:00.000Z');
  });

  it('goes there and back in zones that change their clocks', () => {
    for (const zone of ['Europe/Berlin', 'America/New_York', 'Asia/Aden', 'UTC']) {
      for (const date of ['2027-03-28', '2027-03-14', '2027-10-31', '2027-07-01']) {
        for (const time of ['00:30', '12:00', '23:45']) expect(localTime(instantOf({ date, time }, zone), zone)).toEqual({ date, time });
      }
    }
  });

  it('counts days across months', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(weekdayOf('2027-01-01')).toBe(5);
  });
});
