import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, isNull, lt, or, type SQL } from 'drizzle-orm';
import { SYSTEM_ACTOR, type Actor } from '../../common/actor.js';
import type { Page } from '../../common/fields.js';
import { formatMoney, roundMoney } from '../../common/money.js';
import { InjectDb, type Database, type Transaction } from '../../database/database.module.js';
import { orderItems, orderMovements, orders } from '../../database/schema/index.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { Ledger } from '../movements/ledger.js';
import { OffersService } from '../offers/offers.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { canMove, isCommitted, nextStatuses, previousStatus, STATUS_LABELS, type OrderStatus } from './domain/order-status.js';
import { whatsappLink } from './domain/whatsapp-message.js';
import { withinDays } from '../../common/time.js';
import type { OrderQuery, PaymentInput, PricingUpdate, StatusInput } from './orders.schema.js';

type Order = typeof orders.$inferSelect;
type OrderItem = typeof orderItems.$inferSelect;

/** An order as the list shows it: enough of its items to know what to cook. */
type OrderRow = Order & Steps & { items: Pick<OrderItem, 'id' | 'name' | 'quantity' | 'kind' | 'note'>[]; customerWhatsappUrl: string };

interface Steps {
  nextStatuses: OrderStatus[];
  previousStatus: OrderStatus | null;
}

const stepsOf = ({ status, type }: Order): Steps => ({ nextStatuses: nextStatuses(status, type), previousStatus: previousStatus(status, type) });

const OPEN_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'];

const PAYMENT_LABELS: Record<Order['paymentStatus'], string> = {
  unpaid: 'غير مدفوع',
  partial: 'مدفوع جزئيًا',
  paid: 'مدفوع',
  refunded: 'مُعاد',
};

/** What the WhatsApp button offers to send the customer at each step. */
const CUSTOMER_MESSAGES: Record<OrderStatus, string> = {
  pending: 'وصلنا طلبك ونريد تأكيده معك',
  confirmed: 'تم تأكيد طلبك',
  preparing: 'طلبك الآن قيد التحضير',
  ready: 'طلبك جاهز',
  out_for_delivery: 'طلبك في الطريق إليك',
  completed: 'شكرًا لطلبك، ونتمنى أن يكون أعجبك',
  cancelled: 'تم إلغاء طلبك',
  abandoned: 'لاحظنا أن طلبك لم يكتمل، هل ما زلت ترغب به؟',
};

