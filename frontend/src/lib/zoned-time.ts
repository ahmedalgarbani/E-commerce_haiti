/**
 * The restaurant's clock decides what "7 in the evening" means, not the visitor's phone.
 * Dates are `YYYY-MM-DD` and times `HH:mm`, the same text that date and time inputs use.
 */
export interface LocalTime {
  date: string;
  time: string;
}

export function localTime(instant: Date | string, timeZone: string): LocalTime {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return { date: `${part('year')}-${part('month')}-${part('day')}`, time: `${part('hour')}:${part('minute')}` };
}

const asUtc = ({ date, time }: LocalTime) => Date.parse(`${date}T${time}:00Z`);

export function instantOf(local: LocalTime, timeZone: string): Date {
  const target = asUtc(local);
  const offsetAt = (at: number) => asUtc(localTime(new Date(at), timeZone)) - at;
  // A second look settles the days on which a country changes its clocks.
  const first = target - offsetAt(target);
  return new Date(target - offsetAt(first));
}

export function addDays(date: string, amount: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + amount);
  return day.toISOString().slice(0, 10);
}

/** 0 is Sunday. */
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
