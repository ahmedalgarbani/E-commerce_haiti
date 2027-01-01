import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgEnum, pgTable, smallint, text, uuid } from 'drizzle-orm/pg-core';
import { createdAt, id, instant, money, updatedAt } from './columns.js';

export const offerKind = pgEnum('offer_kind', ['percent', 'amount', 'free_delivery']);
export const offerScope = pgEnum('offer_scope', ['order', 'categories', 'products']);

export const offers = pgTable(
  'offers',
  {
    id: id(),
    title: text().notNull(),
    description: text().notNull().default(''),
    image: text(),
    kind: offerKind().notNull(),
    value: money().notNull().default(0),
    scope: offerScope().notNull().default('order'),
    targetIds: uuid()
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    minSubtotal: money().notNull().default(0),
    maxDiscount: money(),
    /** With a code the customer must type it; without one the offer applies by itself. */
    code: text().unique(),
    startsAt: instant().notNull(),
    endsAt: instant(),
    /** 0 is Sunday. Empty means every day. */
    weekdays: smallint()
      .array()
      .notNull()
      .default(sql`'{}'::smallint[]`),
    usageLimit: integer(),
    usedCount: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
    showOnHome: boolean().notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('offers_value_range', sql`${t.value} >= 0 and (${t.kind} <> 'percent' or ${t.value} <= 100)`),
    check('offers_window', sql`${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`),
  ],
);
