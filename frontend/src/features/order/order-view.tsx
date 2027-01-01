'use client';

import { CircleNotch, ForkKnife, Star, WhatsappLogo } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BillRow, TotalRow } from '@/components/bill-row';
import { Picture } from '@/components/picture';
import { useMoney, useShop } from '@/features/shop/shop-context';
import { api } from '@/lib/api/browser';
import type { TrackedItem, TrackedOrder } from '@/lib/api/types';
import { dateAndTime, PEOPLE, plural } from '@/lib/format';
import { whatsappLink } from '@/lib/whatsapp';
import { OrderWindows } from './order-windows';
import { isOver, storyOf } from './progress';
import { ReorderButton } from './reorder-button';

const REFRESH_EVERY = 20_000;
/** Long enough to read that the order is safe, short enough not to feel like waiting. */
const PAUSE_BEFORE_WHATSAPP = 1700;

/** Orders already handed over from this tab, so going back never opens WhatsApp a second time. */
const handedOver = new Set<string>();

interface Props {
  initial: TrackedOrder;
  /** Straight from checkout: WhatsApp opens by itself. */
  isFresh: boolean;
  /** Page of each dish that is still on the menu. */
  slugs: Record<string, string>;
}

export function OrderView({ initial, isFresh, slugs }: Props) {
  const order = useLive(initial);
  const isLeaving = useHandover(order, isFresh);
  const { general, contact } = useShop();
  const money = useMoney();
  const { title, text } = storyOf(order, general.timeZone);
  const question = contact.whatsapp && whatsappLink(contact.whatsapp, `السلام عليكم، عندي سؤال عن الطلب رقم ${order.number}`);

  return (
    <div className="bricks pt-8 md:pt-14">
      <section className="shell" aria-live="polite">
        <h1 className="text-5xl md:text-7xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-2 md:text-xl">{text}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {order.whatsappUrl && (
            <a href={order.whatsappUrl} target="_blank" rel="noopener" onClick={() => markOpened(order.token)} className="whatsapp-button">
              {isLeaving ? <CircleNotch size={27} className="animate-spin" /> : <WhatsappLogo size={28} weight="fill" />}
              {isLeaving ? 'نفتح لك الواتساب…' : 'أرسل الطلب في الواتساب'}
            </a>
          )}
          {isOver(order.status) && <ReorderButton order={order} size="lg" />}
          {order.status !== 'pending' && question && (
            <a href={question} target="_blank" rel="noopener" className="inline-flex min-h-14 items-center gap-2.5 rounded-2xl border-[1.5px] border-line-strong px-6 font-semibold transition hover:border-ink">
              <WhatsappLogo size={23} weight="bold" />
              اسأل عن الطلب
            </a>
          )}
        </div>
      </section>

      <div className="shell mt-14 max-w-5xl md:mt-16">
        <OrderWindows order={order} timeZone={general.timeZone} />
      </div>

      <div className="shell mt-16 grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="items-title">
          <h2 id="items-title" className="mb-5 text-3xl">على السفرة</h2>
          <ul className="grid gap-5">
            {order.items.map((item) => (
              <OrderedItem
                key={item.id}
                item={item}
                rateHref={order.status === 'completed' && item.productId && slugs[item.productId] ? `/menu/${slugs[item.productId]}?rate=${order.token}#reviews` : null}
              />
            ))}
          </ul>
        </section>

        <section aria-label="الحساب والتفاصيل" className="rounded-[2rem] bg-raised p-6 shadow-float md:p-8">
          <p className="font-display text-2xl font-semibold">طلب رقم {order.number}</p>
          <dl className="mt-5 grid gap-2.5">
            <BillRow label="الأصناف">{money(order.subtotal)}</BillRow>
            {order.discount > 0 && <BillRow label="الخصم" className="text-good">−{money(order.discount)}</BillRow>}
            {order.type === 'delivery' && <BillRow label="التوصيل">{order.deliveryFee > 0 ? money(order.deliveryFee) : 'علينا'}</BillRow>}
            {order.adjustment !== 0 && <BillRow label="حسب الاتفاق">{order.adjustment > 0 ? '+' : '−'}{money(Math.abs(order.adjustment))}</BillRow>}
            <TotalRow total={order.total} hasUnpriced={order.hasUnpricedItems} currency={general.currency} className="border-t border-dashed border-line-strong pt-3" />
            {order.paymentStatus === 'paid' && <BillRow label="الدفع" className="font-medium text-good">مدفوع</BillRow>}
            {order.paymentStatus === 'partial' && <BillRow label="الدفع">مدفوع جزء منه</BillRow>}
          </dl>

          <dl className="mt-6 grid gap-3 border-t border-line pt-5">
            <Detail label="الاستلام">{[order.typeLabel, order.zoneName].filter(Boolean).join('، ')}</Detail>
            <Detail label="العنوان">{order.addressDetails}</Detail>
            <Detail label="الطاولة">{order.tableNumber}</Detail>
            <Detail label="الموعد">{order.scheduledFor && dateAndTime(order.scheduledFor, general.timeZone)}</Detail>
            <Detail label="سُجّل">{dateAndTime(order.createdAt, general.timeZone)}</Detail>
            <Detail label="ملاحظتك">{order.note}</Detail>
          </dl>
        </section>
      </div>
    </div>
  );
}

