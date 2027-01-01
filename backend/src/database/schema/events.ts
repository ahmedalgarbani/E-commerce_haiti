import { relations } from 'drizzle-orm';
import { boolean, index, integer, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createdAt, id, instant, money, updatedAt } from './columns.js';

export const bookingStatus = pgEnum('booking_status', ['pending', 'confirmed', 'attended', 'cancelled']);

export const events = pgTable('events', {
  id: id(),
  title: text().notNull(),
  slug: text().notNull().unique(),
  summary: text().notNull().default(''),
  description: text().notNull().default(''),
  image: text(),
  startsAt: instant().notNull(),
  endsAt: instant(),
  location: text().notNull().default(''),
  capacity: integer(),
  pricePerGuest: money(),
  bookingEnabled: boolean().notNull().default(true),
  isPublished: boolean().notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const eventBookings = pgTable(
  'event_bookings',
  {
    id: id(),
    number: integer().generatedAlwaysAsIdentity({ startWith: 501 }).notNull().unique(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    customerName: text().notNull(),
    customerPhone: text().notNull(),
    guests: integer().notNull(),
    note: text().notNull().default(''),
    status: bookingStatus().notNull().default('pending'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('event_bookings_event_idx').on(t.eventId, t.status)],
);

export const eventsRelations = relations(events, ({ many }) => ({ bookings: many(eventBookings) }));

export const eventBookingsRelations = relations(eventBookings, ({ one }) => ({
  event: one(events, { fields: [eventBookings.eventId], references: [events.id] }),
}));
