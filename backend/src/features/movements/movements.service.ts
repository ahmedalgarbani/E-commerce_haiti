import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { dateRange, optionalText, pageQuery, searchTerm, uuid, whole } from '../../common/fields.js';
import { withinDays } from '../../common/time.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { activityLog, orderMovements, orderMovementType, orders, productMovements, productMovementType } from '../../database/schema/index.js';
import { SettingsService } from '../settings/settings.service.js';
import { StorefrontCache } from '../settings/storefront-cache.js';
import { Ledger } from './ledger.js';

const filters = { ...pageQuery, ...dateRange, q: searchTerm };

export const productMovementQuery = z.object({
  ...filters,
  productId: uuid.optional(),
  type: z.enum(productMovementType.enumValues).optional(),
});

export const orderMovementQuery = z.object({
  ...filters,
  orderId: uuid.optional(),
  type: z.enum(orderMovementType.enumValues).optional(),
});

export const activityQuery = z.object(filters);

/** Staff type how many pieces came in, left, or were really counted on the shelf. */
export const stockMovementInput = z
  .object({
    productId: z.uuid({ error: 'اختر الصنف' }),
    type: z.enum(['stock_in', 'stock_out', 'adjustment']),
    quantity: whole('الكمية', 0, 1_000_000),
    note: optionalText('السبب', 200),
  })
  .refine((movement) => movement.type === 'adjustment' || movement.quantity > 0, { path: ['quantity'], message: 'اكتب كمية أكبر من صفر' });

export type ProductMovementQuery = z.infer<typeof productMovementQuery>;
export type OrderMovementQuery = z.infer<typeof orderMovementQuery>;
export type ActivityQuery = z.infer<typeof activityQuery>;
export type StockMovementInput = z.infer<typeof stockMovementInput>;

/** Reads the movement tables, and records the stock movements staff enter by hand. */
@Injectable()
export class MovementsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly ledger: Ledger,
    private readonly settings: SettingsService,
    private readonly cache: StorefrontCache,
  ) {}

  async ofProducts(query: ProductMovementQuery) {
    const { timeZone } = await this.settings.get('general');
    const where = and(
      query.productId ? eq(productMovements.productId, query.productId) : undefined,
      query.type ? eq(productMovements.type, query.type) : undefined,
      withinDays(productMovements.createdAt, query.from, query.to, timeZone),
      query.q
        ? or(ilike(productMovements.productName, `%${query.q}%`), ilike(productMovements.actorName, `%${query.q}%`), ilike(productMovements.note, `%${query.q}%`))
        : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db.select().from(productMovements).where(where).orderBy(desc(productMovements.createdAt)).limit(query.pageSize).offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(productMovements).where(where),
    ]);
    return { rows, total: found?.total ?? 0, page: query.page, pageSize: query.pageSize };
  }

  async ofOrders(query: OrderMovementQuery) {
    const { timeZone } = await this.settings.get('general');
    const number = query.q && /^\d{1,9}$/.test(query.q) ? Number(query.q) : null;
    const where = and(
      query.orderId ? eq(orderMovements.orderId, query.orderId) : undefined,
      query.type ? eq(orderMovements.type, query.type) : undefined,
      withinDays(orderMovements.createdAt, query.from, query.to, timeZone),
      query.q
        ? or(
            number !== null ? eq(orders.number, number) : undefined,
            ilike(orders.customerName, `%${query.q}%`),
            ilike(orderMovements.actorName, `%${query.q}%`),
            ilike(orderMovements.note, `%${query.q}%`),
          )
        : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db
        .select({ movement: orderMovements, orderNumber: orders.number, customerName: orders.customerName })
        .from(orderMovements)
        .innerJoin(orders, eq(orders.id, orderMovements.orderId))
        .where(where)
        .orderBy(desc(orderMovements.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(orderMovements).innerJoin(orders, eq(orders.id, orderMovements.orderId)).where(where),
    ]);
    return {
      rows: rows.map(({ movement, ...order }) => ({ ...movement, ...order })),
      total: found?.total ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async activity(query: ActivityQuery) {
    const { timeZone } = await this.settings.get('general');
    const where = and(
      withinDays(activityLog.createdAt, query.from, query.to, timeZone),
      query.q ? or(ilike(activityLog.summary, `%${query.q}%`), ilike(activityLog.actorName, `%${query.q}%`), ilike(activityLog.area, `%${query.q}%`)) : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db.select().from(activityLog).where(where).orderBy(desc(activityLog.createdAt)).limit(query.pageSize).offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(activityLog).where(where),
    ]);
    return { rows, total: found?.total ?? 0, page: query.page, pageSize: query.pageSize };
  }

  async recordStock(input: StockMovementInput, actor: Actor) {
    const movement = await this.db.transaction(async (tx) => {
      if (input.type === 'adjustment') return this.ledger.setStock(input.productId, input.quantity, input.note, actor, tx);
      const quantity = input.type === 'stock_in' ? input.quantity : -input.quantity;
      return this.ledger.moveStock({ productId: input.productId, type: input.type, quantity, note: input.note }, actor, tx);
    });
    this.cache.refresh('menu');
    return movement;
  }
}
