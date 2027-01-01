/**
 * Two months of made-up orders, to try the dashboard and the movement tables before opening day.
 *
 *   npm run seed:demo               adds them
 *   npm run seed:demo -- --remove   takes every one of them out again
 */
import { and, asc, avg, count, eq, gte, inArray, isNotNull, like, sql } from 'drizzle-orm';
import { randomBytes, randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { addDays, localDay } from '../../common/time.js';
import { env } from '../../config/env.js';
import { hashPassword } from '../../features/auth/passwords.js';
import { isCommitted, STATUS_LABELS, type OrderStatus } from '../../features/orders/domain/order-status.js';
import { SettingsService } from '../../features/settings/settings.service.js';
import { migrateDatabase, openDatabase, type Transaction } from '../database.module.js';
import {
  deliveryZones, eventBookings, events, optionGroups, orderItems, orderMovements, orders, productMovements, products, reviews, users,
} from '../schema/index.js';
import {
  ADDRESSES, CUSTOM_DISHES, DEMO_PHONES, fateOf, OPINIONS, ORDER_TYPES, pathTo, PAYMENT_METHODS, PEOPLE, RIGHT_NOW, storyteller, timesOfDay,
} from './demo-orders.js';

const DAYS = 60;
const MINUTE = 60_000;
/** Every demo order, customer and delivery of stock carries one of these, so it can be found and removed. */
const DEMO_KEY = 'de300000-0000-4000-8000-';
const DEMO_EMAIL = 'demo-customer-';
const DEMO_NOTE = 'إنتاج اليوم (بيانات تجريبية)';

type NewOrder = typeof orders.$inferInsert & { requestKey: string };
type NewItem = Omit<typeof orderItems.$inferInsert, 'orderId'>;
interface Draft {
  order: NewOrder;
  items: NewItem[];
  steps: { status: OrderStatus; at: Date }[];
}

const pool = new Pool({ connectionString: env.DATABASE_URL, max: 2 });
const db = openDatabase(pool);

try {
  await migrateDatabase(pool);
  await db.transaction(process.argv.includes('--remove') ? remove : add);
} finally {
  await pool.end();
}

async function add(tx: Transaction): Promise<void> {
  const [existing] = await tx.select({ total: count() }).from(orders).where(isDemo());
  if (existing!.total > 0) return console.log('The demo orders are already here. Remove them with: npm run seed:demo -- --remove');

  const { timeZone } = await new SettingsService(db).get('general');
  const menu = await tx.query.products.findMany({
    where: eq(products.isPublished, true),
    with: { optionGroups: { orderBy: asc(optionGroups.sortOrder), with: { choices: true } } },
  });
  if (menu.length === 0) return console.log('The menu is empty. Add a few dishes first.');
  const zones = await tx.select().from(deliveryZones).where(eq(deliveryZones.isActive, true));

  const drafts = draftOrders(menu, zones, timeZone);
  const saved = await saveOrders(tx, drafts);
  await saveStock(tx, menu, saved);
  await addOpinions(tx, menu);
  await addBookings(tx);
  console.log(`${saved.length} demo orders added`);
}

type Menu = (typeof products.$inferSelect & {
  optionGroups: { name: string; isRequired: boolean; choices: { name: string; priceDelta: number; isDefault: boolean }[] }[];
})[];

function draftOrders(menu: Menu, zones: (typeof deliveryZones.$inferSelect)[], timeZone: string): Draft[] {
  const tell = storyteller(20_260);
  const now = new Date();
  const today = localDay(now, timeZone);
  // What the restaurant puts forward sells most; banquet dishes are ordered now and then.
  const popularity = menu.map((item) => [item, item.leadHours > 0 ? 0.35 : item.isFeatured ? 5 : 2] as const);

  const pastDays = Array.from({ length: DAYS }, (_, i) => addDays(today, i + 1 - DAYS)).flatMap((day, index) => {
    const midnight = startOfDay(day, timeZone);
    return timesOfDay(new Date(`${day}T00:00:00Z`).getUTCDay(), 0.75 + (index / DAYS) * 0.45, tell).map(
      (minutes) => new Date(midnight.getTime() + minutes * MINUTE),
    );
  });
  const recent = RIGHT_NOW.map((age) => new Date(now.getTime() - age * MINUTE));
  const settled = pastDays.filter((createdAt) => createdAt < recent.at(-1)!);
  return [...settled, ...recent].map((createdAt) => draftOrder(createdAt, now));

  function draftOrder(createdAt: Date, now: Date): Draft {
    const person = tell.pick(PEOPLE.map((entry, place) => [entry, 1 / (place + 4)] as const));
    const type = zones.length > 0 ? tell.pick(ORDER_TYPES) : 'pickup';
    const zone = type === 'delivery' ? tell.pick(zones.map((entry) => [entry, 1] as const)) : null;
    const status = fateOf((now.getTime() - createdAt.getTime()) / MINUTE, type, tell);
    const items = draftItems(popularity, isCommitted(status), tell);
    const subtotal = items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.quantity, 0);
    const adjustment = status === 'completed' && subtotal > 8000 && tell.happens(0.08) ? -500 : 0;
    const total = subtotal + (zone?.fee ?? 0) + adjustment;
    const steps = pathTo(status, type, tell).map((step) => ({
      status: step.status,
      at: new Date(Math.min(createdAt.getTime() + step.after * MINUTE, now.getTime())),
    }));
    const hasOpenedWhatsapp = isCommitted(status) || tell.happens(0.45);
    return {
      items,
      steps,
      order: {
        requestKey: '',
        trackingToken: randomBytes(12).toString('base64url'),
        type,
        status,
        customerName: person.name,
        customerPhone: person.phone,
        zoneId: zone?.id,
        zoneName: zone?.name,
        addressDetails: zone ? tell.pick(ADDRESSES.map((entry) => [entry, 1] as const)) : '',
        tableNumber: type === 'dine_in' ? String(tell.between(1, 14)) : null,
        subtotal,
        deliveryFee: zone?.fee ?? 0,
        adjustment,
        adjustmentNote: adjustment ? 'اتفقنا عليه في الواتساب' : '',
        total,
        hasUnpricedItems: items.some((item) => item.unitPrice === null),
        ...(status === 'completed' && { paymentStatus: 'paid' as const, paidAmount: total, paymentMethod: tell.pick(PAYMENT_METHODS.map((entry) => [entry, 1] as const)) }),
        whatsappOpenedAt: hasOpenedWhatsapp ? new Date(createdAt.getTime() + 4000) : null,
        confirmedAt: steps.find((step) => step.status === 'confirmed')?.at,
        completedAt: steps.find((step) => step.status === 'completed')?.at,
        createdAt,
      },
    };
  }
}

