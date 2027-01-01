import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, gt, gte, inArray, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { slugify, uniqueSlug } from '../../common/arabic.js';
import { imagePath, instant, optionalText, price, text, whole } from '../../common/fields.js';
import { formatMoney } from '../../common/money.js';
import { normalizePhone } from '../../common/phone.js';
import { InjectDb, type Database, type Executor, type Transaction } from '../../database/database.module.js';
import { bookingStatus, eventBookings, events } from '../../database/schema/index.js';
import { Ledger } from '../movements/ledger.js';
import { formatInstant } from '../orders/checkout.service.js';
import { whatsappLink } from '../orders/domain/whatsapp-message.js';
import { SettingsService } from '../settings/settings.service.js';
import { StorefrontCache } from '../settings/storefront-cache.js';

export const eventInput = z
  .object({
    title: text('عنوان الفعالية', 90, 3),
    summary: optionalText('الوصف القصير', 180),
    description: optionalText('التفاصيل', 3000),
    image: imagePath.nullable().default(null),
    startsAt: instant,
    endsAt: instant.nullable().default(null),
    location: optionalText('المكان', 120),
    capacity: whole('عدد المقاعد', 1, 100_000).nullable().default(null),
    pricePerGuest: price('السعر للشخص').nullable().default(null),
    bookingEnabled: z.boolean().default(true),
    isPublished: z.boolean().default(true),
  })
  .refine((event) => !event.endsAt || event.endsAt > event.startsAt, {
    path: ['endsAt'],
    message: 'نهاية الفعالية يجب أن تكون بعد بدايتها',
  });

export const bookingInput = z.object({
  name: text('الاسم', 60, 2),
  phone: text('رقم الجوال', 25, 6),
  guests: whole('عدد الأشخاص', 1, 50),
  note: optionalText('الملاحظة', 300),
});

export const bookingStatusInput = z.object({ status: z.enum(bookingStatus.enumValues) });

export type EventInput = z.infer<typeof eventInput>;
export type BookingInput = z.infer<typeof bookingInput>;
type BookingStatus = z.infer<typeof bookingStatusInput>['status'];

const BOOKING_LABELS: Record<BookingStatus, string> = {
  pending: 'بانتظار التأكيد',
  confirmed: 'مؤكد',
  attended: 'حضر',
  cancelled: 'ملغي',
};

/** What the WhatsApp button offers to send the guest at each step. */
const GUEST_MESSAGES: Record<BookingStatus, string> = {
  pending: 'وصلنا حجزك ونريد تأكيده معك',
  confirmed: 'حجزك مؤكد، وننتظركم',
  attended: 'سعدنا بحضوركم، ونتمنى أن تكون الليلة أعجبتكم',
  cancelled: 'تم إلغاء حجزك',
};

/** An unconfirmed booking holds its seats this long, then they go back on offer. */
const PENDING_HOLD_HOURS = 24;

/** Counts seats that are really taken: agreed bookings, and fresh ones still being agreed. */
const seatsTaken = sql<number>`coalesce(sum(${eventBookings.guests}) filter (
  where ${eventBookings.status} in ('confirmed', 'attended')
     or (${eventBookings.status} = 'pending' and ${eventBookings.createdAt} > now() - make_interval(hours => ${PENDING_HOLD_HOURS}))
), 0)::int`;

