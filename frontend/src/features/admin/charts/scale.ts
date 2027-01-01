import type { DailyFigures } from '../types';

/** Round steps up to just past the largest value: 0, 20, 40, 60. */
export function axisFor(largest: number, steps = 4): number[] {
  if (largest <= 0) return [0, 1];
  const rough = largest / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((nice) => nice * magnitude).find((nice) => nice >= rough)!);
  const marks = Math.ceil(largest / step);
  return Array.from({ length: marks + 1 }, (_, i) => i * step);
}

const trim = (value: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value);

/** Axis figures: in full while they are short, then by the thousand and the million. */
export function compact(value: number, largest = value): string {
  if (largest < 10_000 || value === 0) return new Intl.NumberFormat('en-US').format(value);
  return largest < 1_000_000 ? `${trim(value / 1000)} ألف` : `${trim(value / 1_000_000)} مليون`;
}

/** Growth against the period before, as a whole percentage. Nothing to compare with gives null. */
export const changeSince = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

/** Evenly spaced places for labels under an axis, always with the newest one. */
export function labelledPlaces(count: number, atMost: number): Set<number> {
  const step = Math.ceil(count / atMost);
  return new Set(Array.from({ length: count }, (_, i) => i).filter((i) => (count - 1 - i) % step === 0));
}

export interface Span extends Omit<DailyFigures, 'day'> {
  from: string;
  to: string;
}

/** Ninety thin columns say less than thirteen weeks. The newest week ends today; the oldest may be short. */
export function inWeeks(days: DailyFigures[]): Span[] {
  const weeks: Span[] = [];
  for (let end = days.length; end > 0; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), end);
    const sum = (name: 'registered' | 'completed' | 'lost' | 'revenue') => week.reduce((total, day) => total + day[name], 0);
    weeks.unshift({ from: week[0]!.day, to: week.at(-1)!.day, registered: sum('registered'), completed: sum('completed'), lost: sum('lost'), revenue: sum('revenue') });
  }
  return weeks;
}

/** Whole percentages that always add up to 100, by giving what rounding dropped to the largest remainders. */
export function shares(values: number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((value) => (value / total) * 100);
  const whole = exact.map(Math.floor);
  const missing = 100 - whole.reduce((sum, value) => sum + value, 0);
  const byRemainder = exact.map((value, i) => [value - whole[i]!, i] as const).toSorted((a, b) => b[0] - a[0]);
  for (const [, i] of byRemainder.slice(0, missing)) whole[i]! += 1;
  return whole;
}
