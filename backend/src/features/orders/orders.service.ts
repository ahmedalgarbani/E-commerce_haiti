import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, lt, or, type SQL } from 'drizzle-orm';
import { SYSTEM_ACTOR, type Actor } from '../../common/actor.js';
import type { Page } from '../../common/fields.js';
import { formatMoney, type Currency } from '../../common/money.js';
import { withinDays } from '../../common/time.js';
import { InjectDb, type Database, type Executor, type Transaction } from '../../database/database.module.js';
import { orderItems, orderMovements, orders, products } from '../../database/schema/index.js';
import { Ledger } from '../movements/ledger.js';
import { OffersService } from '../offers/offers.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { canMove, isCommitted, nextStatuses, OPEN_STATUSES, previousStatus, STATUS_LABELS, type OrderStatus } from './domain/order-status.js';
import { reviseOrder, type Bill, type SavedLine } from './domain/revision.js';
import { customerWhatsappLink } from './domain/whatsapp-message.js';
import type { OrderQuery, PaymentInput, PricingUpdate, StatusInput } from './orders.schema.js';
import { trackingUrl } from './tracking-url.js';

type Order = typeof orders.$inferSelect;
type OrderItem = typeof orderItems.$inferSelect;

/** An order as the list shows it: enough of its items to know what to cook. */
type OrderRow = Order & Steps & { items: Pick<OrderItem, 'id' | 'name' | 'quantity' | 'kind' | 'note'>[]; customerWhatsappUrl: string };

interface Steps {
  nextStatuses: OrderStatus[];
  previousStatus: OrderStatus | null;
}

const stepsOf = ({ status, type }: Order): Steps => ({ nextStatuses: nextStatuses(status, type), previousStatus: previousStatus(status, type) });

/** What a confirmed order keeps for itself: items out of stock and uses of its offers. */
interface Held {
  lines: { productId: string | null; quantity: number }[];
  offers: { id: string }[];
}

const NOTHING: Held = { lines: [], offers: [] };

const PAYMENT_LABELS: Record<Order['paymentStatus'], string> = {
  unpaid: 'غير مدفوع',
  partial: 'مدفوع جزئيًا',
  paid: 'مدفوع',
  refunded: 'مُعاد',
};

