import { CalendarBlank, Clock } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Picture } from '@/components/picture';
import { cx } from '@/lib/cx';
import { number, WEEKDAYS } from '@/lib/format';
import { isCutout } from '@/lib/image';
import type { Currency, Menu, Offer } from '@/lib/api/types';
import type { Glass } from '@/lib/theme/theme';
import { Countdown } from './countdown';
import { CouponButton } from './coupon-button';

/** Where tapping an offer leads: the dish itself, its floor of the menu, or the whole menu. */
export function offerLink(offer: Offer, menu: Menu): string {
  const [target] = offer.targetIds;
  if (offer.scope === 'products' && offer.targetIds.length === 1) {
    const dish = menu.categories.flatMap((category) => category.products).find((item) => item.id === target);
    if (dish) return `/menu/${dish.slug}`;
  }
  if (offer.scope === 'categories') {
    const category = menu.categories.find(({ id }) => id === target);
    if (category) return `/menu#${category.slug}`;
  }
  return '/menu';
}

/** The number people look for first. Free delivery has none, so its title does the talking. */
function saving(offer: Offer, currency: Currency): string | null {
  if (offer.kind === 'percent') return `${offer.value}%`;
  return offer.kind === 'amount' ? number(offer.value, currency.decimals) : null;
}

interface Props {
  offer: Offer;
  href: string;
  tone: Glass;
  currency: Currency;
  /** The first pane gets the most room. */
  isLarge?: boolean;
  className?: string;
}

/** One coloured pane of the offers window. */
export function OfferPane({ offer, href, tone, currency, isLarge = false, className }: Props) {
  const amount = saving(offer, currency);
  return (
    <article data-tone={tone} className={cx('group pane relative isolate flex min-h-52 flex-col justify-between overflow-hidden bg-tone p-6 text-on-tone md:p-8', className)}>
      {offer.image && (
        <Picture
          src={offer.image}
          alt=""
          sizes={isLarge ? '(min-width: 48rem) 34rem, 70vw' : '(min-width: 48rem) 18rem, 50vw'}
          className={cx(
            'absolute -z-10 transition duration-700 ease-soft group-hover:rotate-12',
            !isCutout(offer.image) && 'rounded-full object-cover',
            isLarge ? '-end-[16%] -bottom-[18%] w-[72%] md:-end-[10%] md:-bottom-[14%] md:w-[68%]' : '-end-[14%] -bottom-[30%] w-[54%]',
          )}
        />
      )}
      <div>
        {amount && (
          <p className="mb-3 leading-none">
            <span className={cx('block font-semibold', isLarge ? 'text-xl' : 'text-base')}>خصم {offer.kind === 'amount' && currency.symbol}</span>
            <span className={cx('mt-1.5 block font-display font-bold', isLarge ? 'text-7xl md:text-[7rem]' : 'text-5xl')}>{amount}</span>
          </p>
        )}
        <h3 className={cx('max-w-[16ch]', isLarge || !amount ? 'text-3xl md:text-4xl' : 'text-2xl')}>
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">{offer.title}</Link>
        </h3>
        <p className={cx('mt-1.5 opacity-90', isLarge ? 'max-w-[32ch]' : 'max-w-[24ch] text-sm')}>{offer.description}</p>
      </div>
      <div className={cx('mt-5 flex gap-x-5 gap-y-2.5 text-sm font-medium', isLarge ? 'flex-wrap items-center max-md:max-w-[48%]' : 'max-w-[64%] flex-col items-start')}>
        {offer.code && <CouponButton code={offer.code} />}
        {offer.endsAt && (
          <span className="flex items-center gap-1.5">
            <Clock size={18} weight="bold" />
            <Countdown until={offer.endsAt} />
          </span>
        )}
        {offer.weekdays.length > 0 && (
          <span className="flex items-center gap-1.5">
            <CalendarBlank size={18} weight="bold" />
            {offer.isRunningToday ? 'يعمل اليوم' : `كل ${offer.weekdays.map((day) => WEEKDAYS[day]).join(' و')}`}
          </span>
        )}
      </div>
    </article>
  );
}
