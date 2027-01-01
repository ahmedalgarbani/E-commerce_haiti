import { relations, sql } from 'drizzle-orm';
import { boolean, check, index, pgEnum, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createdAt, id, instant, updatedAt } from './columns.js';

export const userKind = pgEnum('user_kind', ['staff', 'customer']);

export const roles = pgTable('roles', {
  id: id(),
  name: text().notNull().unique(),
  description: text().notNull().default(''),
  permissions: text()
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** The owner role always has every permission and can be neither edited nor removed. */
  isOwner: boolean().notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const users = pgTable(
  'users',
  {
    id: id(),
    kind: userKind().notNull(),
    name: text().notNull(),
    email: text().unique(),
    phone: text().unique(),
    passwordHash: text().notNull(),
    roleId: uuid().references(() => roles.id, { onDelete: 'restrict' }),
    isActive: boolean().notNull().default(true),
    lastLoginAt: instant(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('users_staff_has_role', sql`${t.kind} <> 'staff' or ${t.roleId} is not null`),
    check('users_has_contact', sql`${t.email} is not null or ${t.phone} is not null`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    tokenHash: text().notNull().unique(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: instant().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
}));

export const rolesRelations = relations(roles, ({ many }) => ({ users: many(users) }));
