import { Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { Actor } from '../../common/actor.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { orderItems, orders } from '../../database/schema/index.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { OPEN_STATUSES } from './domain/order-status.js';

/** Dishes customers described themselves, gathered from all orders. */
@Injectable()
export class CustomRequestsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly catalog: CatalogService,
  ) {}

  /** Newest first. */
  async list(onlyUnpriced: boolean) {
    const rows = await this.db
      .select({ item: orderItems, order: orders })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(
        and(
          eq(orderItems.kind, 'custom'),
          onlyUnpriced ? and(isNull(orderItems.unitPrice), inArray(orders.status, [...OPEN_STATUSES])) : undefined,
        ),
      )
      .orderBy(desc(orders.createdAt))
      .limit(200);
    return rows.map(({ item, order }) => ({
      ...item,
      order: {
        id: order.id, number: order.number, status: order.status, customerName: order.customerName,
        customerPhone: order.customerPhone, scheduledFor: order.scheduledFor, createdAt: order.createdAt,
      },
    }));
  }

  /** A request worth repeating becomes a hidden menu item, ready to be completed and published. */
  async addToMenu(itemId: string, categoryId: string, actor: Actor) {
    const [item] = await this.db.select().from(orderItems).where(and(eq(orderItems.id, itemId), eq(orderItems.kind, 'custom')));
    if (!item?.custom) throw new NotFoundException('الطلب الخاص غير موجود');
    return this.catalog.createProduct(
      {
        categoryId,
        name: item.name,
        summary: '',
        description: item.custom.details,
        price: item.unitPrice ?? 0,
        images: item.custom.image ? [item.custom.image] : [],
        ingredients: item.custom.ingredients,
        prepMinutes: null,
        leadHours: 0,
        serves: Math.min(200, item.custom.servings),
        spiceLevel: 0,
        isPublished: false,
        isFeatured: false,
        availability: 'available',
        trackStock: false,
        lowStockAt: 5,
        optionGroups: [],
        openingStock: 0,
      },
      actor,
    );
  }
}
