import { index, integer, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { products } from './catalog.js';
import { createdAt, id } from './columns.js';
import { orders, orderStatus } from './orders.js';

export const actorKind = pgEnum('actor_kind', ['system', 'customer', 'staff']);

export const productMovementType = pgEnum('product_movement_type', [
  'created',
  'stock_in',
  'stock_out',
  'adjustment',
  'sale',
  'sale_return',
  'price',
  'availability',
  'visibility',
  'removed',
]);

export const orderMovementType = pgEnum('order_movement_type', ['status', 'whatsapp', 'payment', 'pricing', 'note']);

/** Rows here are only ever added. They are the record of what happened to each item. */
export const productMovements = pgTable(
  'product_movements',
  {
    id: id(),
    productId: uuid().references(() => products.id, { onDelete: 'set null' }),
    productName: text().notNull(),
    type: productMovementType().notNull(),
    quantity: integer().notNull().default(0),
    /** Stock left after this movement; empty when the item's quantity is not tracked. */
    balanceAfter: integer(),
    fromValue: text(),
    toValue: text(),
    orderId: uuid().references(() => orders.id, { onDelete: 'set null' }),
    orderNumber: integer(),
    note: text().notNull().default(''),
    actorKind: actorKind().notNull(),
    actorId: uuid(),
    actorName: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('product_movements_product_idx').on(t.productId, t.createdAt),
    index('product_movements_created_idx').on(t.createdAt),
  ],
);

/** Rows here are only ever added. They are the record of what happened to each order. */
export const orderMovements = pgTable(
  'order_movements',
  {
    id: id(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    type: orderMovementType().notNull(),
    fromStatus: orderStatus(),
    toStatus: orderStatus(),
    summary: text().notNull(),
    note: text().notNull().default(''),
    actorKind: actorKind().notNull(),
    actorId: uuid(),
    actorName: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('order_movements_order_idx').on(t.orderId, t.createdAt),
    index('order_movements_created_idx').on(t.createdAt),
  ],
);

/** Everything staff change outside items and orders: offers, events, users, settings. */
export const activityLog = pgTable(
  'activity_log',
  {
    id: id(),
    area: text().notNull(),
    summary: text().notNull(),
    actorId: uuid(),
    actorName: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('activity_log_created_idx').on(t.createdAt)],
);
