import { CaretLeft, Clock, MapPin, Ticket } from '@phosphor-icons/react/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArchWindow } from '@/components/arch-window';
import { StructuredData } from '@/components/structured-data';
import { BookingForm } from '@/features/events/booking-form';
import { getEvent, getStorefront } from '@/lib/api/server';
import { clock, longDate, money } from '@/lib/format';
import { eventData, linkCard, trailData } from '@/lib/seo';
import { snippet } from '@/lib/snippet';

interface Props {
  params: Promise<{ slug: string }>;
}

const find = async (params: Props['params']) => getEvent(decodeURIComponent((await params).slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [event, shop] = await Promise.all([find(params), getStorefront()]);
  if (!event) return {};
  const { timeZone, currency } = shop.general;
  const description = snippet(
    event.summary || event.description,
    `${longDate(event.startsAt, timeZone)} الساعة ${clock(event.startsAt, timeZone)}${event.location && ` في ${event.location}`}`,
    event.pricePerGuest !== null && `${money(event.pricePerGuest, currency)} للشخص`,
    'احجز مقعدك من الموقع',
  );
  return {
    title: event.title,
    description,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: { title: event.title, description, images: linkCard(shop, event.image) },
  };
}

export default async function EventPage({ params }: Props) {
  const event = await find(params);
  if (!event) notFound();
  const shop = await getStorefront();
  const { timeZone, currency } = shop.general;

  return (
    <div data-tone="secondary" className="bricks pt-6 md:pt-9">
      <StructuredData data={eventData(event, shop)} />
      <StructuredData data={trailData([['الفعاليات', '/events'], [event.title, `/events/${event.slug}`]])} />
      <nav aria-label="مسار الصفحة" className="shell mb-6 flex items-center gap-1.5 text-ink-2">
        <Link href="/events" className="link">الفعاليات</Link>
        <CaretLeft size={14} weight="bold" />
        <span>{event.title}</span>
      </nav>
      <div className="shell grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <h1 className="text-5xl md:text-7xl">{event.title}</h1>
          <p className="mt-4 text-xl text-ink-2">{event.summary}</p>
          <ul className="mt-7 grid gap-3 text-lg font-medium">
            <li className="flex items-center gap-3">
              <Clock size={25} className="shrink-0 text-tone-text" />
              <span>
                <time dateTime={event.startsAt}>{longDate(event.startsAt, timeZone)}، {clock(event.startsAt, timeZone)}</time>
                {event.endsAt && ` إلى ${clock(event.endsAt, timeZone)}`}
              </span>
            </li>
            {event.location && <li className="flex items-center gap-3"><MapPin size={25} className="shrink-0 text-tone-text" />{event.location}</li>}
            <li className="flex items-center gap-3">
              <Ticket size={25} className="shrink-0 text-tone-text" />
              {event.pricePerGuest ? `${money(event.pricePerGuest, currency)} للشخص` : 'الدخول مجاني'}
            </li>
          </ul>
          {event.description && <p className="mt-8 max-w-prose text-lg leading-loose whitespace-pre-line">{event.description}</p>}
          {event.image && (
            <div className="mt-12 hidden w-72 lg:block">
              <ArchWindow tone="secondary" pattern="peacock" picture={event.image} sizes="18rem" className="aspect-[10/14]" />
            </div>
          )}
        </div>
        <div className="lg:sticky lg:top-28">
          {event.hasEnded ? (
            <p className="rounded-2xl bg-sunken p-5 text-lg font-medium">انتهت هذه الفعالية. شكرًا لكل من حضر.</p>
          ) : event.bookingEnabled ? (
            <BookingForm event={event} />
          ) : (
            <p className="rounded-2xl bg-sunken p-5 text-lg font-medium">الحضور مفتوح للجميع دون حجز.</p>
          )}
        </div>
      </div>
    </div>
  );
}