@Injectable()
export class EventsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
    private readonly ledger: Ledger,
    private readonly cache: StorefrontCache,
  ) {}

  async upcoming(now = new Date()) {
    const rows = await this.db
      .select({ event: events, taken: seatsTaken })
      .from(events)
      .leftJoin(eventBookings, eq(eventBookings.eventId, events.id))
      .where(and(eq(events.isPublished, true), or(gte(events.startsAt, now), gt(events.endsAt, now))))
      .groupBy(events.id)
      .orderBy(asc(events.startsAt));
    return rows.map(({ event, taken }) => toPublicEvent(event, taken, now));
  }

  async bySlug(slug: string, now = new Date()) {
    const [event] = await this.db.select().from(events).where(and(eq(events.slug, slug), eq(events.isPublished, true)));
    if (!event) throw new NotFoundException('هذه الفعالية غير موجودة');
    return { ...toPublicEvent(event, await this.countTaken(event.id), now), description: event.description, updatedAt: event.updatedAt };
  }

  /** Like an order: saved first, then agreed on WhatsApp. */
  async book(slug: string, input: BookingInput) {
    const { contact, general } = await this.settings.all();
    const phone = normalizePhone(input.phone, contact.countryCode);
    if (!phone) {
      throw new BadRequestException({ message: 'رقم الجوال غير صحيح', fields: { phone: 'رقم الجوال غير صحيح. مثال: 77xxxxxxx' } });
    }

    const { booking, event } = await this.db.transaction(async (tx) => {
      const [found] = await tx.select().from(events).where(and(eq(events.slug, slug), eq(events.isPublished, true))).for('update');
      if (!found) throw new NotFoundException('هذه الفعالية غير موجودة');
      if (!found.bookingEnabled) throw new ConflictException('هذه الفعالية لا تحتاج حجزًا');
      if ((found.endsAt ?? found.startsAt) <= new Date()) throw new ConflictException('انتهت هذه الفعالية');
      if (found.capacity !== null) {
        const left = found.capacity - (await this.countTaken(found.id, tx));
        if (input.guests > left) {
          throw new ConflictException(left > 0 ? `المقاعد المتبقية ${left} فقط` : 'اكتملت مقاعد هذه الفعالية');
        }
      }
      const [saved] = await tx
        .insert(eventBookings)
        .values({ eventId: found.id, customerName: input.name, customerPhone: phone, guests: input.guests, note: input.note })
        .returning();
      return { booking: saved!, event: found };
    });
    this.cache.refresh('events');

    const message = [
      `*حجز جديد رقم ${booking.number}*`,
      '',
      `الفعالية: ${event.title}`,
      `الموعد: ${formatInstant(event.startsAt, general.timeZone)}`,
      `الاسم: ${booking.customerName}`,
      `الهاتف: +${booking.customerPhone}`,
      `عدد الأشخاص: ${booking.guests}`,
      ...(event.pricePerGuest ? [`الإجمالي: ${formatMoney(event.pricePerGuest * booking.guests, general.currency)}`] : []),
      ...(booking.note ? [`ملاحظة: ${booking.note}`] : []),
    ].join('\n');
    return { number: booking.number, whatsappUrl: contact.whatsapp ? whatsappLink(contact.whatsapp, message) : null };
  }

  // ---- management

  async list() {
    const rows = await this.db
      .select({
        event: events,
        taken: seatsTaken,
        pending: sql<number>`count(${eventBookings.id}) filter (where ${eventBookings.status} = 'pending')::int`,
      })
      .from(events)
      .leftJoin(eventBookings, eq(eventBookings.eventId, events.id))
      .groupBy(events.id)
      .orderBy(desc(events.startsAt));
    return rows.map(({ event, taken, pending }) => ({ ...event, seatsTaken: taken, pendingBookings: pending }));
  }

  async create(input: EventInput, actor: Actor) {
    const slug = await uniqueSlug(slugify(input.title), async (candidate) => {
      const [found] = await this.db.select({ total: count() }).from(events).where(eq(events.slug, candidate));
      return (found?.total ?? 0) > 0;
    });
    const [event] = await this.db.insert(events).values({ ...input, slug }).returning();
    await this.changed(`أضاف فعالية «${input.title}»`, actor);
    return event!;
  }

  async update(id: string, input: EventInput, actor: Actor) {
    const [event] = await this.db.update(events).set(input).where(eq(events.id, id)).returning();
    if (!event) throw new NotFoundException('الفعالية غير موجودة');
    await this.changed(`عدّل فعالية «${event.title}»`, actor);
    return event;
  }

  async remove(id: string, actor: Actor): Promise<void> {
    const [active] = await this.db
      .select({ total: count() })
      .from(eventBookings)
      .where(and(eq(eventBookings.eventId, id), inArray(eventBookings.status, ['pending', 'confirmed'])));
    if (active && active.total > 0) {
      throw new ConflictException(`للفعالية ${active.total} حجوزات قائمة. ألغها أولًا أو أخفِ الفعالية`);
    }
    const [event] = await this.db.delete(events).where(eq(events.id, id)).returning();
    if (!event) throw new NotFoundException('الفعالية غير موجودة');
    await this.changed(`حذف فعالية «${event.title}»`, actor);
  }

  async bookings(id: string) {
    const { general } = await this.settings.all();
    const rows = await this.db
      .select({ booking: eventBookings, event: { title: events.title, startsAt: events.startsAt } })
      .from(eventBookings)
      .innerJoin(events, eq(events.id, eventBookings.eventId))
      .where(eq(eventBookings.eventId, id))
      .orderBy(desc(eventBookings.createdAt));
    return rows.map(({ booking, event }) => {
      const message = [
        `مرحبًا ${booking.customerName}، معك مطعم ${general.name}.`,
        `${GUEST_MESSAGES[booking.status]}.`,
        `الفعالية: ${event.title}، ${formatInstant(event.startsAt, general.timeZone)}`,
        `رقم الحجز: ${booking.number}`,
      ].join('\n');
      return { ...booking, guestWhatsappUrl: whatsappLink(booking.customerPhone, message) };
    });
  }

  async setBookingStatus(bookingId: string, status: BookingStatus, actor: Actor) {
    const booking = await this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(eventBookings).where(eq(eventBookings.id, bookingId));
      if (!current) throw new NotFoundException('الحجز غير موجود');
      if (status === 'confirmed') await this.checkSeatsFor(current, tx);
      const [saved] = await tx.update(eventBookings).set({ status }).where(eq(eventBookings.id, bookingId)).returning();
      return saved!;
    });
    await this.changed(`حجز رقم ${booking.number}: ${BOOKING_LABELS[status]}`, actor);
    return booking;
  }

  /** Seats of a cancelled booking, or of one left waiting too long, may have gone to others by now. */
  private async checkSeatsFor({ id, eventId, guests }: typeof eventBookings.$inferSelect, tx: Transaction): Promise<void> {
    const [event] = await tx.select({ capacity: events.capacity }).from(events).where(eq(events.id, eventId)).for('update');
    if (!event || event.capacity === null) return;
    const [others] = await tx.select({ taken: seatsTaken }).from(eventBookings).where(and(eq(eventBookings.eventId, eventId), ne(eventBookings.id, id)));
    const left = Math.max(0, event.capacity - (others?.taken ?? 0));
    if (guests > left) throw new ConflictException(`الحجز لعدد ${guests} والمقاعد المتبقية ${left}. زد مقاعد الفعالية أولًا ثم أكّده`);
  }

  private async countTaken(id: string, executor: Executor = this.db): Promise<number> {
    const [row] = await executor.select({ taken: seatsTaken }).from(eventBookings).where(eq(eventBookings.eventId, id));
    return row?.taken ?? 0;
  }

  private async changed(summary: string, actor: Actor): Promise<void> {
    await this.ledger.staffDid('الفعاليات', summary, actor);
    this.cache.refresh('events');
  }
}

function toPublicEvent(event: typeof events.$inferSelect, taken: number, now: Date) {
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    summary: event.summary,
    image: event.image,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    location: event.location,
    pricePerGuest: event.pricePerGuest,
    capacity: event.capacity,
    seatsLeft: event.capacity === null ? null : Math.max(0, event.capacity - taken),
    bookingEnabled: event.bookingEnabled && (event.endsAt ?? event.startsAt) > now,
    hasEnded: (event.endsAt ?? event.startsAt) <= now,
  };
}

