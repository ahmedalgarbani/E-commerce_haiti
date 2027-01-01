'use client';

import { CurrencyCircleDollar, NotePencil, Receipt, Tag, WhatsappLogo } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { useSend } from '../data';
import { useCan, useFormats } from '../session';
import type { OrderDetail, OrderMovement } from '../types';
import { STATUS } from './status';

const SIGNS: Record<Exclude<OrderMovement['type'], 'status'>, { icon: Icon; title: string }> = {
  whatsapp: { icon: WhatsappLogo, title: 'فتح العميل الواتساب' },
  payment: { icon: CurrencyCircleDollar, title: 'الدفع' },
  pricing: { icon: Tag, title: 'تعديل الطلب' },
  note: { icon: NotePencil, title: 'ملاحظة داخلية' },
};

export function signOf({ type, fromStatus, toStatus }: Pick<OrderMovement, 'type' | 'fromStatus' | 'toStatus'>): { icon: Icon; title: string } {
  if (type !== 'status') return SIGNS[type];
  return fromStatus && toStatus ? { icon: STATUS[toStatus].icon, title: STATUS[toStatus].label } : { icon: Receipt, title: 'سُجّل الطلب' };
}

/** Everything that happened to the order, newest first: what, who and when. */
export function Timeline({ order }: { order: OrderDetail }) {
  const { moment } = useFormats();
  const mayWrite = useCan('orders.manage');
  const moves = order.movements.toReversed();
  return (
    <section aria-label="حركة الطلب" className="panel p-5 md:p-7">
      <h2 className="text-2xl">حركة الطلب</h2>
      {mayWrite && <NoteForm orderId={order.id} />}
      <ol className="mt-6">
        {moves.map((move, i) => {
          const { icon: Sign, title } = signOf(move);
          const isLast = i === moves.length - 1;
          return (
            <li key={move.id} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && <span className="absolute inset-y-0 start-[1.1875rem] w-0.5 bg-line" />}
              <span className={cx('relative grid h-11 w-10 shrink-0 place-items-center rounded-t-full rounded-b-md', i === 0 ? 'bg-tone text-on-tone' : 'bg-sunken text-ink-2')}>
                <Sign size={19} weight={i === 0 ? 'fill' : 'regular'} className="mt-1" />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="font-semibold">{title}</p>
                {(move.type === 'payment' || move.type === 'pricing') && <p>{move.summary}</p>}
                {move.note && <p className="text-ink-2">{move.type === 'note' ? move.note : `«${move.note}»`}</p>}
                <p className="text-sm text-ink-2">{move.actorName}، {moment(move.createdAt)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function NoteForm({ orderId }: { orderId: string }) {
  const [note, setNote] = useState('');
  const add = useSend(() => api(`/admin/orders/${orderId}/notes`, { method: 'POST', body: { note } }), { done: 'أُضيفت الملاحظة', onDone: () => setNote('') });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (note.trim()) add.mutate();
  };
  return (
    <form onSubmit={submit} className="mt-4 flex gap-2">
      <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} aria-label="ملاحظة داخلية" placeholder="اكتب ملاحظة لزملائك، لا يراها العميل" className="h-12 min-w-0 flex-1 rounded-xl bg-sunken px-4 outline-none placeholder:text-ink-3 focus:ring-3 focus:ring-secondary-text" />
      <Button type="submit" look="soft" disabled={add.isPending || !note.trim()}>أضف</Button>
    </form>
  );
}
