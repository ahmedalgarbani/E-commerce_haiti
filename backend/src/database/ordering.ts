import { sql, type SQL } from 'drizzle-orm';
import type { Executor } from './database.module.js';
import type { categories, deliveryZones, products } from './schema/index.js';

/** Short lists that staff arrange by hand. */
type Arranged = typeof categories | typeof products | typeof deliveryZones;

/** The place of an id in the list becomes its number. Rows that are not named keep theirs. */
export async function saveOrder(table: Arranged, ids: string[], executor: Executor): Promise<void> {
  await executor.execute(sql`
    update ${table} set sort_order = wanted.place
    from unnest(${sql.param(ids)}::uuid[]) with ordinality as wanted(id, place)
    where ${table}.id = wanted.id`);
}

/** A newcomer goes after everyone else. */
export const lastPlace = (table: Arranged, among?: SQL) =>
  sql<number>`(select coalesce(max(sort_order), 0) + 1 from ${table} ${among ? sql`where ${among}` : sql``})`;
