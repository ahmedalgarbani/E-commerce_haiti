import type { Metadata } from 'next';
import { ClosedWindow } from '@/components/closed-window';
import { PageHead } from '@/components/page-head';
import { ButtonLink } from '@/components/ui/button';
import { EventCard } from '@/features/events/event-card';
import { getEvents, getStorefront } from '@/lib/api/server';

export const metadata: Metadata = {
  title: 'الفعاليات والأمسيات',
  description: 'أمسيات وورش طبخ في المطعم. احجز مقعدك مباشرة دون حساب.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const [events, { general }] = await Promise.all([getEvents(), getStorefront()]);
  if (events.length === 0) {
    return (
      <ClosedWindow title="ما فيه فعاليات قريبة" text="ننشر هنا موعد كل أمسية وورشة جديدة.">
        <ButtonLink href="/menu">افتح القائمة</ButtonLink>
      </ClosedWindow>
    );
  }
  return (
    <>
      <PageHead title="ليالينا">أمسيات وورش في المطعم. احجز مقعدك الآن، ونؤكده معك في الواتساب.</PageHead>
      <div className="shell grid gap-x-16 gap-y-14 lg:grid-cols-2">
        {events.map((event, i) => (
          <EventCard key={event.id} event={event} index={i} general={general} />
        ))}
      </div>
    </>
  );
}
