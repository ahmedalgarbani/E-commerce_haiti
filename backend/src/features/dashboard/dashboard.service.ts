import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, lte, sql } from 'drizzle-orm';
import { addDays, dayAfter, dayStart, localDay } from '../../common/time.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { eventBookings, orderItems, orders, products, reviews } from '../../database/schema/index.js';
import type { Permission } from '../auth/permissions.js';
import { SettingsService } from '../settings/settings.service.js';

const ACTIVE = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'] as const;
const WON = ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'] as const;
const LOST = ['cancelled', 'abandoned'] as const;

interface Figures {
  registered: number;
  completed: number;
  lost: number;
  agreed: number;
  revenue: number;
  lostValue: number;
}

/** Numbers for the first admin screen, always counted in the restaurant's own days. */
@Injectable()
export class DashboardService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
  ) {}

  async overview(days: number) {
    const { general, contact } = await this.settings.all();
    const { timeZone } = general;
    const today = localDay(new Date(), timeZone);
    const from = addDays(today, 1 - days);
    const previousFrom = addDays(from, -days);
    const previousTo = addDays(from, -1);

    const [current, previous, daily, hours, topItems, types, waiting, lowStock, latest] = await Promise.all([
      this.figures(from, today, timeZone),
      this.figures(previousFrom, previousTo, timeZone),
      this.daily(from, today, timeZone),
      this.byHour(from, today, timeZone),
      this.topItems(from, today, timeZone),
      this.byType(from, today, timeZone),
      this.waiting(),
      this.lowStock(),
      this.latestOrders(),
    ]);
    return {
      range: { from, to: today, days },
      current,
      previous,
      daily,
      hours,
      topItems,
      types,
      waiting,
      lowStock,
      latest,
      /** Without this number customers have nowhere to be sent. */
      isWhatsappMissing: !contact.whatsapp,
    };
  }

  /** A few numbers every admin screen keeps an eye on. Nobody gets one their role may not see. */
  async pulse(permissions: readonly Permission[]) {
    const sees = (permission: Permission) => permissions.includes(permission);
    const [waiting, newest] = await Promise.all([this.waiting(), sees('orders.view') ? this.newestOrder() : null]);
    return {
      newest,
      pending: sees('orders.view') ? waiting.pending : 0,
      unpriced: sees('orders.view') ? waiting.unpriced : 0,
      reviews: sees('reviews.manage') ? waiting.reviews : 0,
      bookings: sees('events.manage') ? waiting.bookings : 0,
    };
  }

  private async newestOrder() {
    const [order] = await this.db
      .select({ id: orders.id, number: orders.number, customerName: orders.customerName })
      .from(orders)
      .orderBy(desc(orders.number))
      .limit(1);
    return order ?? null;
  }

  private inRange = (from: string, to: string, timeZone: string) =>
    and(gte(orders.createdAt, dayStart(from, timeZone)), lt(orders.createdAt, dayAfter(to, timeZone)));

  private async figures(from: string, to: string, timeZone: string): Promise<Figures> {
    const [row] = await this.db
      .select({
        registered: count(),
        completed: sql<number>`count(*) filter (where ${eq(orders.status, 'completed')})::int`,
        lost: sql<number>`count(*) filter (where ${inArray(orders.status, [...LOST])})::int`,
        agreed: sql<number>`count(*) filter (where ${inArray(orders.status, [...WON])})::int`,
        revenue: sql<number>`coalesce(sum(${orders.total}) filter (where ${eq(orders.status, 'completed')}), 0)::float8`,
        lostValue: sql<number>`coalesce(sum(${orders.total}) filter (where ${inArray(orders.status, [...LOST])}), 0)::float8`,
      })
      .from(orders)
      .where(this.inRange(from, to, timeZone));
    return row!;
  }

  private async daily(from: string, to: string, timeZone: string) {
    const { rows } = await this.db.execute<{ day: string; registered: number; completed: number; lost: number; revenue: number }>(sql`
      select to_char(d.day, 'YYYY-MM-DD') as day,
             count(o.id)::int as registered,
             (count(o.id) filter (where o.status = 'completed'))::int as completed,
             (count(o.id) filter (where o.status in ('cancelled', 'abandoned')))::int as lost,
             coalesce(sum(o.total) filter (where o.status = 'completed'), 0)::float8 as revenue
      from generate_series(${from}::date, ${to}::date, interval '1 day') as d(day)
      left join orders o
        on o.created_at >= (d.day::timestamp at time zone ${timeZone})
       and o.created_at < ((d.day + interval '1 day')::timestamp at time zone ${timeZone})
      group by d.day
      order by d.day
    `);
    return rows;
  }

  private async byHour(from: string, to: string, timeZone: string) {
    const hour = sql<number>`extract(hour from ${orders.createdAt} at time zone ${sql.raw(`'${timeZone.replace(/'/g, '')}'`)})::int`;
    const rows = await this.db
      .select({ hour, total: count() })
      .from(orders)
      .where(this.inRange(from, to, timeZone))
      .groupBy(hour);
    const totals = new Map(rows.map((row) => [row.hour, row.total]));
    return Array.from({ length: 24 }, (_, index) => ({ hour: index, total: totals.get(index) ?? 0 }));
  }

  private topItems(from: string, to: string, timeZone: string) {
    return this.db
      .select({
        name: orderItems.name,
        quantity: sql<number>`sum(${orderItems.quantity})::int`,
        revenue: sql<number>`sum(${orderItems.unitPrice} * ${orderItems.quantity} - ${orderItems.discount})::float8`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(this.inRange(from, to, timeZone), eq(orderItems.kind, 'product'), inArray(orders.status, [...WON])))
      .groupBy(orderItems.name)
      .orderBy(desc(sql`sum(${orderItems.quantity})`))
      .limit(7);
  }

  private byType(from: string, to: string, timeZone: string) {
    return this.db
      .select({ type: orders.type, total: count() })
      .from(orders)
      .where(this.inRange(from, to, timeZone))
      .groupBy(orders.type)
      .orderBy(desc(count()));
  }

  /** Things only a person can move forward. */
  private async waiting() {
    const one = async (query: Promise<{ total: number }[]>) => (await query)[0]?.total ?? 0;
    const [pending, neverOpened, active, unpriced, pendingReviews, bookings] = await Promise.all([
      one(this.db.select({ total: count() }).from(orders).where(eq(orders.status, 'pending'))),
      one(this.db.select({ total: count() }).from(orders).where(and(eq(orders.status, 'pending'), isNull(orders.whatsappOpenedAt)))),
      one(this.db.select({ total: count() }).from(orders).where(inArray(orders.status, ['confirmed', 'preparing', 'ready', 'out_for_delivery']))),
      one(
        this.db
          .select({ total: count() })
          .from(orderItems)
          .innerJoin(orders, eq(orders.id, orderItems.orderId))
          .where(and(eq(orderItems.kind, 'custom'), isNull(orderItems.unitPrice), inArray(orders.status, [...ACTIVE]))),
      ),
      one(this.db.select({ total: count() }).from(reviews).where(eq(reviews.status, 'pending'))),
      one(this.db.select({ total: count() }).from(eventBookings).where(eq(eventBookings.status, 'pending'))),
    ]);
    return { pending, neverOpened, active, unpriced, reviews: pendingReviews, bookings };
  }

  private lowStock() {
    return this.db
      .select({ id: products.id, name: products.name, stockQty: products.stockQty, lowStockAt: products.lowStockAt })
      .from(products)
      .where(and(eq(products.trackStock, true), lte(products.stockQty, products.lowStockAt)))
      .orderBy(asc(products.stockQty))
      .limit(8);
  }

  private latestOrders() {
    return this.db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        type: orders.type,
        customerName: orders.customerName,
        total: orders.total,
        hasUnpricedItems: orders.hasUnpricedItems,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(6);
  }
}
