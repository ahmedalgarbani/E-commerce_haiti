'use client';

import { ArrowSquareOut, Copy, DotsThreeVertical, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useRead } from '../data';
import { useFormats } from '../session';
import type { AdminEvent } from '../types';
import { Loaded, Nothing, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { Bookings } from './bookings';
import { EventForm } from './event-form';
import { blankEvent, likeEvent, valuesOf } from './event-values';
import { SeatsMeter } from './seats-meter';
import { useRemoveEvent } from './use-remove-event';

const BACK = { href: '/admin/events', label: 'الفعاليات' };
const SKELETON = <div className="panel"><RowsSkeleton /></div>;

export function EventPage({ id }: { id: string }) {
  const events = useRead<AdminEvent[]>('/events');
  return (
    <Loaded query={events} skeleton={SKELETON}>
      {(list) => {
        const event = list.find((one) => one.id === id);
        if (event) return <OneEvent key={event.id} event={event} />;
        return <><PageTitle title="الفعالية غير موجودة" back={BACK} /><div className="panel"><Nothing title="ربما حذفها أحد زملائك" /></div></>;
      }}
    </Loaded>
  );
}

function OneEvent({ event }: { event: AdminEvent }) {
  const { longDate, clock } = useFormats();
  const { values, change } = useFilters('tab');
  const [now] = useState(() => new Date().toISOString());
  const hasBookings = event.bookingEnabled || event.seatsTaken > 0 || event.pendingBookings > 0;
  const isBookings = hasBookings && values.tab !== 'details';

  return (
    <>
      <PageTitle title={event.title} back={BACK} note={`${longDate(event.startsAt)}، ${clock(event.startsAt)}`}>
        <Actions event={event} />
      </PageTitle>
      {hasBookings && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <Segments label="أقسام الفعالية" value={isBookings ? '' : 'details'} onChange={(tab) => change({ tab })} options={[{ value: '', label: 'الحجوزات', count: event.pendingBookings }, { value: 'details', label: 'بيانات الفعالية' }]} />
          {isBookings && (
            <p className="flex items-center gap-4">
              <span className="text-sm font-semibold text-ink-2">المقاعد المحجوزة</span>
              <SeatsMeter taken={event.seatsTaken} capacity={event.capacity} className="text-lg font-semibold" />
            </p>
          )}
        </div>
      )}
      {isBookings && <Bookings event={event} />}
      {/* Stays in place behind the other tab, so what was typed is not lost by a glance at the bookings. */}
      <div hidden={isBookings}><EventForm event={event} initial={valuesOf(event)} now={now} /></div>
    </>
  );
}

function Actions({ event }: { event: AdminEvent }) {
  const router = useRouter();
  const remove = useRemoveEvent(() => router.replace(BACK.href));
  return (
    <>
      {event.isPublished && (
        <a href={`/events/${event.slug}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-raised px-5 font-semibold transition hover:bg-sunken">
          <ArrowSquareOut size={20} />
          شاهدها في الموقع
        </a>
      )}
      <PopupMenu label={`خيارات ${event.title}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="bg-raised">
        <Link href={`/admin/events/new?from=${event.id}`} className="popup-item"><Copy size={20} />كرّرها في يوم آخر</Link>
        <button type="button" onClick={() => void remove(event)} className="popup-item text-bad"><Trash size={20} />احذف الفعالية</button>
      </PopupMenu>
    </>
  );
}

interface NewProps {
  /** An earlier event to repeat on another day. */
  from?: string;
  /** Read on the server, so the page is drawn the same there and here. */
  now: string;
}

export function NewEventPage({ from, now }: NewProps) {
  const events = useRead<AdminEvent[]>('/events', undefined, { enabled: from !== undefined });
  const model = events.data?.find(({ id }) => id === from);
  return (
    <>
      <PageTitle title="فعالية جديدة" back={BACK} />
      {from && events.isPending ? SKELETON : <EventForm event={null} initial={model ? likeEvent(model) : blankEvent} now={now} />}
    </>
  );
}
