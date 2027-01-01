import { OfferPane, offerLink } from '@/features/offers/offer-pane';
import { cx } from '@/lib/cx';
import { toneAt } from '@/lib/tones';
import type { Currency, Menu, Offer } from '@/lib/api/types';
import { SectionHead } from './section-head';

/** How the panes share the window for one, two, three or four offers: [grid, first pane, last pane]. */
const LEADING: Record<number, [string, string, string]> = {
  1: ['', '', ''],
  2: ['md:grid-cols-[3fr_2fr]', '', ''],
  3: ['md:grid-cols-[3fr_2fr] md:grid-rows-2', 'md:row-span-2', ''],
  4: ['md:grid-cols-[5fr_3fr_3fr] md:grid-rows-2', 'md:row-span-2', 'md:col-span-2'],
};

export function OffersWindow({ offers, menu, currency }: { offers: Offer[]; menu: Menu; currency: Currency }) {
  const shown = offers.slice(0, 4);
  if (shown.length === 0) return null;
  const [grid, first, last] = LEADING[shown.length]!;
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="offers-title">
      <SectionHead id="offers-title" title="عروض هذه الأيام" href="/offers" link="كل العروض" />
      <div className={cx('leaded grid gap-2.5 md:min-h-130', grid)}>
        {shown.map((offer, i) => (
          <OfferPane
            key={offer.id}
            offer={offer}
            href={offerLink(offer, menu)}
            tone={toneAt([1, 0, 3, 2][i]!)}
            currency={currency}
            isLarge={i === 0}
            className={cx(i === 0 && 'min-h-96', i === 0 ? first : i === shown.length - 1 && last)}
          />
        ))}
      </div>
    </section>
  );
}
