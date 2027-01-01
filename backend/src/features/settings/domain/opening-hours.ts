export interface DayHours {
  isClosed: boolean;
  /** "HH:mm". A closing time at or before the opening time belongs to the next day. */
  open: string;
  close: string;
}

export interface OpenState {
  isOpen: boolean;
  /** When it closes if open now, otherwise when it next opens. */
  changesAt: { weekday: number; time: string } | null;
}

const MINUTES_PER_DAY = 1440;

export function toMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Weekday (0 is Sunday) and minutes since midnight on the restaurant's clock. */
export function localClock(now: Date, timeZone: string): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(part('weekday')),
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
  };
}

/** `days` holds seven entries starting from Sunday. */
export function openState(days: DayHours[], now: Date, timeZone: string): OpenState {
  const { weekday, minutes } = localClock(now, timeZone);

  for (const offset of [-1, 0]) {
    const dayIndex = (weekday + offset + 7) % 7;
    const day = days[dayIndex];
    if (!day || day.isClosed) continue;
    const opens = toMinutes(day.open) + offset * MINUTES_PER_DAY;
    const length = (toMinutes(day.close) - toMinutes(day.open) + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
    if (minutes >= opens && minutes < opens + length) {
      return { isOpen: true, changesAt: { weekday, time: day.close } };
    }
  }

  for (let offset = 0; offset <= 7; offset += 1) {
    const dayIndex = (weekday + offset) % 7;
    const day = days[dayIndex];
    if (!day || day.isClosed) continue;
    if (offset > 0 || toMinutes(day.open) > minutes) {
      return { isOpen: false, changesAt: { weekday: dayIndex, time: day.open } };
    }
  }
  return { isOpen: false, changesAt: null };
}
