import { and, gte, lt, sql, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

/** Start of a calendar day (`YYYY-MM-DD`) on the restaurant's clock, as a database expression. */
export const dayStart = (day: string, timeZone: string): SQL => sql`(${day}::date::timestamp at time zone ${timeZone})`;

export const dayAfter = (day: string, timeZone: string): SQL =>
  sql`((${day}::date + 1)::timestamp at time zone ${timeZone})`;

/** Rows whose instant falls between two calendar days, both included. */
export function withinDays(column: PgColumn, from: string | undefined, to: string | undefined, timeZone: string): SQL | undefined {
  return and(
    from ? gte(column, dayStart(from, timeZone)) : undefined,
    to ? lt(column, dayAfter(to, timeZone)) : undefined,
  );
}

/** Today's date on the restaurant's clock. */
export function localDay(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
