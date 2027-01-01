import { Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { toLatinDigits } from '../../common/arabic.js';
import { imagePath, instant, optionalText, price, text, uuid, whole } from '../../common/fields.js';
import { InjectDb, type Database, type Executor } from '../../database/database.module.js';
import { offers } from '../../database/schema/index.js';
import { Ledger } from '../movements/ledger.js';
import { localClock } from '../settings/domain/opening-hours.js';
import { SettingsService } from '../settings/settings.service.js';
import { StorefrontCache } from '../settings/storefront-cache.js';
import { offerState, type Offer } from './offer-rules.js';

export const normalizeCode = (code: string) => toLatinDigits(code).trim().toUpperCase().replace(/\s+/g, '');

export const offerInput = z
  .object({
    title: text('عنوان العرض', 80, 3),
    description: optionalText('وصف العرض', 400),
    image: imagePath.nullable().default(null),
    kind: z.enum(['percent', 'amount', 'free_delivery']),
    value: price('قيمة الخصم').default(0),
    scope: z.enum(['order', 'categories', 'products']).default('order'),
    targetIds: z.array(uuid).max(200).default([]),
    minSubtotal: price('الحد الأدنى للطلب').default(0),
    maxDiscount: price('أقصى خصم').nullable().default(null),
    code: z
      .string()
      .transform(normalizeCode)
      .pipe(z.string().max(30, 'الكوبون يجب ألا يتجاوز 30 حرفًا'))
      .transform((code) => code || null)
      .nullable()
      .default(null),
    startsAt: instant,
    endsAt: instant.nullable().default(null),
    weekdays: z.array(whole('اليوم', 0, 6)).max(7).default([]),
    usageLimit: whole('عدد مرات الاستخدام', 1, 1_000_000).nullable().default(null),
    isActive: z.boolean().default(true),
    showOnHome: z.boolean().default(true),
  })
  .superRefine((offer, context) => {
    const fail = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message });
    if (offer.kind !== 'free_delivery' && offer.value <= 0) fail('value', 'اكتب قيمة الخصم');
    if (offer.kind === 'percent' && offer.value > 100) fail('value', 'النسبة لا تتجاوز 100');
    if (offer.kind !== 'free_delivery' && offer.scope !== 'order' && offer.targetIds.length === 0) {
      fail('targetIds', 'اختر ما يشمله العرض');
    }
    if (offer.endsAt && offer.endsAt <= offer.startsAt) fail('endsAt', 'نهاية العرض يجب أن تكون بعد بدايته');
  })
  .transform((offer) => (offer.kind === 'free_delivery' ? { ...offer, scope: 'order' as const, targetIds: [], value: 0 } : offer));

export type OfferInput = z.infer<typeof offerInput>;

