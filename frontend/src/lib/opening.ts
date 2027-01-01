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

type Shop = Pick<Storefront, 'general' | 'openState'> & { ordering: Pick<Storefront['ordering'], 'isAccepting' | 'acceptWhenClosed' | 'pausedMessage'> };

/** Why an order cannot be sent right now, in words for the customer. Null while orders are welcome. */
export function whyNoOrders({ general, openState, ordering }: Shop, now = new Date()): string | null {
  if (!ordering.isAccepting) return asSentence(ordering.pausedMessage || 'أوقفنا استقبال الطلبات مؤقتًا');
  if (openState.isOpen || ordering.acceptWhenClosed) return null;
  return asSentence(openState.changesAt ? `المطبخ مغلق، ونفتح ${opensAt(openState.changesAt, general.timeZone, now)}` : 'المطعم مغلق حاليًا');
}

const asSentence = (text: string) => (/[.!؟…]$/.test(text) ? text : `${text}.`);

/** The week as people here count it, from Saturday. */
export const WEEK = [6, 0, 1, 2, 3, 4, 5];

/** Neighbouring days with the same hours read as one line: السبت إلى الخميس. */
export function groupHours(days: Storefront['hours']['days']): { label: string; text: string }[] {
  const groups: { first: number; last: number; length: number; text: string }[] = [];
  for (const weekday of WEEK) {
    const day = days[weekday]!;
    const text = describeDay(day);
    const previous = groups.at(-1);
    if (previous?.text === text) Object.assign(previous, { last: weekday, length: previous.length + 1 });
    else groups.push({ first: weekday, last: weekday, length: 1, text });
  }
  return groups.map(({ first, last, length, text }) => ({
    label: length === 7 ? 'كل يوم' : length === 1 ? WEEKDAYS[first]! : `${WEEKDAYS[first]} ${length === 2 ? 'و' : 'إلى '}${WEEKDAYS[last]}`,
    text,
  }));
}

function describeDay({ isClosed, open, close }: Storefront['hours']['days'][number]): string {
  if (isClosed) return 'مغلق';
  return open === close ? 'على مدار الساعة' : `${wallClock(open)} – ${wallClock(close)}`;
}
