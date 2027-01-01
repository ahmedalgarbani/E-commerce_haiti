import { relations, sql } from 'drizzle-orm';
import { boolean, check, index, integer, pgEnum, pgTable, smallint, text, uuid } from 'drizzle-orm/pg-core';
import { createdAt, id, money, numericRating, updatedAt } from './columns.js';

/** What part of a meal a category belongs to; the group planner relies on it. */
export const course = pgEnum('course', ['main', 'side', 'dessert', 'drink']);
export const availability = pgEnum('availability', ['available', 'sold_out']);
export const choiceType = pgEnum('choice_type', ['single', 'multiple']);

export const categories = pgTable('categories', {
  id: id(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  description: text().notNull().default(''),
  course: course().notNull().default('main'),
  image: text(),
  /** Shown as one of the large windows at the top of the home page. */
  isHighlighted: boolean().notNull().default(false),
  isPublished: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const products = pgTable(
  'products',
  {
    id: id(),
    categoryId: uuid()
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    name: text().notNull(),
    slug: text().notNull().unique(),
    summary: text().notNull().default(''),
    description: text().notNull().default(''),
    price: money().notNull(),
    images: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ingredients: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    prepMinutes: integer(),
    /** Cooked only on request: how many hours ahead the customer has to ask. */
    leadHours: integer().notNull().default(0),
    serves: integer().notNull().default(1),
    spiceLevel: smallint().notNull().default(0),
    isPublished: boolean().notNull().default(true),
    isFeatured: boolean().notNull().default(false),
    availability: availability().notNull().default('available'),
    trackStock: boolean().notNull().default(false),
    stockQty: integer().notNull().default(0),
    lowStockAt: integer().notNull().default(5),
    ratingAvg: numericRating().notNull().default(0),
    ratingCount: integer().notNull().default(0),
    sortOrder: integer().notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('products_category_idx').on(t.categoryId, t.sortOrder),
    check('products_price_positive', sql`${t.price} >= 0`),
    check('products_stock_not_negative', sql`${t.stockQty} >= 0`),
  ],
);

export const optionGroups = pgTable(
  'option_groups',
  {
    id: id(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    type: choiceType().notNull().default('single'),
    isRequired: boolean().notNull().default(false),
    sortOrder: integer().notNull().default(0),
  },
  (t) => [index('option_groups_product_idx').on(t.productId)],
);

export const optionChoices = pgTable(
  'option_choices',
  {
    id: id(),
    groupId: uuid()
      .notNull()
      .references(() => optionGroups.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    priceDelta: money().notNull().default(0),
    isDefault: boolean().notNull().default(false),
    isAvailable: boolean().notNull().default(true),
    sortOrder: integer().notNull().default(0),
  },
  (t) => [index('option_choices_group_idx').on(t.groupId)],
);

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  optionGroups: many(optionGroups),
}));

export const optionGroupsRelations = relations(optionGroups, ({ one, many }) => ({
  product: one(products, { fields: [optionGroups.productId], references: [products.id] }),
  choices: many(optionChoices),
}));

export const optionChoicesRelations = relations(optionChoices, ({ one }) => ({
  group: one(optionGroups, { fields: [optionChoices.groupId], references: [optionGroups.id] }),
}));