@Injectable()
export class OffersService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
    private readonly ledger: Ledger,
    private readonly cache: StorefrontCache,
  ) {}

  /** Offers that apply by themselves at this moment. */
  async runningAutomatic(executor: Executor = this.db, now = new Date()): Promise<(typeof offers.$inferSelect)[]> {
    const rows = await executor
      .select()
      .from(offers)
      .where(and(isNull(offers.code), eq(offers.isActive, true), lte(offers.startsAt, now), or(isNull(offers.endsAt), gt(offers.endsAt, now))))
      .orderBy(desc(offers.createdAt));
    const weekday = await this.weekday(now);
    return rows.filter((offer) => offerState(offer, now, weekday) === 'running');
  }

  /** Offers that may count when a saved order changes: what it was promised, even if that is over by now, and what runs today. */
  async openTo({ appliedOffers, couponCode }: { appliedOffers: { id: string }[]; couponCode: string | null }, executor: Executor): Promise<Offer[]> {
    const ids = appliedOffers.map(({ id }) => id);
    const promised = await executor
      .select()
      .from(offers)
      .where(or(inArray(offers.id, ids), couponCode ? eq(offers.code, couponCode) : undefined));
    const running = await this.runningAutomatic(executor);
    return [...new Map([...promised, ...running].map((offer) => [offer.id, offer])).values()];
  }

  async findCoupon(code: string, now = new Date()): Promise<{ offer: Offer } | { problem: string }> {
    const [offer] = await this.db.select().from(offers).where(eq(offers.code, normalizeCode(code)));
    if (!offer) return { problem: 'هذا الكوبون غير موجود' };
    const state = offerState(offer, now, await this.weekday(now));
    const problems: Partial<Record<typeof state, string>> = {
      paused: 'هذا الكوبون غير موجود',
      ended: 'انتهت مدة هذا الكوبون',
      used_up: 'انتهى العدد المتاح من هذا الكوبون',
      scheduled: 'لم يبدأ هذا الكوبون بعد',
      off_day: 'هذا الكوبون لا يعمل اليوم',
    };
    const problem = problems[state];
    return problem ? { problem } : { offer };
  }

  /** For the storefront: what is running, and coupons the restaurant chose to advertise. */
  async advertised(now = new Date()) {
    const [weekday, rows] = await Promise.all([
      this.weekday(now),
      this.db
        .select()
        .from(offers)
        .where(and(eq(offers.isActive, true), or(isNull(offers.endsAt), gt(offers.endsAt, now))))
        .orderBy(sql`${offers.endsAt} asc nulls last`),
    ]);
    return rows
      .map((offer) => ({ offer, state: offerState(offer, now, weekday) }))
      .filter(({ offer, state }) => offer.showOnHome && (state === 'running' || state === 'off_day'))
      .map(({ offer, state }) => ({
        id: offer.id,
        title: offer.title,
        description: offer.description,
        image: offer.image,
        kind: offer.kind,
        value: offer.value,
        scope: offer.scope,
        targetIds: offer.targetIds,
        minSubtotal: offer.minSubtotal,
        code: offer.code,
        endsAt: offer.endsAt,
        weekdays: offer.weekdays,
        isRunningToday: state === 'running',
      }));
  }

  async list(now = new Date()) {
    const [weekday, rows] = await Promise.all([this.weekday(now), this.db.select().from(offers).orderBy(desc(offers.createdAt))]);
    return rows.map((offer) => ({ ...offer, state: offerState(offer, now, weekday) }));
  }

  async create(input: OfferInput, actor: Actor) {
    const [offer] = await this.db.insert(offers).values(input).returning();
    await this.changed(`أضاف العرض «${input.title}»`, actor);
    return offer!;
  }

  async update(id: string, input: OfferInput, actor: Actor) {
    const [offer] = await this.db.update(offers).set(input).where(eq(offers.id, id)).returning();
    if (!offer) throw new NotFoundException('العرض غير موجود');
    await this.changed(`عدّل العرض «${offer.title}»`, actor);
    return offer;
  }

  async remove(id: string, actor: Actor): Promise<void> {
    const [offer] = await this.db.delete(offers).where(eq(offers.id, id)).returning();
    if (!offer) throw new NotFoundException('العرض غير موجود');
    await this.changed(`حذف العرض «${offer.title}»`, actor);
  }

  /** Called when an order is confirmed (+1) or a confirmed order is cancelled (-1). */
  async countUse(offerIds: string[], step: 1 | -1, executor: Executor): Promise<void> {
    for (const id of offerIds) {
      await executor
        .update(offers)
        .set({ usedCount: sql`greatest(0, ${offers.usedCount} + ${step})` })
        .where(eq(offers.id, id));
    }
  }

  private async weekday(now: Date): Promise<number> {
    const { timeZone } = await this.settings.get('general');
    return localClock(now, timeZone).weekday;
  }

  private async changed(summary: string, actor: Actor): Promise<void> {
    await this.ledger.staffDid('العروض', summary, actor);
    this.cache.refresh('offers', 'menu');
  }
}
