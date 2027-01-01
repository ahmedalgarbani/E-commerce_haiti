'use client';

import { CheckCircle, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { TotalRow } from '@/components/bill-row';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { Stepper } from '@/components/ui/stepper';
import { useDetails } from '@/features/checkout/details-store';
import { useShop } from '@/features/shop/shop-context';
import { api, ApiError, messageOf } from '@/lib/api/browser';
import type { RestaurantEvent } from '@/lib/api/types';
import { useStored } from '@/lib/use-stored';

interface Booking {
  number: number;
  whatsappUrl: string | null;
}

const MOST_GUESTS = 50;
/** Long enough to read that the booking is safe before WhatsApp takes over the screen. */
const READING_TIME = 1400;

export function BookingForm({ event }: { event: RestaurantEvent }) {
  const router = useRouter();
  const { currency } = useShop().general;
  const { details, remember } = useDetails();
  const [guests, setGuests] = useState(2);
  const [note, setNote] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<{ message: string; fields: Record<string, string> } | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);

  useStored(useDetails.persist);

  const seats = Math.min(event.seatsLeft ?? MOST_GUESTS, MOST_GUESTS);
  if (seats === 0) return <p className="rounded-2xl bg-sunken p-5 text-lg font-medium">اكتملت مقاعد هذه الليلة. تابعنا، نعلن غيرها قريبًا.</p>;
  if (booking) return <Booked booking={booking} />;

  const submit = async (submitted: FormEvent) => {
    submitted.preventDefault();
    setIsSending(true);
    setProblem(null);
    try {
      const saved = await api<Booking>(`/events/${encodeURIComponent(event.slug)}/bookings`, {
        method: 'POST',
        body: { name: details.name, phone: details.phone, guests: Math.min(guests, seats), note },
      });
      setBooking(saved);
      router.refresh();
      if (saved.whatsappUrl) setTimeout(() => location.assign(saved.whatsappUrl!), READING_TIME);
    } catch (error) {
      setProblem({ message: messageOf(error), fields: error instanceof ApiError ? error.fields : {} });
    } finally {
      setIsSending(false);
    }
  };

  const fields = problem?.fields ?? {};
  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 rounded-[2rem] bg-raised p-6 shadow-float md:p-8">
      <h2 className="text-3xl">احجز مقعدك</h2>
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold">كم شخص؟</span>
        <Stepper value={Math.min(guests, seats)} onChange={setGuests} max={seats} label="عدد الأشخاص" />
      </div>
      <TextField label="الاسم" maxLength={60} autoComplete="name" value={details.name} onChange={(e) => remember({ name: e.target.value })} error={fields.name} />
      <TextField
        label="رقم الجوال"
        type="tel"
        dir="ltr"
        className="text-end"
        autoComplete="tel"
        placeholder="77x xxx xxx"
        value={details.phone}
        onChange={(e) => remember({ phone: e.target.value })}
        error={fields.phone}
      />
      <TextField label="ملاحظة" isOptional maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: معنا طفلان" />
      {problem && Object.keys(fields).length === 0 && <p role="alert" className="font-medium text-bad">{problem.message}</p>}
      {event.pricePerGuest !== null && event.pricePerGuest > 0 && (
        <dl className="border-t border-dashed border-line-strong pt-4">
          <TotalRow total={event.pricePerGuest * Math.min(guests, seats)} hasUnpriced={false} currency={currency} />
        </dl>
      )}
      <Button type="submit" size="lg" disabled={isSending}>
        <WhatsappLogo size={23} weight="fill" />
        احجز وافتح الواتساب
      </Button>
      <p className="text-sm text-ink-2">الحجز يُحفظ عندنا أولًا، ثم نؤكده معك ونتفق على الدفع في الواتساب.</p>
    </form>
  );
}

/** The form was taller, so without this a phone would show what comes after the good news. */
const bringIntoView = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'center' });

function Booked({ booking }: { booking: Booking }) {
  return (
    <div ref={bringIntoView} role="status" className="rise grid justify-items-center gap-3 rounded-[2rem] bg-raised p-8 text-center shadow-float">
      <CheckCircle size={64} weight="fill" className="text-good" />
      <h2 className="text-3xl">حجزك رقم {booking.number} محفوظ</h2>
      {booking.whatsappUrl ? (
        <>
          <p className="text-ink-2">نفتح لك الواتساب الآن، أرسل الرسالة الجاهزة لنؤكد المقاعد.</p>
          <a href={booking.whatsappUrl} className="link mt-1 font-semibold text-tone-text">ما انفتح؟ افتحه من هنا</a>
        </>
      ) : (
        <p className="text-ink-2">نتواصل معك على رقمك لتأكيد المقاعد.</p>
      )}
    </div>
  );
}
