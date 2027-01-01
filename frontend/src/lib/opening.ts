import type { Storefront } from './api/types';
import { wallClock, WEEKDAYS } from './format';
import { localTime, weekdayOf } from './zoned-time';

type Change = NonNullable<Storefront['openState']['changesAt']>;

/** When the kitchen opens again, as one would say it: اليوم 10 ص، غدًا 4 م، السبت 10 ص. */
export function opensAt({ weekday, time }: Change, timeZone: string, now = new Date()): string {
  const local = localTime(now, timeZone);
  const today = weekdayOf(local.date);
  if (weekday === today && time > local.time) return `اليوم ${wallClock(time)}`;
  if (weekday === (today + 1) % 7) return `غدًا ${wallClock(time)}`;
  return `${WEEKDAYS[weekday]} ${wallClock(time)}`;
}
