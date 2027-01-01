'use client';

import { CircleNotch, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ClosedWindow } from '@/components/closed-window';
import { Money } from '@/components/money';
import { Button, ButtonLink } from '@/components/ui/button';
import { SelectField, TextArea, TextField } from '@/components/ui/field';
import { useHistory } from '@/features/order/history-store';
import { useMoney, useShop } from '@/features/shop/shop-context';
import { estimate, toBasketItems } from '@/features/tray/tray';
import { useTray } from '@/features/tray/tray-store';
import { useQuote } from '@/features/tray/use-quote';
import { api, ApiError, messageOf } from '@/lib/api/browser';
import type { OrderType, Receipt } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { minutes } from '@/lib/format';
import { opensAt } from '@/lib/opening';
import { useStored } from '@/lib/use-stored';
import { uuid } from '@/lib/uuid';
import { useDetails, type CustomerDetails } from './details-store';
import { LocationButton, type Coordinates } from './location-button';
import { ORDER_TYPES, typesOffered } from './order-types';
import { SchedulePicker } from './schedule-picker';
import { Summary } from './summary';

type Fields = Record<string, string>;

/** Everything the restaurant needs, on one page. Saving the order comes first; WhatsApp opens after it. */
export function CheckoutForm() {
  const router = useRouter();
  const shop = useShop();
  const money = useMoney();
  const { ordering, zones, openState, general } = shop;
  const { lines, coupon, clear } = useTray();
  const { details, remember } = useDetails();
  const isReady = [useStored(useTray.persist), useStored(useDetails.persist), useStored(useHistory.persist)].every(Boolean);
  const offered = typesOffered(ordering);

  const [type, setType] = useState<OrderType>(offered[0] ?? 'pickup');
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [fields, setFields] = useState<Fields>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  /** The same order sent twice carries the same key, so a shaky connection never makes two orders. */
  const attempt = useRef({ body: '', key: '' });

  const zone = zones.find(({ id }) => id === details.zoneId) ?? null;
  const { quote, problem: quoteProblem, isLoading } = useQuote(lines, { type, zoneId: type === 'delivery' ? (zone?.id ?? null) : null, couponCode: coupon });
  const leadHours = quote?.leadHours ?? 0;
  const food = quote ? quote.subtotal - quote.itemDiscount : estimate(lines);
  const minimum = Math.max(ordering.minOrder, type === 'delivery' ? (zone?.minOrder ?? 0) : 0);
  const missing = quote && !quote.hasUnpricedItems ? Math.max(0, minimum - food) : 0;
  const hasUnavailable = quote?.lines.some((line) => line.problem) ?? false;

  const settle = (name: string) => setFields((current) => Object.fromEntries(Object.entries(current).filter(([field]) => field !== name)));
  const change = (name: keyof CustomerDetails, value: string) => {
    remember({ [name]: value });
    settle(name);
  };
  const report = (found: Fields) => {
    setFields(found);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
  };

  if (!isReady) return <div className="min-h-[70dvh]" />;
  if (lines.length === 0) {
    return (
      <ClosedWindow title="سفرتك فارغة" text="أضف شيئًا من القائمة، ثم ارجع لتكمل الطلب.">
        <ButtonLink href="/menu">افتح القائمة</ButtonLink>
        <ButtonLink href="/custom" look="outline">اطلب على كيفك</ButtonLink>
      </ClosedWindow>
    );
  }
  if (!ordering.isAccepting || (!openState.isOpen && !ordering.acceptWhenClosed)) {
    const opens = openState.changesAt && !openState.isOpen ? `نفتح ${opensAt(openState.changesAt, general.timeZone)}. ` : '';
    return (
      <ClosedWindow title="ما نستقبل طلبات الآن" text={`${ordering.pausedMessage || opens}سفرتك محفوظة في هذا الجهاز إلى أن ترجع.`}>
        <ButtonLink href="/menu">تصفّح القائمة</ButtonLink>
      </ClosedWindow>
    );
  }

  const check = (): Fields => {
    const found: Fields = {};
    if (details.name.trim().length < 2) found.name = 'اكتب اسمك حتى نناديك به';
    if (details.phone.replace(/\D/g, '').length < 6) found.phone = 'نحتاج رقمك لنؤكد الطلب';
    if (type === 'delivery' && !zone) found.zoneId = 'اختر منطقتك لنحسب التوصيل';
    if (type === 'delivery' && details.addressDetails.trim().length < 4 && !location) found.addressDetails = 'اكتب العنوان أو أرفق موقعك';
    if (leadHours > 0 && !scheduledFor) found.scheduledFor = 'اختر اليوم والساعة';
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setProblem(null);
    const found = check();
    if (Object.keys(found).length > 0) return report(found);

    const isDelivery = type === 'delivery';
    const order = {
      type,
      name: details.name,
      phone: details.phone,
      zoneId: isDelivery ? zone!.id : null,
      addressDetails: isDelivery ? details.addressDetails : '',
      landmark: isDelivery ? details.landmark : '',
      location: isDelivery ? location : null,
      tableNumber: type === 'dine_in' ? tableNumber : '',
      scheduledFor,
      note,
      couponCode: coupon,
      items: toBasketItems(lines),
    };
    const body = JSON.stringify(order);
    if (attempt.current.body !== body) attempt.current = { body, key: uuid() };

    setIsSending(true);
    try {
      const receipt = await api<Receipt>('/orders', { method: 'POST', body: { ...order, requestKey: attempt.current.key } });
      useHistory.getState().remember({ token: receipt.token, number: receipt.number });
      router.replace(`/order/${receipt.token}?open=1`);
      // The tray empties once the next page is on its way, so "your tray is empty" never flashes.
      setTimeout(clear, 1200);
    } catch (error) {
      report(error instanceof ApiError ? error.fields : {});
      setProblem(messageOf(error));
      setIsSending(false);
    }
  };

  const isBlocked = isSending || hasUnavailable || missing > 0;
  return (
    <form ref={form} onSubmit={submit} noValidate className="shell grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="grid grid-cols-1 gap-12">
        {!openState.isOpen && openState.changesAt && (
          <p className="rounded-2xl bg-warn-soft px-5 py-4 font-medium">
            المطعم مغلق الآن. سجّل طلبك، ونبدأ به عندما نفتح {opensAt(openState.changesAt, general.timeZone)}.
          </p>
        )}

        {offered.length > 1 && (
          <Part title="كيف تستلمه؟">
            <div className="grid gap-3 sm:grid-cols-3">
              {offered.map((option) => {
                const { label, hint, icon: TypeIcon } = ORDER_TYPES[option];
                const isChosen = option === type;
                return (
                  <label key={option} className={cx('flex items-center gap-4 rounded-2xl p-4 transition has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary-text sm:flex-col sm:items-start', isChosen ? 'bg-tone text-on-tone' : 'bg-raised shadow-float hover:text-tone-text')}>
                    <input type="radio" name="type" value={option} checked={isChosen} onChange={() => setType(option)} className="sr-only" />
                    <TypeIcon size={34} weight={isChosen ? 'fill' : 'regular'} />
                    <span>
                      <span className="block font-display text-xl font-semibold">{label}</span>
                      <span className="text-sm opacity-85">{hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </Part>
        )}

        <Part title="لمن الطلب؟">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="الاسم" autoComplete="name" maxLength={60} value={details.name} onChange={(e) => change('name', e.target.value)} error={fields.name} />
            <TextField
              label="رقم الجوال"
              hint="نؤكد عليه الطلب في الواتساب"
              type="tel"
              dir="ltr"
              className="text-end"
              autoComplete="tel"
              maxLength={25}
              placeholder="77x xxx xxx"
              value={details.phone}
              onChange={(e) => change('phone', e.target.value)}
              error={fields.phone}
            />
            {type === 'dine_in' && <TextField label="رقم الطاولة" isOptional maxLength={12} value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} />}
          </div>
        </Part>

        {type === 'delivery' && (
          <Part title="وين نوصله؟">
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField label="المنطقة" value={zone?.id ?? ''} onChange={(e) => change('zoneId', e.target.value)} error={fields.zoneId} hint={zone ? `${zone.fee > 0 ? money(zone.fee) : 'التوصيل مجاني'}${zone.etaMinutes > 0 ? `، ويصل خلال ${minutes(zone.etaMinutes)}` : ''}` : undefined}>
                <option value="" disabled>اختر منطقتك</option>
                {zones.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </SelectField>
              <TextField label="أقرب معلم" isOptional maxLength={150} placeholder="مثال: خلف مسجد الصالح" value={details.landmark} onChange={(e) => change('landmark', e.target.value)} />
              <TextArea label="العنوان" rows={2} maxLength={300} placeholder="الحي، الشارع، رقم البيت أو لونه" value={details.addressDetails} onChange={(e) => change('addressDetails', e.target.value)} error={fields.addressDetails} wrapperClassName="sm:col-span-2" />
              <LocationButton
                value={location}
                onChange={(found) => {
                  setLocation(found);
                  settle('addressDetails');
                }}
              />
            </div>
          </Part>
        )}

        {(ordering.allowScheduling || leadHours > 0) && (
          <Part title="متى؟">
            <SchedulePicker
              value={scheduledFor}
              onChange={(at) => {
                setScheduledFor(at);
                settle('scheduledFor');
              }}
              leadHours={leadHours}
              error={fields.scheduledFor}
            />
          </Part>
        )}

        <Part title="شيء أخير؟">
          <TextArea label="ملاحظة على الطلب" isOptional maxLength={500} placeholder="مثال: اتصل قبل الوصول، الجرس لا يعمل" value={note} onChange={(e) => setNote(e.target.value)} />
        </Part>
      </div>

      <aside aria-label="ملخص الطلب" className="rounded-[2rem] bg-raised p-6 shadow-float md:p-8 lg:sticky lg:top-28">
        <Summary lines={lines} quote={quote} type={type} hasZone={zone !== null} />
        {missing > 0 && <p className="mt-4 font-medium text-warn">باقي {money(missing)} لتصل إلى الحد الأدنى للطلب ({money(minimum)}).</p>}
        {(problem ?? quoteProblem) && <p role="alert" className="mt-4 font-medium text-bad">{problem ?? quoteProblem}</p>}
        <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-line max-lg:bg-raised max-lg:px-4 max-lg:pt-3 max-lg:pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:mt-6">
          <Button type="submit" size="lg" disabled={isBlocked} className="w-full">
            {isSending ? <CircleNotch size={24} className="animate-spin" /> : <WhatsappLogo size={25} weight="fill" />}
            {isSending ? 'نسجّل طلبك…' : 'سجّل الطلب'}
            {!isSending && <span className="-ms-1 max-[27rem]:hidden">وافتح الواتساب</span>}
            {!isSending && !quote?.hasUnpricedItems && <Money amount={quote?.total ?? estimate(lines)} currency={general.currency} className={cx('lg:hidden', isLoading && 'opacity-60')} />}
          </Button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink-2">نحفظ طلبك عندنا أولًا، ثم نفتح لك الواتساب برسالة جاهزة ترسلها لنا، ونتفق فيها على الدفع.</p>
      </aside>
    </form>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-3xl">{title}</h2>
      {children}
    </section>
  );
}
