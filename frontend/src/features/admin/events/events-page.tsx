'use client';

import { ArrowSquareOut, Copy, DotsThreeVertical, Hourglass, PencilSimple, Plus, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { number } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useFormats } from '../session';
import type { AdminEvent } from '../types';
import { Badge } from '../ui/badge';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { QuickSwitch } from '../ui/quick-switch';
import { Segments } from '../ui/segments';
import { Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';
import { isOver, valuesOf } from './event-values';
import { SeatsMeter } from './seats-meter';
import { useRemoveEvent } from './use-remove-event';

export function EventsPage() {
  const { values, change } = useFilters('when');
  const { longDate, date, clock, money } = useFormats();
  const now = useNow();
  const events = useRead<AdminEvent[]>('/events');
  const publish = useSend(({ event, isPublished }: { event: AdminEvent; isPublished: boolean }) =>
    api(`/admin/events/${event.id}`, { method: 'PUT', body: { ...valuesOf(event), isPublished } }),
  );
  const isPast = values.when === 'past';

  const columns: Column<AdminEvent>[] = [
    {
      head: 'الفعالية',
      onPhone: 'main',
      cell: (event) => (
        <>
          <span className="block text-base font-semibold">{event.title}</span>
          <span className="block text-ink-2">{isPast ? date(event.startsAt) : longDate(event.startsAt)}، {clock(event.startsAt)}</span>
        </>
      ),
    },
    { head: 'المقاعد', onPhone: 'main', cell: (event) => (event.bookingEnabled ? <SeatsMeter taken={event.seatsTaken} capacity={event.capacity} className="max-md:mt-2" /> : <span className="text-ink-2">بلا حجز</span>) },
    { head: 'للشخص', onPhone: 'line', isNumber: true, cell: ({ pricePerGuest }) => (pricePerGuest ? <span className="whitespace-nowrap">{money(pricePerGuest)}</span> : <span className="text-ink-2">مجانًا</span>) },
    { head: 'الحجوزات الجديدة', onPhone: 'side', cell: ({ pendingBookings }) => pendingBookings > 0 && <Badge mood="warn" icon={Hourglass}>{number(pendingBookings)} {pendingBookings === 1 ? 'ينتظر' : 'تنتظر'}</Badge> },
    { head: 'ظاهرة', onPhone: 'side', isActive: true, cell: (event) => <QuickSwitch label={`${event.title} ظاهرة في الموقع`} isOn={event.isPublished} onFlip={(isPublished) => publish.mutateAsync({ event, isPublished })} /> },
    { head: 'خيارات', onPhone: 'side', isActive: true, className: 'md:w-16', cell: (event) => <RowMenu event={event} /> },
  ];

  return (
    <>
      <PageTitle title="الفعاليات">
        <Segments label="أي الفعاليات" value={isPast ? 'past' : ''} onChange={(when) => change({ when })} options={[{ value: '', label: 'القادمة' }, { value: 'past', label: 'السابقة' }]} />
        <ButtonLink href="/admin/events/new">
          <Plus size={19} weight="bold" />
          أضف فعالية
        </ButtonLink>
      </PageTitle>
      <div className="panel overflow-hidden">
        <Loaded query={events}>
          {(all) => {
            const shown = all.filter((event) => isOver(event, now) === isPast);
            if (shown.length === 0) {
              return isPast ? (
                <Nothing title="لا فعاليات سابقة" />
              ) : (
                <Nothing title="لا فعاليات قادمة"><p>أمسية، ورشة، أو ليلة خاصة في المطعم. يحجز الزبون مقعده من الموقع ثم تتفقان في الواتساب.</p></Nothing>
              );
            }
            // The API lists the latest first. For what is coming, the nearest matters most.
            return <Table label={isPast ? 'الفعاليات السابقة' : 'الفعاليات القادمة'} columns={columns} rows={isPast ? shown : shown.toReversed()} keyOf={({ id }) => id} hrefOf={({ id }) => `/admin/events/${id}`} />;
          }}
        </Loaded>
      </div>
    </>
  );
}

function RowMenu({ event }: { event: AdminEvent }) {
  const remove = useRemoveEvent();
  return (
    <PopupMenu label={`خيارات ${event.title}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-my-1.5">
      <Link href={`/admin/events/${event.id}?tab=details`} className="popup-item"><PencilSimple size={20} />عدّل بياناتها</Link>
      <Link href={`/admin/events/new?from=${event.id}`} className="popup-item"><Copy size={20} />كرّرها في يوم آخر</Link>
      {event.isPublished && <a href={`/events/${event.slug}`} target="_blank" rel="noopener" className="popup-item"><ArrowSquareOut size={20} />شاهدها في الموقع</a>}
      <button type="button" onClick={() => void remove(event)} className="popup-item border-t border-line text-bad"><Trash size={20} />احذف الفعالية</button>
    </PopupMenu>
  );
}
