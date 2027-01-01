'use client';

import { Copy, DotsThreeVertical, Lightning, PencilSimple, Plus, Ticket, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { number } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useFormats } from '../session';
import type { AdminOffer } from '../types';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { QuickSwitch } from '../ui/quick-switch';
import { Table, type Column } from '../ui/table';
import { byState, StateBadge } from './state';
import { daysOf, termsOf } from './terms';
import { useRemoveOffer } from './use-remove-offer';
import { useTargets } from './use-targets';

export function OffersPage() {
  const { money, date } = useFormats();
  const { nameOf } = useTargets();
  const offers = useRead<AdminOffer[]>('/offers');
  const flip = useSend(({ id, ...offer }: AdminOffer) => api(`/admin/offers/${id}`, { method: 'PUT', body: offer }));
  const period = ({ startsAt, endsAt, state }: AdminOffer) => {
    if (state === 'scheduled') return `يبدأ ${date(startsAt)}`;
    return endsAt ? `${state === 'ended' ? 'انتهى' : 'حتى'} ${date(endsAt)}` : 'بلا نهاية';
  };

  const columns: Column<AdminOffer>[] = [
    {
      head: 'العرض',
      onPhone: 'main',
      cell: (offer) => (
        <>
          <span className="block text-base font-semibold">{offer.title}</span>
          <span className="block text-ink-2">{termsOf(offer, { money, nameOf })}</span>
        </>
      ),
    },
    {
      head: 'الطريقة',
      onPhone: 'main',
      cell: ({ code }) => (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink-2 max-md:mt-1">
          {code ? <Ticket size={18} /> : <Lightning size={18} />}
          {code ? <bdi className="font-semibold text-ink">{code}</bdi> : 'تلقائي'}
        </span>
      ),
    },
    {
      head: 'المدة',
      onPhone: 'main',
      cell: (offer) => (
        <span className="whitespace-nowrap text-ink-2">
          {period(offer)}
          {daysOf(offer.weekdays) && <span className="block text-sm">{daysOf(offer.weekdays)}</span>}
        </span>
      ),
    },
    {
      head: 'استُخدم',
      onPhone: 'line',
      isNumber: true,
      cell: ({ usedCount, usageLimit }) => <span className="whitespace-nowrap">{number(usedCount)}{usageLimit !== null && <span className="text-ink-2"> من {number(usageLimit)}</span>}</span>,
    },
    { head: 'الحالة', onPhone: 'side', cell: ({ state }) => <StateBadge state={state} /> },
    { head: 'مفعّل', onPhone: 'side', isActive: true, cell: (offer) => <QuickSwitch label={`${offer.title} مفعّل`} isOn={offer.isActive} onFlip={(isActive) => flip.mutateAsync({ ...offer, isActive })} /> },
    { head: 'خيارات', onPhone: 'side', isActive: true, className: 'md:w-16', cell: (offer) => <RowMenu offer={offer} /> },
  ];

  return (
    <>
      <PageTitle title="العروض">
        <ButtonLink href="/admin/offers/new">
          <Plus size={19} weight="bold" />
          أضف عرضًا
        </ButtonLink>
      </PageTitle>
      <div className="panel overflow-hidden">
        <Loaded query={offers}>
          {(list) =>
            list.length === 0 ? (
              <Nothing title="لا عروض بعد"><p>العرض التلقائي يُحسب وحده في سفرة الزبون، والكوبون يكتبه بنفسه. يعمل كلاهما في الأيام والساعات التي تحددها.</p></Nothing>
            ) : (
              <Table label="العروض" columns={columns} rows={list.toSorted(byState)} keyOf={({ id }) => id} hrefOf={({ id }) => `/admin/offers/${id}`} />
            )
          }
        </Loaded>
      </div>
    </>
  );
}

function RowMenu({ offer }: { offer: AdminOffer }) {
  const remove = useRemoveOffer();
  return (
    <PopupMenu label={`خيارات ${offer.title}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-my-1.5">
      <Link href={`/admin/offers/${offer.id}`} className="popup-item"><PencilSimple size={20} />عدّل العرض</Link>
      <Link href={`/admin/offers/new?from=${offer.id}`} className="popup-item"><Copy size={20} />ابدأ عرضًا مثله</Link>
      <button type="button" onClick={() => void remove(offer)} className="popup-item border-t border-line text-bad"><Trash size={20} />احذف العرض</button>
    </PopupMenu>
  );
}