function OrderedItem({ item, rateHref }: { item: TrackedItem; rateHref: string | null }) {
  const money = useMoney();
  const picture = item.image ?? (item.kind === 'custom' ? '/art/cut-pot/1200.webp' : null);
  const about = item.custom
    ? [item.custom.ingredients.join('، '), item.custom.details, `يكفي ${plural(item.custom.servings, PEOPLE)}`]
    : [item.options.map((option) => option.choice).join('، ')];
  return (
    <li className="flex items-start gap-4">
      <div className="size-18 shrink-0">
        {picture ? <Picture src={picture} alt="" sizes="5rem" className="size-full rounded-2xl object-contain" /> : <span className="grid size-full place-items-center rounded-2xl bg-sunken text-ink-3"><ForkKnife size={30} /></span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl font-semibold">
          {item.name}
          {item.quantity > 1 && <span className="ms-2 text-tone-text">×{item.quantity}</span>}
        </p>
        {about.filter(Boolean).map((line) => <p key={line} className="text-ink-2">{line}</p>)}
        {item.note && <p className="text-ink-2">«{item.note}»</p>}
        {rateHref && (
          <Link href={rateHref} className="mt-1.5 inline-flex min-h-10 items-center gap-1.5 font-semibold text-tone-text">
            <Star size={19} weight="fill" />
            <span className="link">قيّم الصنف</span>
          </Link>
        )}
      </div>
      <p className="shrink-0 pt-0.5 font-medium">{item.unitPrice === null ? 'يُتفق عليه' : money(item.unitPrice * item.quantity)}</p>
    </li>
  );
}

function Detail({ label, children }: { label: string; children: string | null }) {
  if (!children) return null;
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}

const markOpened = (token: string) => void api(`/orders/${token}/whatsapp`, { method: 'POST', keepalive: true }).catch(() => undefined);

/** Follows the order while the page is being looked at. */
function useLive(initial: TrackedOrder): TrackedOrder {
  const [order, setOrder] = useState(initial);
  const isDone = isOver(order.status);

  useEffect(() => {
    if (isDone) return;
    const refresh = async () => {
      if (document.hidden) return;
      // A missed turn is no loss; the next one is seconds away.
      await api<TrackedOrder>(`/orders/${initial.token}`).then(setOrder, () => undefined);
    };
    const timer = setInterval(refresh, REFRESH_EVERY);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [initial.token, isDone]);

  return order;
}

/** The order is saved by now. Opens WhatsApp with its message, once. */
function useHandover({ token, whatsappUrl }: TrackedOrder, isFresh: boolean): boolean {
  const [isLeaving, setIsLeaving] = useState(isFresh && whatsappUrl !== null && !handedOver.has(token));

  useEffect(() => {
    if (!isLeaving || !whatsappUrl) return;
    const timer = setTimeout(() => {
      handedOver.add(token);
      // Coming back from WhatsApp must land on the order, not open WhatsApp again.
      history.replaceState(null, '', `/order/${token}`);
      markOpened(token);
      setIsLeaving(false);
      location.href = whatsappUrl;
    }, PAUSE_BEFORE_WHATSAPP);
    return () => clearTimeout(timer);
  }, [isLeaving, token, whatsappUrl]);

  return isLeaving;
}
