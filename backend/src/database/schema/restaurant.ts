import { boolean, integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import { id, money, updatedAt } from './columns.js';

/** One row per settings section; the shape of each section is validated in the settings feature. */
export const settings = pgTable('settings', {
  section: text().primaryKey(),
  value: jsonb().notNull(),
  updatedAt: updatedAt(),
});

export const deliveryZones = pgTable('delivery_zones', {
  id: id(),
  name: text().notNull(),
  fee: money().notNull().default(0),
  minOrder: money().notNull().default(0),
  etaMinutes: integer().notNull().default(45),
  isActive: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
});
