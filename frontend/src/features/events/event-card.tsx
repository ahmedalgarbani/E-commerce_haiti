import { Clock, MapPin, Ticket } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Picture } from '@/components/picture';
import { Qamariya } from '@/components/qamariya/qamariya';
import { cx } from '@/lib/cx';
import { clock, dayParts, money, plural, SEATS } from '@/lib/format';
import { isCutout } from '@/lib/image';
import { patternAt, toneAt } from '@/lib/tones';
import type { RestaurantEvent, Settings } from '@/lib/api/types';

interface Props {
  event: RestaurantEvent;
  index: number;
  general: Settings['general'];
}

/** A night at the restaurant: the date carries the card, set like the moon in its window. */
export function EventCard({ event, index, general: { timeZone, currency } }: Props) {
  const { weekday, day, month } = dayParts(event.startsAt, timeZone);
  return (
    <article data-tone={toneAt(index + 2)} className="group relative grid grid-cols-[6.5rem_1fr] gap-5 sm:grid-cols-[9rem_1fr] sm:gap-7">
      <time dateTime={event.startsAt} className="window self-start text-center">
        <span className="window-frame">
          <span className="window-glass lit block"><Qamariya pattern={patternAt(index + 1)} turn={index} /></span>
          <span className="window-beam" />
          <span className="window-opening grid place-items-center gap-0.5 py-4 text-on-tone sm:py-6">
            <span className="text-sm font-medium">{weekday}</span>
            <span className="font-display text-5xl leading-none font-bold sm:text-6xl">{day}</span>
            <span className="font-display text-lg">{month}</span>
          </span>
        </span>
        <span className="window-sill" />
      </time>
      <div className="min-w-0 self-center">
        <h3 className="text-2xl sm:text-3xl">
          <Link href={`/events/${event.slug}`} className="transition after:absolute after:inset-0 after:content-[''] group-hover:text-tone-text">{event.title}</Link>
        </h3>
        <p className="mt-1.5 text-ink-2">{event.summary}</p>
        <ul className="mt-3 grid gap-1.5 text-sm font-medium">
          <li className="flex items-center gap-2"><Clock size={18} className="text-tone-text" />{clock(event.startsAt, timeZone)}</li>
          {event.location && <li className="flex items-center gap-2"><MapPin size={18} className="text-tone-text" />{event.location}</li>}
          {event.pricePerGuest !== null && event.pricePerGuest > 0 && (
            <li className="flex items-center gap-2"><Ticket size={18} className="text-tone-text" />{money(event.pricePerGuest, currency)} للشخص</li>
          )}
        </ul>
        <Seats event={event} />
      </div>
    </article>
  );
}

const FEW_SEATS = 12;

export function Seats({ event }: { event: RestaurantEvent }) {
  if (!event.bookingEnabled || event.seatsLeft === null) return null;
  const isFull = event.seatsLeft === 0;
  return (
    <p className={cx('mt-3 w-fit rounded-full px-3.5 py-1 text-sm font-semibold', isFull ? 'bg-sunken text-ink-2' : 'bg-tone-soft text-tone-text')}>
      {isFull ? 'اكتملت المقاعد' : event.seatsLeft <= FEW_SEATS ? `باقي ${plural(event.seatsLeft, SEATS)} فقط` : 'الحجز مفتوح'}
    </p>
  );
}

export function EventPicture({ src, className }: { src: string; className?: string }) {
  return <Picture src={src} alt="" sizes="(min-width: 48rem) 34rem, 90vw" className={cx(className, !isCutout(src) && 'rounded-3xl object-cover')} isUrgent />;
}
