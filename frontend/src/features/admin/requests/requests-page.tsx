'use client';

import { CookingPot, DotsThreeVertical, ForkKnife } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { ago, number } from '@/lib/format';
import { useRead } from '../data';
import { CustomDetails } from '../orders/items-and-bill';
import { StatusBadge } from '../orders/status';
import { useCan, useFormats } from '../session';
import { usePulse } from '../shell/use-pulse';
import type { CustomRequest } from '../types';
import { Badge } from '../ui/badge';
import { Loaded, Nothing } from '../ui/loaded';
import { NumberField } from '../ui/number-field';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { useForm } from '../ui/use-form';
import { useNow } from '../ui/use-now';
import { ToMenuSheet } from './to-menu-sheet';

/** Dishes customers described in their own words. Each needs a price before its order can be agreed. */
export function RequestsPage() {
  const { values, change } = useFilters('unpriced');
  const unpriced = usePulse().data?.unpriced ?? 0;
  const requests = useRead<CustomRequest[]>('/custom-requests', { unpriced: values.unpriced });
  const [chosen, setChosen] = useState<CustomRequest | null>(null);

  return (
    <>
      <PageTitle title="الأطباق الخاصة" note="أطباق وصفها الزبائن وليست في القائمة. سعّرها هنا، وما يتكرر منها أضفه إلى قائمتك.">
        <Segments
          label="أي الأطباق"
          value={values.unpriced === 'true' ? 'true' : ''}
          onChange={(next) => change({ unpriced: next })}
          options={[{ value: '', label: 'الكل' }, { value: 'true', label: 'تنتظر السعر', count: unpriced }]}
        />
      </PageTitle>
      <Loaded query={requests} skeleton={<CardsSkeleton />}>
        {(rows) =>
          rows.length === 0 ? (
            <div className="panel">
              <Nothing title={values.unpriced ? 'كل الأطباق مسعّرة' : 'لم يطلب أحد طبقًا خاصًا بعد'}>
                {!values.unpriced && <p>حين يصف زبون طبقه من صفحة «على كيفك» يظهر هنا بمكوناته وصورته.</p>}
              </Nothing>
            </div>
          ) : (
            <ul className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
              {rows.map((request) => (
                <li key={request.id}><RequestCard request={request} onToMenu={() => setChosen(request)} /></li>
              ))}
            </ul>
          )
        }
      </Loaded>
      <ToMenuSheet request={chosen} onClose={() => setChosen(null)} />
    </>
  );
}

function RequestCard({ request, onToMenu }: { request: CustomRequest; onToMenu: () => void }) {
  const { money, moment } = useFormats();
  const now = useNow();
  const mayPrice = useCan('orders.pricing');
  const mayAddToMenu = useCan('catalog.manage');
  const { order } = request;
  const isStopped = order.status === 'cancelled' || order.status === 'abandoned';
  const [isEditing, setIsEditing] = useState(false);
  const isPricing = mayPrice && !isStopped && (request.unitPrice === null || isEditing);

  return (
    <article className="panel p-5 md:p-6">
      <div className="flex items-start gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-t-full rounded-b-lg bg-accent-soft pt-1 text-accent-text"><CookingPot size={28} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl">
            {request.name}
            {request.quantity > 1 && <span className="ms-2 font-sans text-lg text-tone-text">{number(request.quantity)}×</span>}
          </h2>
          <CustomDetails item={request} />
        </div>
        {mayAddToMenu && (
          <PopupMenu label={`خيارات ${request.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-me-2 -mt-1">
            <button type="button" onClick={onToMenu} className="popup-item">
              <ForkKnife size={20} />
              أضفه إلى القائمة
            </button>
          </PopupMenu>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-dashed border-line-strong pt-4 text-sm text-ink-2">
        <Link href={`/admin/orders/${order.id}`} className="link text-base font-semibold text-ink">الطلب {order.number}</Link>
        <span>{order.customerName}</span>
        <span title={moment(order.createdAt)}>{ago(order.createdAt, now)}</span>
        <span className="ms-auto"><StatusBadge status={order.status} /></span>
      </div>

      {isPricing ? (
        <PriceRow request={request} onClose={() => setIsEditing(false)} />
      ) : (
        <div className="mt-4 flex min-h-11 items-center justify-between gap-4">
          {request.unitPrice === null ? <Badge mood="quiet">بلا سعر</Badge> : <p className="text-xl font-semibold">{money(request.unitPrice)}</p>}
          {mayPrice && !isStopped && <Button look="outline" size="sm" onClick={() => setIsEditing(true)}>عدّل السعر</Button>}
        </div>
      )}
    </article>
  );
}

function PriceRow({ request, onClose }: { request: CustomRequest; onClose: () => void }) {
  const { currency } = useFormats();
  const form = useForm({
    initial: { unitPrice: request.unitPrice },
    save: ({ unitPrice }) => api(`/admin/orders/${request.order.id}/pricing`, { method: 'PATCH', body: { customPrices: [{ itemId: request.id, unitPrice }] } }),
    done: 'حُفظ السعر، وتحدّث إجمالي الطلب',
    onSaved: onClose,
  });
  const { unitPrice } = form.values;
  return (
    <form ref={form.ref} onSubmit={form.submit} className="mt-4 flex items-end gap-2.5">
      <NumberField
        label={request.quantity > 1 ? 'سعر الواحد' : 'سعر الطبق'}
        unit={currency.symbol}
        value={unitPrice}
        onChange={(next) => form.set({ unitPrice: next })}
        error={form.errors['customPrices.0.unitPrice']}
        className="min-w-0 flex-1 sm:max-w-60"
      />
      <Button type="submit" disabled={form.isSaving || unitPrice === null || !form.isDirty}>احفظ السعر</Button>
      {request.unitPrice !== null && <Button look="ghost" onClick={onClose} className="max-sm:hidden">تراجع</Button>}
    </form>
  );
}

function CardsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5 xl:grid-cols-2">
      <span className="sr-only">نحمّل الأطباق</span>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="panel grid gap-4 p-6">
          <span className="skeleton h-7 w-1/2" />
          <span className="skeleton h-4 w-3/4" />
          <span className="skeleton h-12 w-full" />
        </div>
      ))}
    </div>
  );
}