function draftItems(popularity: (readonly [Menu[number], number])[], isAgreed: boolean, tell: ReturnType<typeof storyteller>): NewItem[] {
  const chosen = new Set(Array.from({ length: tell.between(1, 4) }, () => tell.pick(popularity)));
  const items = [...chosen].map((item, sortOrder): NewItem => {
    const options = item.optionGroups
      .filter((group) => group.isRequired && group.choices.length > 0)
      .map((group) => {
        const choice = tell.happens(0.7) ? (group.choices.find((entry) => entry.isDefault) ?? group.choices[0]!) : tell.pick(group.choices.map((entry) => [entry, 1] as const));
        return { group: group.name, choice: choice.name, priceDelta: choice.priceDelta };
      });
    return {
      kind: 'product',
      productId: item.id,
      name: item.name,
      image: item.images[0] ?? null,
      unitPrice: options.reduce((sum, option) => sum + option.priceDelta, item.price),
      quantity: item.leadHours > 0 ? 1 : tell.pick([[1, 6], [2, 3], [3, 1]]),
      options,
      sortOrder,
    };
  });
  if (!tell.happens(0.06)) return items;
  const dish = tell.pick(CUSTOM_DISHES.map((entry) => [entry, 1] as const));
  const custom: NewItem = {
    kind: 'custom',
    name: dish.name,
    unitPrice: isAgreed ? dish.price : null,
    quantity: 1,
    custom: { ingredients: dish.ingredients, details: dish.details, servings: dish.servings, budget: null, image: null },
    sortOrder: items.length,
  };
  return [...items, custom];
}

