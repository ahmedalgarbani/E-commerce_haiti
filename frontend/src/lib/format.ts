import type { Currency } from './api/types';

/** Arabic words, Latin digits: the way prices and phone numbers are written in Yemen. */
const LOCALE = 'ar-u-nu-latn-ca-gregory';

export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;

/** Whole numbers stay short and a fraction is written in full: 12 and 12.50. */
export function number(value: number, decimals = 0): string {
  const minimumFractionDigits = Number.isInteger(Number(value.toFixed(decimals))) ? 0 : decimals;
  return new Intl.NumberFormat('en-US', { minimumFractionDigits, maximumFractionDigits: decimals }).format(value);
}

/** The space does not break, so a figure never loses its currency to the next line. */
export const money = (amount: number, currency: Currency) => `${number(amount, currency.decimals)}\u00a0${currency.symbol}`;

interface Forms {
  one: string;
  two: string;
  /** 3 to 10 */
  few: string;
  /** 11 and more */
  many: string;
}

/** Counts the way people say it: صنف واحد، صنفين، 3 أصناف، 11 صنفًا. */
export function plural(count: number, { one, two, few, many }: Forms): string {
  if (count === 1) return one;
  if (count === 2) return two;
  const tail = count % 100;
  return `${number(count)} ${tail >= 3 && tail <= 10 ? few : many}`;
}

export const ITEMS: Forms = { one: 'صنف واحد', two: 'صنفين', few: 'أصناف', many: 'صنفًا' };
export const PEOPLE: Forms = { one: 'شخص واحد', two: 'شخصين', few: 'أشخاص', many: 'شخصًا' };
export const REVIEWS: Forms = { one: 'تقييم واحد', two: 'تقييمين', few: 'تقييمات', many: 'تقييمًا' };
export const ORDERS: Forms = { one: 'طلب واحد', two: 'طلبين', few: 'طلبات', many: 'طلبًا' };
export const SEATS: Forms = { one: 'مقعد واحد', two: 'مقعدين', few: 'مقاعد', many: 'مقعدًا' };
const DAYS: Forms = { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يومًا' };
const HOURS: Forms = { one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' };
const MINUTES: Forms = { one: 'دقيقة', two: 'دقيقتين', few: 'دقائق', many: 'دقيقة' };

export const days = (count: number) => plural(count, DAYS);
export const hours = (count: number) => plural(count, HOURS);
export const minutes = (count: number) => plural(count, MINUTES);

/** How long ago, in one unit. Beyond a month the date itself is clearer, so callers show that instead. */
export function ago(iso: string, now: number): string {
  const passed = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (passed < 1) return 'الآن';
  if (passed < 60) return `قبل ${minutes(passed)}`;
  if (passed < 1440) return `قبل ${hours(Math.floor(passed / 60))}`;
  return `قبل ${days(Math.floor(passed / 1440))}`;
}

function formatter(timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, ...options });
}

export const longDate = (iso: string, timeZone: string) =>
  formatter(timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));

export const shortDate = (iso: string, timeZone: string) =>
  formatter(timeZone, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

/** «اليوم» and «أمس» while they are close, the full date after that. */
export function dayName(iso: string, now: number, timeZone: string): string {
  const day = (at: Date) => formatter(timeZone, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(at);
  const year = (at: Date) => formatter(timeZone, { year: 'numeric' }).format(at);
  const date = new Date(iso);
  if (day(date) === day(new Date(now))) return 'اليوم';
  if (day(date) === day(new Date(now - 24 * 3_600_000))) return 'أمس';
  return year(date) === year(new Date(now)) ? longDate(iso, timeZone) : `${longDate(iso, timeZone)} ${year(date)}`;
}

export const clock = (iso: string, timeZone: string) =>
  formatter(timeZone, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export const dateAndTime = (iso: string, timeZone: string) =>
  formatter(timeZone, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export const dayParts = (iso: string, timeZone: string) => ({
  weekday: formatter(timeZone, { weekday: 'long' }).format(new Date(iso)),
  day: formatter(timeZone, { day: 'numeric' }).format(new Date(iso)),
  month: formatter(timeZone, { month: 'long' }).format(new Date(iso)),
});

/** "23:30" as people say it: 11:30 م */
export function wallClock(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const hour = h % 12 || 12;
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'ص' : 'م'}`;
}

/** Time left in its two largest units, or null once it has passed. */
export function timeLeft(until: string, now = Date.now()): string | null {
  const left = Math.floor((new Date(until).getTime() - now) / 60_000);
  if (left <= 0) return null;
  const wholeDays = Math.floor(left / 1440);
  const restHours = Math.floor((left % 1440) / 60);
  const parts = wholeDays > 0 ? [days(wholeDays), restHours && hours(restHours)] : [restHours && hours(restHours), left % 60 && minutes(left % 60)];
  return parts.filter(Boolean).join(' و');
}