/** The restaurant's side of an order. */
@Injectable()
export class OrdersService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly ledger: Ledger,
    private readonly offers: OffersService,
    private readonly settings: SettingsService,
    private readonly catalog: CatalogService,
  ) {}

  async list(query: OrderQuery): Promise<Page<OrderRow>> {
    const { timeZone, name } = await this.settings.get('general');
    const where = and(
      query.status === 'open' ? inArray(orders.status, OPEN_STATUSES) : query.status ? eq(orders.status, query.status) : undefined,
      query.type ? eq(orders.type, query.type) : undefined,
      query.payment ? eq(orders.paymentStatus, query.payment) : undefined,
      withinDays(orders.createdAt, query.from, query.to, timeZone),
      query.q ? matches(query.q) : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db.query.orders.findMany({
        where,
        with: { items: { columns: { id: true, name: true, quantity: true, kind: true, note: true }, orderBy: asc(orderItems.sortOrder) } },
        orderBy: desc(orders.createdAt),
        limit: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
      }),
      this.db.select({ total: count() }).from(orders).where(where),
    ]);
    return {
      rows: rows.map((order) => ({ ...order, ...stepsOf(order), customerWhatsappUrl: messageToCustomer(order, name) })),
      total: found?.total ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** How many orders wait in each status, for the tabs above the list. */
  async statusCounts(): Promise<Record<OrderStatus, number>> {
    const rows = await this.db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status);
    const counts = Object.fromEntries(Object.keys(STATUS_LABELS).map((status) => [status, 0])) as Record<OrderStatus, number>;
    for (const row of rows) counts[row.status] = row.total;
    return counts;
  }

  async get(id: string) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: { items: { orderBy: asc(orderItems.sortOrder) } },
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    const [movements, { name }] = await Promise.all([
      this.db.select().from(orderMovements).where(eq(orderMovements.orderId, id)).orderBy(asc(orderMovements.createdAt)),
      this.settings.get('general'),
    ]);
    return {
      ...order,
      movements,
      ...stepsOf(order),
      customerWhatsappUrl: messageToCustomer(order, name),
    };
  }

  async changeStatus(id: string, { status: to, note }: StatusInput, actor: Actor) {
    await this.db.transaction(async (tx) => {
      const order = await this.lock(tx, id);
      if (!canMove(order.status, to, order.type)) {
        throw new ConflictException(`لا يمكن نقل الطلب من «${STATUS_LABELS[order.status]}» إلى «${STATUS_LABELS[to]}»`);
      }
      await this.applyCommitment(tx, order, to, actor);
      await tx
        .update(orders)
        .set({
          status: to,
          confirmedAt: isCommitted(to) ? (order.confirmedAt ?? new Date()) : null,
          completedAt: to === 'completed' ? new Date() : null,
        })
        .where(eq(orders.id, id));
      await this.ledger.orderStatusChanged(id, order.status, to, actor, note, tx);
    });
    return this.get(id);
  }

  async updatePricing(id: string, input: PricingUpdate, actor: Actor) {
    const { currency } = await this.settings.get('general');
    await this.db.transaction(async (tx) => {
      const order = await this.lock(tx, id);
      if (order.status === 'cancelled' || order.status === 'abandoned') {
        throw new ConflictException('لا يمكن تعديل سعر طلب ملغي أو لم يكتمل');
      }
      const { deliveryFee = order.deliveryFee, adjustment = order.adjustment, adjustmentNote = order.adjustmentNote } = input;
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      const prices = new Map(input.customPrices.map((entry) => [entry.itemId, entry.unitPrice]));
      for (const item of items) {
        if (item.kind !== 'custom' || !prices.has(item.id)) continue;
        item.unitPrice = prices.get(item.id) ?? null;
        await tx.update(orderItems).set({ unitPrice: item.unitPrice }).where(eq(orderItems.id, item.id));
      }

      // A fee agreed by hand replaces both the usual fee and the offer that covered it.
      const isFeeChanged = deliveryFee !== order.deliveryFee;
      const deliveryDiscount = isFeeChanged ? 0 : order.deliveryDiscount;
      const droppedOffers = isFeeChanged ? order.appliedOffers.filter((offer) => offer.isOnDelivery) : [];
      if (isCommitted(order.status)) await this.offers.countUse(droppedOffers.map(({ id: offerId }) => offerId), -1, tx);
      const subtotal = roundMoney(items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.quantity, 0), currency.decimals);
      const total = roundMoney(
        subtotal - order.itemDiscount - order.orderDiscount + deliveryFee - deliveryDiscount + adjustment,
        currency.decimals,
      );
      if (total < 0) throw new UnprocessableEntityException('الخصم أكبر من قيمة الطلب');

      await tx
        .update(orders)
        .set({
          subtotal,
          deliveryFee,
          deliveryDiscount,
          appliedOffers: order.appliedOffers.filter((offer) => !droppedOffers.includes(offer)),
          adjustment,
          adjustmentNote,
          total,
          hasUnpricedItems: items.some((item) => item.unitPrice === null),
        })
        .where(eq(orders.id, id));
      const summary = `الإجمالي من ${formatMoney(order.total, currency)} إلى ${formatMoney(total, currency)}`;
      await this.ledger.orderNoted(id, 'pricing', summary, actor, adjustmentNote, tx);
    });
    return this.get(id);
  }

  async recordPayment(id: string, input: PaymentInput, actor: Actor) {
    const { currency } = await this.settings.get('general');
    await this.db.transaction(async (tx) => {
      const order = await this.lock(tx, id);
      const paidAmount = input.status === 'paid' ? input.paidAmount || order.total : input.status === 'partial' ? input.paidAmount : 0;
      if (input.status === 'partial' && paidAmount <= 0) throw new UnprocessableEntityException('اكتب المبلغ المدفوع');
      await tx
        .update(orders)
        .set({ paymentStatus: input.status, paymentMethod: input.method, paidAmount })
        .where(eq(orders.id, id));
      const details = [PAYMENT_LABELS[input.status], paidAmount > 0 ? formatMoney(paidAmount, currency) : '', input.method].filter(Boolean);
      await this.ledger.orderNoted(id, 'payment', details.join('، '), actor, input.note, tx);
    });
    return this.get(id);
  }

  async addNote(id: string, note: string, actor: Actor) {
    const [order] = await this.db.select({ id: orders.id }).from(orders).where(eq(orders.id, id));
    if (!order) throw new NotFoundException('الطلب غير موجود');
    await this.ledger.orderNoted(id, 'note', 'ملاحظة داخلية', actor, note);
    return this.get(id);
  }

  /** Dishes customers described themselves, newest first. */
  async customRequests(onlyUnpriced: boolean) {
    const rows = await this.db
      .select({ item: orderItems, order: orders })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(
        and(
          eq(orderItems.kind, 'custom'),
          onlyUnpriced ? and(isNull(orderItems.unitPrice), inArray(orders.status, OPEN_STATUSES)) : undefined,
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
  async addRequestToMenu(itemId: string, categoryId: string, actor: Actor) {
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

  /**
   * Orders that were saved but never agreed on WhatsApp stop counting as waiting. The time runs from
   * the last change, so an old order that staff bring back to life gets its full chance again.
   */
  async abandonStale(): Promise<number> {
    const { abandonAfterHours } = await this.settings.get('ordering');
    const cutoff = new Date(Date.now() - abandonAfterHours * 60 * 60 * 1000);
    return this.db.transaction(async (tx) => {
      const stale = await tx
        .update(orders)
        .set({ status: 'abandoned' })
        .where(and(eq(orders.status, 'pending'), lt(orders.updatedAt, cutoff)))
        .returning({ id: orders.id });
      for (const { id } of stale) {
        await this.ledger.orderStatusChanged(id, 'pending', 'abandoned', SYSTEM_ACTOR, `مرت ${abandonAfterHours} ساعة دون تأكيد`, tx);
      }
      return stale.length;
    });
  }

  /** Confirming takes items from stock and uses up the offers; cancelling a confirmed order gives both back. */
  private async applyCommitment(tx: Transaction, order: Order, to: OrderStatus, actor: Actor): Promise<void> {
    const wasCommitted = isCommitted(order.status);
    const willBeCommitted = isCommitted(to);
    if (wasCommitted === willBeCommitted) return;

    const items = await tx
      .select()
      .from(orderItems)
      .where(and(eq(orderItems.orderId, order.id), eq(orderItems.kind, 'product')))
      .orderBy(asc(orderItems.productId));
    const direction = willBeCommitted ? -1 : 1;
    for (const { productId, quantity } of mergeQuantities(items)) {
      await this.ledger.moveStock(
        {
          productId,
          type: willBeCommitted ? 'sale' : 'sale_return',
          quantity: direction * quantity,
          order: { id: order.id, number: order.number },
        },
        actor,
        tx,
      );
    }
    await this.offers.countUse(order.appliedOffers.map((offer) => offer.id), willBeCommitted ? 1 : -1, tx);
  }

  private async lock(tx: Transaction, id: string): Promise<Order> {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for('update');
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }
}

/** Opens a chat with the customer, already saying what the order's status calls for. */
function messageToCustomer({ customerName, customerPhone, status, number }: Order, restaurant: string): string {
  return whatsappLink(customerPhone, `مرحبًا ${customerName}، معك مطعم ${restaurant}.\n${CUSTOMER_MESSAGES[status]}.\nرقم الطلب: ${number}`);
}

function mergeQuantities(items: OrderItem[]): { productId: string; quantity: number }[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    if (item.productId) totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
  }
  return [...totals].map(([productId, quantity]) => ({ productId, quantity }));
}

function matches(term: string): SQL | undefined {
  const digits = term.replace(/\D/g, '');
  return or(
    ilike(orders.customerName, `%${term}%`),
    digits.length >= 3 ? ilike(orders.customerPhone, `%${digits}%`) : undefined,
    digits && digits.length <= 9 ? eq(orders.number, Number(digits)) : undefined,
  );
}