type SavedDraft = Draft & { id: string; number: number };

async function saveOrders(tx: Transaction, drafts: Draft[]): Promise<SavedDraft[]> {
  const staff = await tx.select({ id: users.id, name: users.name }).from(users).where(eq(users.kind, 'staff')).limit(1);
  const byStaff = { actorKind: 'staff' as const, actorId: staff[0]?.id, actorName: staff[0]?.name ?? 'المدير' };
  const bySystem = { actorKind: 'system' as const, actorName: 'النظام' };

  const ordered = drafts.toSorted((a, b) => a.order.createdAt!.getTime() - b.order.createdAt!.getTime());
  const saved: SavedDraft[] = [];
  for (const part of slices(ordered, 300)) {
    const rows = await tx
      .insert(orders)
      .values(part.map(({ order }, i) => ({ ...order, requestKey: `${DEMO_KEY}${String(saved.length + i).padStart(12, '0')}` })))
      .returning({ id: orders.id, number: orders.number });
    saved.push(...part.map((draft, i) => ({ ...draft, ...rows[i]! })));
  }
  for (const part of slices(saved, 300)) {
    await tx.insert(orderItems).values(part.flatMap(({ id, items }) => items.map((item) => ({ ...item, orderId: id }))));
    await tx.insert(orderMovements).values(
      part.flatMap(({ id, order, steps }) => {
        const byCustomer = { orderId: id, actorKind: 'customer' as const, actorName: order.customerName };
        let from: OrderStatus = 'pending';
        return [
          { ...byCustomer, type: 'status' as const, toStatus: 'pending' as const, summary: 'سُجّل الطلب من الموقع', createdAt: order.createdAt! },
          ...(order.whatsappOpenedAt ? [{ ...byCustomer, type: 'whatsapp' as const, summary: 'انتقل العميل إلى واتساب', createdAt: order.whatsappOpenedAt }] : []),
          ...steps.map(({ status, at }) => {
            const row = {
              orderId: id, type: 'status' as const, fromStatus: from, toStatus: status, createdAt: at,
              summary: `من «${STATUS_LABELS[from]}» إلى «${STATUS_LABELS[status]}»`,
              ...(status === 'abandoned' ? { ...bySystem, note: 'مرت 24 ساعة دون تأكيد' } : byStaff),
            };
            from = status;
            return row;
          }),
          ...(order.paymentStatus === 'paid'
            ? [{ orderId: id, type: 'payment' as const, summary: `مدفوع، ${order.paymentMethod}`, createdAt: order.completedAt!, ...byStaff }]
            : []),
        ];
      }),
    );
  }
  return saved;
}

/** Sales of agreed orders, and for counted dishes the batches that kept them in stock. */
async function saveStock(tx: Transaction, menu: Menu, saved: SavedDraft[]): Promise<void> {
  const balances = new Map(menu.filter((item) => item.trackStock).map((item) => [item.id, item.stockQty]));
  const rows: (typeof productMovements.$inferInsert)[] = [];
  const bySystem = { actorKind: 'system' as const, actorName: 'النظام' };

  for (const { id, number, order, items, steps } of saved) {
    const at = steps.find((step) => step.status === 'confirmed')?.at;
    if (!at || !isCommitted(order.status!)) continue;
    for (const { productId, name, quantity } of items) {
      if (!productId) continue;
      let balance = balances.get(productId);
      if (balance !== undefined && balance < quantity) {
        const batch = 24;
        balance += batch;
        rows.push({ productId, productName: name, type: 'stock_in', quantity: batch, balanceAfter: balance, note: DEMO_NOTE, createdAt: new Date(at.getTime() - 20 * MINUTE), ...bySystem });
      }
      if (balance !== undefined) balances.set(productId, (balance -= quantity));
      rows.push({ productId, productName: name, type: 'sale', quantity: -quantity, balanceAfter: balance, orderId: id, orderNumber: number, createdAt: at, ...bySystem });
    }
  }
  for (const part of slices(rows, 500)) await tx.insert(productMovements).values(part);
  for (const [productId, stockQty] of balances) await tx.update(products).set({ stockQty }).where(eq(products.id, productId));
}