/** The restaurant's side of an order. */
@Injectable()
export class OrdersService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly ledger: Ledger,
    private readonly offers: OffersService,
    private readonly settings: SettingsService,
  ) {}

  async list(query: OrderQuery): Promise<Page<OrderRow>> {
    const general = await this.settings.get('general');
    const where = and(
      query.status === 'open' ? inArray(orders.status, [...OPEN_STATUSES]) : query.status ? eq(orders.status, query.status) : undefined,
      query.type ? eq(orders.type, query.type) : undefined,
      query.payment ? eq(orders.paymentStatus, query.payment) : undefined,
      withinDays(orders.createdAt, query.from, query.to, general.timeZone),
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
      rows: rows.map((order) => ({ ...order, ...stepsOf(order), customerWhatsappUrl: messageToCustomer(order, general) })),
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
    const [movements, general] = await Promise.all([
      this.db.select().from(orderMovements).where(eq(orderMovements.orderId, id)).orderBy(asc(orderMovements.createdAt)),
      this.settings.get('general'),
    ]);
    return {
      ...order,
      movements,
      ...stepsOf(order),
      customerWhatsappUrl: messageToCustomer(order, general),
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

  /** The bill an agreement would lead to, for staff to see before they save it. */
  async previewPricing(id: string, input: PricingUpdate): Promise<Bill> {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, id));
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return (await this.revise(order, input, this.db)).bill;
  }

  /** Writes down what was agreed in the chat: quantities, the price of a custom dish, the delivery fee and any difference. */
  async updatePricing(id: string, input: PricingUpdate, actor: Actor) {
    const { currency } = await this.settings.get('general');
    await this.db.transaction(async (tx) => {
      const order = await this.lock(tx, id);
      if (order.status === 'cancelled' || order.status === 'abandoned') {
        throw new ConflictException('لا يمكن تعديل طلب ملغي أو لم يكتمل');
      }
      const { before, after, bill } = await this.revise(order, input, tx);
      if (after.length === 0) throw new UnprocessableEntityException('أبقِ صنفًا واحدًا على الأقل، أو ألغِ الطلب');
      if (bill.total < 0) throw new UnprocessableEntityException('الخصم أكبر من قيمة الطلب');

      const dropped = before.filter(({ id: itemId }) => !after.some((line) => line.id === itemId));
      if (dropped.length > 0) await tx.delete(orderItems).where(inArray(orderItems.id, dropped.map((line) => line.id)));
      for (const { id: itemId, unitPrice, quantity, discount } of after) {
        await tx.update(orderItems).set({ unitPrice, quantity, discount }).where(eq(orderItems.id, itemId));
      }
      if (isCommitted(order.status)) {
        await this.hold(tx, order, { lines: before, offers: order.appliedOffers }, { lines: after, offers: bill.appliedOffers }, actor);
      }

      const { adjustmentNote = order.adjustmentNote } = input;
      await tx.update(orders).set({ ...bill, adjustmentNote }).where(eq(orders.id, id));
      const summary = [...describeQuantities(before, after), `الإجمالي من ${formatMoney(order.total, currency)} إلى ${formatMoney(bill.total, currency)}`];
      await this.ledger.orderNoted(id, 'pricing', summary.join('، '), actor, adjustmentNote, tx);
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
    const held: Held = { lines: await this.linesOf(order.id, tx), offers: order.appliedOffers };
    await this.hold(tx, order, wasCommitted ? held : NOTHING, willBeCommitted ? held : NOTHING, actor);
  }

  /** Moves the difference between what an order held and what it will hold, in or out. */
  private async hold(tx: Transaction, { id, number }: Order, from: Held, to: Held, actor: Actor): Promise<void> {
    const held = totalsOf(from.lines);
    const wanted = totalsOf(to.lines);
    // Always in the same order, so two orders sharing items can never wait for each other.
    for (const productId of [...new Set([...held.keys(), ...wanted.keys()])].toSorted()) {
      const more = (wanted.get(productId) ?? 0) - (held.get(productId) ?? 0);
      if (more === 0) continue;
      await this.ledger.moveStock({ productId, type: more > 0 ? 'sale' : 'sale_return', quantity: -more, order: { id, number } }, actor, tx);
    }
    await this.offers.countUse(missingFrom(from.offers, to.offers), 1, tx);
    await this.offers.countUse(missingFrom(to.offers, from.offers), -1, tx);
  }

  private async revise(order: Order, input: PricingUpdate, executor: Executor) {
    const { currency } = await this.settings.get('general');
    const before = await this.linesOf(order.id, executor);
    const offers = await this.offers.openTo(order, executor);
    const { lines: after, bill } = reviseOrder(order, before, input, offers, currency.decimals);
    return { before, after, bill };
  }

  private async linesOf(orderId: string, executor: Executor): Promise<SavedLine[]> {
    return executor
      .select({
        id: orderItems.id,
        kind: orderItems.kind,
        name: orderItems.name,
        productId: orderItems.productId,
        categoryId: products.categoryId,
        unitPrice: orderItems.unitPrice,
        quantity: orderItems.quantity,
        discount: orderItems.discount,
      })
      .from(orderItems)
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, orderId))
      .orderBy(asc(orderItems.sortOrder));
  }

  private async lock(tx: Transaction, id: string): Promise<Order> {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for('update');
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }
}

function messageToCustomer(order: Order, { name, currency }: { name: string; currency: Currency }): string {
  return customerWhatsappLink({ ...order, restaurant: name, orderNumber: order.number, currency, trackingUrl: trackingUrl(order.trackingToken) });
}

/** «سلتة من 2 إلى 3» for every line whose quantity changed, and what was taken off. */
function describeQuantities(before: SavedLine[], after: SavedLine[]): string[] {
  return before.flatMap(({ id, name, quantity }) => {
    const now = after.find((line) => line.id === id)?.quantity;
    if (now === undefined) return [`حُذف ${name}`];
    return now === quantity ? [] : [`${name} من ${quantity} إلى ${now}`];
  });
}

function totalsOf(lines: Held['lines']): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { productId, quantity } of lines) {
    if (productId) totals.set(productId, (totals.get(productId) ?? 0) + quantity);
  }
  return totals;
}

/** Ids found in `list` but not in `other`. */
const missingFrom = (other: { id: string }[], list: { id: string }[]) => list.filter(({ id }) => !other.some((one) => one.id === id)).map(({ id }) => id);

function matches(term: string): SQL | undefined {
  const digits = term.replace(/\D/g, '');
  return or(
    ilike(orders.customerName, `%${term}%`),
    digits.length >= 3 ? ilike(orders.customerPhone, `%${digits}%`) : undefined,
    digits && digits.length <= 9 ? eq(orders.number, Number(digits)) : undefined,
  );
}

