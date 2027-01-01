import { Pepper, Star } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { EmptyPlate } from '@/components/empty-plate';
import { Picture } from '@/components/picture';
import { cx } from '@/lib/cx';
import type { Course, Currency, MenuItem } from '@/lib/api/types';
import { hours } from '@/lib/format';
import { isCutout } from '@/lib/image';
import type { Glass } from '@/lib/theme/theme';
import { AddButton } from './add-button';
import { Price } from './price';

interface Props {
  item: MenuItem;
  course: Course;
  tone: Glass;
  currency: Currency;
  isUrgent?: boolean;
}

/** One small window of the house. When the dish runs out, its shutters are closed. */
export function ProductCard({ item, course, tone, currency, isUrgent }: Props) {
  const picture = item.images[0] ?? null;
  const badge = keystone(item);
  return (
    <article className="group relative flex min-w-0 flex-col" data-tone={tone} data-dish={item.id}>
      <div className="relative">
        <div className={cx('card-window relative aspect-[1/1.06] overflow-hidden rounded-t-full', !item.isOrderable && 'shutters-closed')}>
          {picture ? (
            <ViewTransition name={`dish-${item.id}`} share="dish" default="none">
              <Picture
                src={picture}
                alt={item.name}
                sizes="(min-width: 64rem) 17rem, (min-width: 40rem) 30vw, 46vw"
                isUrgent={isUrgent}
                className={cx(
                  'absolute transition duration-500 ease-soft',
                  isCutout(picture) ? 'inset-x-[5%] bottom-[4%] h-[82%] w-[90%] object-contain group-hover:-translate-y-1 group-hover:scale-106 group-hover:rotate-3' : 'inset-0 size-full object-cover group-hover:scale-105',
                )}
              />
            </ViewTransition>
          ) : (
            <EmptyPlate className="absolute inset-x-[14%] bottom-[9%] w-[72%]" />
          )}
          {!item.isOrderable && (
            <>
              <span className="shutter shutter-right" />
              <span className="shutter shutter-left" />
            </>
          )}
        </div>
        <div className="window-sill" />
        {badge && (
          <span className="absolute inset-x-0 -top-2 mx-auto w-fit rounded-b-xl rounded-t-sm bg-ink px-3.5 py-1 font-display text-sm font-semibold text-wall shadow-float">{badge}</span>
        )}
        {item.isOrderable && (
          <div className="absolute end-2.5 -bottom-3.5 z-10">
            <AddButton item={item} course={course} />
          </div>
        )}
      </div>

      <h3 className="mt-5 text-xl leading-tight">
        <Link href={`/menu/${item.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {item.name}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-2">{item.summary}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2">
        <Price final={item.finalPrice} full={item.price} currency={currency} className="text-lg" />
        <span className="flex items-center gap-2 text-sm text-ink-2">
          {item.spiceLevel > 0 && <Spice level={item.spiceLevel} />}
          {item.rating && (
            <span className="flex items-center gap-1">
              <Star size={15} weight="fill" className="text-accent-text" />
              {item.rating.average.toFixed(1)}
              <span className="sr-only">من 5</span>
            </span>
          )}
        </span>
      </div>
    </article>
  );
}

/** The one thing worth saying at the top of the arch. */
function keystone(item: MenuItem): string | null {
  if (!item.isOrderable) return 'نفد اليوم';
  if (item.remaining) return `باقي ${item.remaining}`;
  if (item.offer) return item.offer.kind === 'percent' ? `خصم ${item.offer.value}%` : 'عرض';
  if (item.leadHours > 0) return `قبلها بـ${hours(item.leadHours)}`;
  return null;
}

export function Spice({ level }: { level: number }) {
  return (
    <span className="flex text-primary-text" role="img" aria-label={`حار ${level} من 3`}>
      {Array.from({ length: level }, (_, i) => (
        <Pepper key={i} size={16} weight="fill" className="-ms-1 first:ms-0" />
      ))}
    </span>
  );
}
