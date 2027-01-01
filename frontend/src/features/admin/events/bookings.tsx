'use client';

import { CheckCircle, DotsThreeVertical, Handshake, Hourglass, WhatsappLogo, XCircle } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { ago, PEOPLE, plural } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useFormats } from '../session';
import type { AdminEvent, Booking, BookingStatus } from '../types';
import { Badge, type Mood } from '../ui/badge';
import { Loaded, Nothing } from '../ui/loaded';
import { PopupMenu } from '../ui/popup-menu';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';

const BOOKING: Record<BookingStatus, { label: string; move: string; mood: Mood; icon: Icon }> = {
  pending: { label: 'بانتظار التأكيد', move: 'أعده إلى الانتظار', mood: 'warn', icon: Hourglass },
  confirmed: { label: 'مؤكد', move: 'أكّد الحجز', mood: 'info', icon: Handshake },
  attended: { label: 'حضر', move: 'سجّل الحضور', mood: 'good', icon: CheckCircle },
  cancelled: { label: 'ملغي', move: 'ألغِ الحجز', mood: 'bad', icon: XCircle },
};
const STATUSES = Object.keys(BOOKING) as BookingStatus[];

/** Guests are welcomed at the door from a few hours before the evening starts. */
const DOORS_OPEN = 6 * 3_600_000;

/** What staff most likely want to do next with this booking. */
function nextStep(status: BookingStatus, areDoorsOpen: boolean): BookingStatus | null {
  if (status === 'pending') return 'confirmed';
  return status === 'confirmed' && areDoorsOpen ? 'attended' : null;
}

export function Bookings({ event }: { event: AdminEvent }) {
  const { values, change } = useFilters('status');
  const now = useNow();
  const bookings = useRead<Booking[]>(`/events/${event.id}/bookings`);
  const areDoorsOpen = now > Date.parse(event.startsAt) - DOORS_OPEN;

  return (
    <Loaded query={bookings}>
      {(all) => {
        if (all.length === 0) {
          return <div className="panel"><Nothing title="لا حجوزات بعد"><p>حين يحجز أحدهم من الموقع يظهر هنا باسمه ورقمه قبل أن يصلك في الواتساب.</p></Nothing></div>;
        }
        const ofStatus = (status: string) => all.filter((booking) => booking.status === status);
        const shown = (values.status ? ofStatus(values.status) : all).toSorted((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
        return (
          <>
            <Segments
              label="حالة الحجز"
              value={values.status}
              onChange={(status) => change({ status })}
              options={[{ value: '', label: 'الكل' }, ...STATUSES.map((status) => ({ value: status, label: BOOKING[status].label, count: ofStatus(status).length }))]}
              className="mb-4 w-fit"
            />
            {shown.length > 0 ? (
              <ul className="panel divide-y divide-line overflow-hidden">
                {shown.map((booking) => <BookingRow key={booking.id} booking={booking} event={event} areDoorsOpen={areDoorsOpen} now={now} />)}
              </ul>
            ) : (
              <div className="panel"><Nothing title="لا حجوزات بهذه الحالة" /></div>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

function BookingRow({ booking, event, areDoorsOpen, now }: { booking: Booking; event: AdminEvent; areDoorsOpen: boolean; now: number }) {
  const { money } = useFormats();
  const move = useSend((status: BookingStatus) => api(`/admin/bookings/${booking.id}/status`, { method: 'POST', body: { status } }), {
    done: (_, status) => `حجز ${booking.customerName}: ${BOOKING[status].label}`,
  });
  const { label, mood, icon } = BOOKING[booking.status];
  const next = nextStep(booking.status, areDoorsOpen);

  return (
    <li className="grid grid-cols-1 items-center gap-x-6 gap-y-3 p-5 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-lg font-semibold">{booking.customerName}</span>
          <Badge mood={mood} icon={icon}>{label}</Badge>
        </p>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-ink-2">
          <span className="font-medium text-ink">{plural(booking.guests, PEOPLE)}</span>
          {event.pricePerGuest ? <span>{money(event.pricePerGuest * booking.guests)}</span> : null}
          <bdi dir="ltr" className="tabular-nums">+{booking.customerPhone}</bdi>
          <span>حجز رقم {booking.number}، {ago(booking.createdAt, now)}</span>
        </p>
        {booking.note && <p className="mt-2 w-fit rounded-xl bg-sunken px-3.5 py-2">{booking.note}</p>}
      </div>
      <div className="flex items-center gap-2">
        {next && <Button size="sm" look="soft" disabled={move.isPending} onClick={() => move.mutate(next)}>{BOOKING[next].move}</Button>}
        <a href={booking.guestWhatsappUrl} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-support-soft px-4 text-[0.9375rem] font-semibold text-support-text transition hover:brightness-95 dark:hover:brightness-125">
          <WhatsappLogo size={20} weight="fill" />
          كلّمه
        </a>
        <PopupMenu label={`خيارات حجز ${booking.customerName}`} trigger={<DotsThreeVertical size={22} weight="bold" />}>
          {STATUSES.filter((status) => status !== booking.status && status !== next).map((status) => {
            const Sign = BOOKING[status].icon;
            return (
              <button key={status} type="button" onClick={() => move.mutate(status)} className={status === 'cancelled' ? 'popup-item text-bad' : 'popup-item'}>
                <Sign size={20} />
                {BOOKING[status].move}
              </button>
            );
          })}
        </PopupMenu>
      </div>
    </li>
  );
}
