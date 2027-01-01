import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, isNull, type SQL } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { customerActor } from '../../common/actor.js';
import { formatMoney } from '../../common/money.js';
import { normalizePhone } from '../../common/phone.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { orderItems, orderMovements, orders } from '../../database/schema/index.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { Ledger } from '../movements/ledger.js';
import { openState } from '../settings/domain/opening-hours.js';
import type { Settings } from '../settings/settings.schema.js';
import { SettingsService } from '../settings/settings.service.js';
import { BasketService, type PricedBasket } from './basket.service.js';
import { STATUS_LABELS, TYPE_LABELS, type OrderType } from './domain/order-status.js';
import { orderWhatsappLink } from './domain/whatsapp-message.js';
import type { PlaceOrderInput } from './orders.schema.js';
import { trackingUrl } from './tracking-url.js';

export type StoredOrder = typeof orders.$inferSelect & { items: (typeof orderItems.$inferSelect)[] };

const HOUR = 60 * 60 * 1000;
/** Time a customer may spend on the form without their chosen hour becoming too soon. */
const SCHEDULE_GRACE = 20 * 60 * 1000;
const MAX_DAYS_AHEAD = 60;

const TYPE_SETTING: Record<OrderType, keyof Settings['ordering']> = {
  delivery: 'allowDelivery',
  pickup: 'allowPickup',
  dine_in: 'allowDineIn',
};

/**
 * The customer's side of an order. It is saved first and WhatsApp opens second: the sale is agreed
 * in the chat, but the restaurant knows about the order even if the chat never starts.
 */