async function addOpinions(tx: Transaction, menu: Menu): Promise<void> {
  const passwordHash = await hashPassword(randomUUID());
  const writers = await tx
    .insert(users)
    .values(OPINIONS.map((_, i) => ({ kind: 'customer' as const, name: PEOPLE[i]!.name.split(' ')[0]!, email: `${DEMO_EMAIL}${i}@example.com`, passwordHash })))
    .returning({ id: users.id });
  const dishes = menu.filter((item) => item.isFeatured && item.leadHours === 0);
  await tx.insert(reviews).values(
    OPINIONS.flatMap(([rating, comment], i) => {
      const dish = dishes[i % Math.max(1, dishes.length)];
      // The last few wait for staff, so the review screen has something to do.
      const status = i < OPINIONS.length - 3 ? ('published' as const) : ('pending' as const);
      return dish ? [{ productId: dish.id, userId: writers[i]!.id, rating, comment, status, isVerified: i % 2 === 0 }] : [];
    }),
  );
  await refreshRatings(tx);
}

async function addBookings(tx: Transaction): Promise<void> {
  const coming = await tx.select({ id: events.id }).from(events).where(and(gte(events.startsAt, new Date()), eq(events.bookingEnabled, true)));
  const rows = coming.flatMap(({ id }, place) =>
    PEOPLE.slice(place * 4, place * 4 + 4).map((person, i) => ({
      eventId: id, customerName: person.name, customerPhone: person.phone, guests: (i % 3) + 1, status: i < 2 ? ('confirmed' as const) : ('pending' as const),
    })),
  );
  if (rows.length > 0) await tx.insert(eventBookings).values(rows);
}

async function remove(tx: Transaction): Promise<void> {
  const demoOrders = tx.select({ id: orders.id }).from(orders).where(isDemo());
  const demoMovements = sql`(${inArray(productMovements.orderId, demoOrders)} or ${eq(productMovements.note, DEMO_NOTE)})`;
  const moved = await tx
    .select({ productId: productMovements.productId, quantity: sql<number>`sum(${productMovements.quantity})::int` })
    .from(productMovements)
    .where(and(demoMovements, isNotNull(productMovements.balanceAfter), isNotNull(productMovements.productId)))
    .groupBy(productMovements.productId);
  for (const { productId, quantity } of moved) {
    await tx.update(products).set({ stockQty: sql`greatest(0, ${products.stockQty} - ${quantity})` }).where(eq(products.id, productId!));
  }
  await tx.delete(productMovements).where(demoMovements);
  const gone = await tx.delete(orders).where(isDemo()).returning({ id: orders.id });
  await tx.delete(eventBookings).where(like(eventBookings.customerPhone, `${DEMO_PHONES}%`));
  await tx.delete(users).where(like(users.email, `${DEMO_EMAIL}%@example.com`));
  await refreshRatings(tx);
  console.log(`${gone.length} demo orders removed`);
}

async function refreshRatings(tx: Transaction): Promise<void> {
  const rows = await tx
    .select({ id: products.id, average: avg(reviews.rating), total: count(reviews.id) })
    .from(products)
    .leftJoin(reviews, and(eq(reviews.productId, products.id), eq(reviews.status, 'published')))
    .groupBy(products.id);
  for (const { id, average, total } of rows) {
    await tx.update(products).set({ ratingAvg: Number(average ?? 0), ratingCount: total }).where(eq(products.id, id));
  }
}

function isDemo() {
  return sql`${orders.requestKey}::text like ${`${DEMO_KEY}%`}`;
}

function slices<T>(list: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
}

/** Midnight on the restaurant's clock. */
function startOfDay(day: string, timeZone: string): Date {
  const utc = new Date(`${day}T00:00:00Z`);
  const local = new Date(utc.toLocaleString('en-US', { timeZone }));
  const plain = new Date(utc.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(utc.getTime() - (local.getTime() - plain.getTime()));
}
