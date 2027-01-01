import { relations } from 'drizzle-orm';
import { boolean, doublePrecision, index, integer, jsonb, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { products } from './catalog.js';
import { createdAt, id, instant, money, updatedAt } from './columns.js';
import { users } from './identity.js';

export const orderType = pgEnum('order_type', ['delivery', 'pickup', 'dine_in']);

export const orderStatus = pgEnum('order_status', [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
  'abandoned',
]);

export const paymentStatus = pgEnum('payment_status', ['unpaid', 'partial', 'paid', 'refunded']);
export const itemKind = pgEnum('item_kind', ['product', 'custom']);

export interface ChosenOption {
  group: string;
  choice: string;
  priceDelta: number;
}

/** What the customer wrote when asking for a dish that is not on the menu. */
export interface CustomDish {
  ingredients: string[];
  details: string;
  servings: number;
  budget: number | null;
  image: string | null;
}

export interface AppliedOffer {
  id: string;
  title: string;
  amount: number;
  /** Came off the delivery fee and not off the food. */
  isOnDelivery: boolean;
}

export const orders = pgTable(
  'orders',
  {
    id: id(),
    number: integer().generatedAlwaysAsIdentity({ startWith: 1001 }).notNull().unique(),
    /** Unguessable: whoever holds the link can follow the order without an account. */
    trackingToken: text().notNull().unique(),
    /** Sent by the browser so that a double tap or a retry cannot create two orders. */
    requestKey: uuid().notNull().unique(),
    type: orderType().notNull(),
    status: orderStatus().notNull().default('pending'),
    customerId: uuid().references(() => users.id, { onDelete: 'set null' }),
    customerName: text().notNull(),
    customerPhone: text().notNull(),
    zoneId: uuid(),
    zoneName: text(),
    addressDetails: text().notNull().default(''),
    landmark: text().notNull().default(''),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    tableNumber: text(),
    scheduledFor: instant(),
    note: text().notNull().default(''),
    subtotal: money().notNull(),
    itemDiscount: money().notNull().default(0),
    orderDiscount: money().notNull().default(0),
    deliveryFee: money().notNull().default(0),
    deliveryDiscount: money().notNull().default(0),
    /** Signed amount agreed with the customer on WhatsApp. */
    adjustment: money().notNull().default(0),
    adjustmentNote: text().notNull().default(''),
    total: money().notNull(),
    couponCode: text(),
    appliedOffers: jsonb().$type<AppliedOffer[]>().notNull().default([]),
    hasUnpricedItems: boolean().notNull().default(false),
    paymentStatus: paymentStatus().notNull().default('unpaid'),
    paymentMethod: text().notNull().default(''),
    paidAmount: money().notNull().default(0),
    /** When the customer was handed over to WhatsApp; empty means they never got that far. */
    whatsappOpenedAt: instant(),
    confirmedAt: instant(),
    completedAt: instant(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('orders_status_idx').on(t.status, t.createdAt),
    index('orders_created_idx').on(t.createdAt),
    index('orders_phone_idx').on(t.customerPhone),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: id(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    kind: itemKind().notNull().default('product'),
    productId: uuid().references(() => products.id, { onDelete: 'set null' }),
    name: text().notNull(),
    image: text(),
    /** Empty only for a custom dish whose price has not been agreed yet. */
    unitPrice: money(),
    quantity: integer().notNull(),
    discount: money().notNull().default(0),
    options: jsonb().$type<ChosenOption[]>().notNull().default([]),
    custom: jsonb().$type<CustomDish>(),
    note: text().notNull().default(''),
    sortOrder: integer().notNull().default(0),
  },
  (t) => [index('order_items_order_idx').on(t.orderId), index('order_items_product_idx').on(t.productId)],
);

export const ordersRelations = relations(orders, ({ many }) => ({ items: many(orderItems) }));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));
