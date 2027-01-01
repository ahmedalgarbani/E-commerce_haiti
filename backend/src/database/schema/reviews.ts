import { relations, sql } from 'drizzle-orm';
import { boolean, check, index, pgEnum, pgTable, smallint, text, unique, uuid } from 'drizzle-orm/pg-core';
import { products } from './catalog.js';
import { createdAt, id, updatedAt } from './columns.js';
import { users } from './identity.js';

export const reviewStatus = pgEnum('review_status', ['pending', 'published', 'hidden']);

export const reviews = pgTable(
  'reviews',
  {
    id: id(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: smallint().notNull(),
    comment: text().notNull().default(''),
    status: reviewStatus().notNull().default('pending'),
    /** True when it was written from the tracking link of a completed order with this item. */
    isVerified: boolean().notNull().default(false),
    reply: text().notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique('reviews_one_per_customer').on(t.productId, t.userId),
    index('reviews_status_idx').on(t.status, t.createdAt),
    check('reviews_rating_range', sql`${t.rating} between 1 and 5`),
  ],
);

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));