@Injectable()
export class CheckoutService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly basket: BasketService,
    private readonly settings: SettingsService,
    private readonly ledger: Ledger,
  ) {}

  async place(input: PlaceOrderInput, user?: SignedInUser) {
    const repeated = await this.findOne(eq(orders.requestKey, input.requestKey));
    if (repeated) return this.receipt(repeated);

    const settings = await this.settings.all();
    const phone = normalizePhone(input.phone, settings.contact.countryCode);
    if (!phone) throw invalid('phone', 'رقم الجوال غير صحيح. مثال: 77xxxxxxx');

    this.checkRestaurantAccepts(input, settings);
    const basket = await this.basket.price(input);
    this.checkBasket(input, basket, settings);

    // A phone with a weak signal can send the same order twice at once. The second gets what the first saved.
    const order = (await this.save(input, basket, phone, user)) ?? (await this.findOne(eq(orders.requestKey, input.requestKey)));
    return this.receipt(order!);
  }

  /** What the holder of a tracking link sees. Staff notes never leave the admin side. */
  async track(token: string) {
    const order = await this.findByToken(token);
    const [history, settings] = await Promise.all([
      this.db
        .select({ status: orderMovements.toStatus, at: orderMovements.createdAt })
        .from(orderMovements)
        .where(and(eq(orderMovements.orderId, order.id), eq(orderMovements.type, 'status')))
        .orderBy(asc(orderMovements.createdAt)),
      this.settings.all(),
    ]);

    return {
      number: order.number,
      token: order.trackingToken,
      status: order.status,
      statusLabel: STATUS_LABELS[order.status],
      type: order.type,
      typeLabel: TYPE_LABELS[order.type],
      customerName: order.customerName,
      zoneName: order.zoneName,
      addressDetails: order.addressDetails,
      tableNumber: order.tableNumber,
      scheduledFor: order.scheduledFor,
      createdAt: order.createdAt,
      note: order.note,
      subtotal: order.subtotal,
      discount: order.itemDiscount + order.orderDiscount,
      deliveryFee: order.deliveryFee - order.deliveryDiscount,
      adjustment: order.adjustment,
      total: order.total,
      hasUnpricedItems: order.hasUnpricedItems,
      paymentStatus: order.paymentStatus,
      items: order.items.map(({ id, kind, productId, name, image, unitPrice, quantity, discount, options, custom, note }) => ({
        id, kind, productId, name, image, unitPrice, quantity, discount, options, custom, note,
      })),
      history,
      whatsappUrl: order.status === 'pending' ? this.whatsappUrl(order, settings) : null,
    };
  }

  async whatsappOpened(token: string): Promise<void> {
    const order = await this.findByToken(token);
    const [opened] = await this.db
      .update(orders)
      .set({ whatsappOpenedAt: new Date() })
      .where(and(eq(orders.id, order.id), isNull(orders.whatsappOpenedAt)))
      .returning({ id: orders.id });
    if (opened) await this.ledger.orderNoted(order.id, 'whatsapp', 'انتقل العميل إلى واتساب', customerActor(order.customerName));
  }

  private async findByToken(token: string): Promise<StoredOrder> {
    const order = await this.findOne(eq(orders.trackingToken, token));
    if (!order) throw new NotFoundException('لم نجد طلبًا بهذا الرابط');
    return order;
  }

  private findOne(where: SQL): Promise<StoredOrder | undefined> {
    return this.db.query.orders.findFirst({ where, with: { items: { orderBy: asc(orderItems.sortOrder) } } });
  }

  private checkRestaurantAccepts(input: PlaceOrderInput, { ordering, hours, general }: Settings): void {
    if (!ordering.isAccepting) throw new ConflictException(ordering.pausedMessage || 'استقبال الطلبات متوقف حاليًا');
    if (!ordering[TYPE_SETTING[input.type]]) throw new ConflictException(`خدمة «${TYPE_LABELS[input.type]}» غير متاحة حاليًا`);
    if (!ordering.allowCustomDish && input.items.some((item) => item.kind === 'custom')) {
      throw new ConflictException('لا نستقبل الأصناف الخاصة حاليًا');
    }
    const isOpenNow = openState(hours.days, new Date(), general.timeZone).isOpen;
    if (!isOpenNow && !ordering.acceptWhenClosed) throw new ConflictException('المطعم مغلق الآن، نستقبل طلبك في أوقات العمل');
  }

  private checkBasket(input: PlaceOrderInput, basket: PricedBasket, { ordering, general }: Settings): void {
    const problem = basket.lines.find((line) => line.problem)?.problem;
    if (problem) throw new ConflictException(problem);

    if (input.type === 'delivery' && !basket.zone) {
      if (input.zoneId) throw invalid('zoneId', 'منطقة التوصيل هذه لم تعد متاحة، اختر غيرها');
      throw invalid('zoneId', 'اختر منطقة التوصيل');
    }

    const food = basket.quote.subtotal - basket.quote.itemDiscount;
    const minimum = Math.max(ordering.minOrder, basket.zone?.minOrder ?? 0);
    if (!basket.quote.hasUnpricedItems && food < minimum) {
      throw new ConflictException(`الحد الأدنى للطلب ${formatMoney(minimum, general.currency)}`);
    }
    this.checkSchedule(input.scheduledFor, basket.leadHours, ordering.allowScheduling);
  }

  private checkSchedule(scheduledFor: Date | null, leadHours: number, isAllowed: boolean): void {
    if (!isAllowed) return;
    if (leadHours > 0 && !scheduledFor) {
      throw invalid('scheduledFor', `في طلبك صنف يحتاج ${leadHours} ساعة تحضير، اختر موعد الطلب`);
    }
    if (!scheduledFor) return;
    const earliest = Date.now() + leadHours * HOUR - SCHEDULE_GRACE;
    if (scheduledFor.getTime() < earliest) {
      throw invalid('scheduledFor', leadHours > 0 ? `اختر موعدًا بعد ${leadHours} ساعة على الأقل` : 'اختر موعدًا قادمًا');
    }
    if (scheduledFor.getTime() > Date.now() + MAX_DAYS_AHEAD * 24 * HOUR) {
      throw invalid('scheduledFor', `نستقبل الحجز حتى ${MAX_DAYS_AHEAD} يومًا مقدمًا`);
    }
  }

  /** Null when this very order is already saved. */
  private save(input: PlaceOrderInput, { lines, quote, coupon, zone }: PricedBasket, phone: string, user?: SignedInUser): Promise<StoredOrder | null> {
    return this.db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          requestKey: input.requestKey,
          trackingToken: randomBytes(12).toString('base64url'),
          type: input.type,
          customerId: user?.kind === 'customer' ? user.id : null,
          customerName: input.name,
          customerPhone: phone,
          zoneId: zone?.id,
          zoneName: zone?.name,
          addressDetails: input.type === 'delivery' ? input.addressDetails : '',
          landmark: input.type === 'delivery' ? input.landmark : '',
          latitude: input.type === 'delivery' ? input.location?.latitude : null,
          longitude: input.type === 'delivery' ? input.location?.longitude : null,
          tableNumber: input.type === 'dine_in' ? input.tableNumber || null : null,
          scheduledFor: input.scheduledFor,
          note: input.note,
          subtotal: quote.subtotal,
          itemDiscount: quote.itemDiscount,
          orderDiscount: quote.orderDiscount,
          deliveryFee: quote.deliveryFee,
          deliveryDiscount: quote.deliveryDiscount,
          total: quote.total,
          couponCode: coupon?.isApplied ? coupon.code : null,
          appliedOffers: quote.appliedOffers,
          hasUnpricedItems: quote.hasUnpricedItems,
        })
        .onConflictDoNothing({ target: orders.requestKey })
        .returning();
      if (!order) return null;
      const items = await tx
        .insert(orderItems)
        .values(
          lines.map(({ kind, productId, name, image, unitPrice, quantity, options, custom, note }, sortOrder) => ({
            orderId: order.id, kind, productId, name, image, unitPrice, quantity, options, custom, note, sortOrder,
            discount: quote.lines[sortOrder]!.discount,
          })),
        )
        .returning();
      await this.ledger.orderStatusChanged(order.id, null, 'pending', customerActor(input.name), '', tx);
      return { ...order, items };
    });
  }

  private async receipt(order: StoredOrder) {
    const settings = await this.settings.all();
    return {
      number: order.number,
      token: order.trackingToken,
      total: order.total,
      whatsappUrl: this.whatsappUrl(order, settings),
    };
  }

  private whatsappUrl(order: StoredOrder, { general, contact, ordering }: Settings): string | null {
    if (!contact.whatsapp) return null;
    return orderWhatsappLink(contact.whatsapp, {
      restaurant: general.name,
      orderNumber: String(order.number),
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      type: order.type,
      zoneName: order.zoneName,
      addressDetails: order.addressDetails,
      landmark: order.landmark,
      location: order.latitude !== null && order.longitude !== null ? { latitude: order.latitude, longitude: order.longitude } : null,
      tableNumber: order.tableNumber,
      scheduledFor: order.scheduledFor ? formatInstant(order.scheduledFor, general.timeZone) : null,
      note: order.note,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.itemDiscount + order.orderDiscount,
      offerTitles: order.appliedOffers.map((offer) => offer.title),
      deliveryFee: order.deliveryFee - order.deliveryDiscount,
      total: order.total,
      hasUnpricedItems: order.hasUnpricedItems,
      currency: general.currency,
      intro: ordering.messageIntro,
      paymentNote: ordering.paymentNote,
      trackingUrl: trackingUrl(order.trackingToken),
    });
  }
}

export function formatInstant(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', {
    timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
  }).format(date);
}

function invalid(field: string, message: string): BadRequestException {
  return new BadRequestException({ message, fields: { [field]: message } });
}

