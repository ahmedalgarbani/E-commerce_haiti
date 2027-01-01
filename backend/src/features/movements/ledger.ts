import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { and, eq, gte, sql } from 'drizzle-orm';
import type { Actor } from '../../common/actor.js';
import { InjectDb, type Database, type Executor } from '../../database/database.module.js';
import { activityLog, orderMovements, productMovements, products } from '../../database/schema/index.js';
import { STATUS_LABELS, type OrderStatus } from '../orders/domain/order-status.js';

type ProductMovementType = typeof productMovements.$inferInsert.type;
type OrderMovementType = typeof orderMovements.$inferInsert.type;

export interface ProductChange {
  product: { id: string; name: string };
  type: ProductMovementType;
  from?: string;
  to?: string;
  note?: string;
}

export interface QuantityChange {
  productId: string;
  type: Extract<ProductMovementType, 'stock_in' | 'stock_out' | 'adjustment' | 'sale' | 'sale_return'>;
  /** Signed: negative leaves the stock. */
  quantity: number;
  order?: { id: string; number: number };
  note?: string;
}

/**
 * The only place that writes movements. Stock never changes anywhere else, so the sum of an
 * item's movements always explains its balance.
 */
@Injectable()
export class Ledger {
  constructor(@InjectDb() private readonly db: Database) {}

  async productChanged(change: ProductChange, actor: Actor, executor: Executor = this.db): Promise<void> {
    await executor.insert(productMovements).values({
      productId: change.type === 'removed' ? null : change.product.id,
      productName: change.product.name,
      type: change.type,
      fromValue: change.from,
      toValue: change.to,
      note: change.note ?? '',
      ...by(actor),
    });
  }

  /** Moves stock and records it together. Items without quantity tracking are recorded but not counted. */
  async moveStock(change: QuantityChange, actor: Actor, executor: Executor = this.db) {
    const [product] = await executor.select().from(products).where(eq(products.id, change.productId)).for('update');
    if (!product) {
      if (change.order) return null;
      throw new NotFoundException('الصنف غير موجود');
    }

    let balanceAfter: number | null = null;
    if (product.trackStock) {
      const [updated] = await executor
        .update(products)
        .set({ stockQty: sql`${products.stockQty} + ${change.quantity}` })
        .where(and(eq(products.id, product.id), gte(sql`${products.stockQty} + ${change.quantity}`, 0)))
        .returning({ stockQty: products.stockQty });
      if (!updated) {
        throw new UnprocessableEntityException(
          `المتوفر من «${product.name}» هو ${product.stockQty} فقط. زد الكمية من حركة الأصناف ثم أعد المحاولة`,
        );
      }
      balanceAfter = updated.stockQty;
    }

    const [movement] = await executor
      .insert(productMovements)
      .values({
        productId: product.id,
        productName: product.name,
        type: change.type,
        quantity: change.quantity,
        balanceAfter,
        orderId: change.order?.id,
        orderNumber: change.order?.number,
        note: change.note ?? '',
        ...by(actor),
      })
      .returning();
    return movement!;
  }

  /** A stock count: the difference from the recorded balance becomes the movement. */
  async setStock(productId: string, counted: number, note: string, actor: Actor, executor: Executor) {
    const [product] = await executor.select().from(products).where(eq(products.id, productId)).for('update');
    if (!product) throw new NotFoundException('الصنف غير موجود');
    if (!product.trackStock) throw new UnprocessableEntityException('فعّل تتبع الكمية لهذا الصنف أولًا');
    return this.moveStock({ productId, type: 'adjustment', quantity: counted - product.stockQty, note }, actor, executor);
  }

  async orderStatusChanged(
    orderId: string,
    from: OrderStatus | null,
    to: OrderStatus,
    actor: Actor,
    note = '',
    executor: Executor = this.db,
  ): Promise<void> {
    const summary = from ? `من «${STATUS_LABELS[from]}» إلى «${STATUS_LABELS[to]}»` : 'سُجّل الطلب من الموقع';
    await executor
      .insert(orderMovements)
      .values({ orderId, type: 'status', fromStatus: from, toStatus: to, summary, note, ...by(actor) });
  }

  async orderNoted(
    orderId: string,
    type: Exclude<OrderMovementType, 'status'>,
    summary: string,
    actor: Actor,
    note = '',
    executor: Executor = this.db,
  ): Promise<void> {
    await executor.insert(orderMovements).values({ orderId, type, summary, note, ...by(actor) });
  }

  async staffDid(area: string, summary: string, actor: Actor, executor: Executor = this.db): Promise<void> {
    await executor.insert(activityLog).values({ area, summary, actorId: actor.id, actorName: actor.name });
  }
}

function by(actor: Actor) {
  return { actorKind: actor.kind, actorId: actor.id, actorName: actor.name };
}
