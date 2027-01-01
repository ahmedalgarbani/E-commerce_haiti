import { wallClock, WEEKDAYS } from '@/lib/format';
import type { DayHours } from '@/lib/api/types';
import { addDays, instantOf, localTime, weekdayOf } from '@/lib/zoned-time';

export interface Slot {
  /** The instant, ready to be sent. */
  at: string;
  label: string;
}

export interface BookableDay {
  date: string;
  label: string;
  slots: Slot[];
}

interface Rules {
  /** Seven entries from Sunday. */
  days: DayHours[];
  timeZone: string;
  leadHours: number;
}

const STEP = 30;
const DAY = 1440;
const DAYS_SHOWN = 14;
/** Nobody can cook and hand over an order in less time than this. */
const SHORTEST_NOTICE = 45;

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Days and times a customer may pick: inside opening hours, and after the kitchen has had its time. */
export function bookableDays({ days, timeZone, leadHours }: Rules, now = new Date()): BookableDay[] {
  const today = localTime(now, timeZone).date;
  const earliest = now.getTime() + Math.max(leadHours * 60, SHORTEST_NOTICE) * 60_000;

  return Array.from({ length: DAYS_SHOWN }, (_, offset) => addDays(today, offset)).flatMap((date, offset) => {
    const hours = days[weekdayOf(date)];
    if (!hours || hours.isClosed) return [];
    const opens = toMinutes(hours.open);
    // Closing at or before opening means it stays open past midnight.
    const length = (toMinutes(hours.close) - opens + DAY) % DAY || DAY;
    const slots: Slot[] = [];
    for (let minute = Math.ceil(opens / STEP) * STEP; minute < opens + length; minute += STEP) {
      const time = toTime(minute % DAY);
      const at = instantOf({ date: addDays(date, Math.floor(minute / DAY)), time }, timeZone);
      if (at.getTime() >= earliest) slots.push({ at: at.toISOString(), label: minute < DAY ? wallClock(time) : `${wallClock(time)} بعد منتصف الليل` });
    }
    return slots.length > 0 ? [{ date, label: dayLabel(date, offset), slots }] : [];
  });
}

function dayLabel(date: string, offset: number): string {
  if (offset === 0) return 'اليوم';
  if (offset === 1) return 'غدًا';
  const [, month, day] = date.split('-').map(Number);
  return `${WEEKDAYS[weekdayOf(date)]} ${day}/${month}`;
}
