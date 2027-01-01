import type { Metadata } from 'next';
import { ClosedWindow } from '@/components/closed-window';
import { PageHead } from '@/components/page-head';
import { ButtonLink } from '@/components/ui/button';
import { ProductCard } from '@/features/menu/product-card';
import { OfferPane, offerLink } from '@/features/offers/offer-pane';
import { getMenu, getOffers, getStorefront } from '@/lib/api/server';
import { cx } from '@/lib/cx';
import { toneAt } from '@/lib/tones';

export const metadata: Metadata = {
  title: 'العروض والكوبونات',
  description: 'عروض اليوم وكوبونات الخصم والتوصيل المجاني، وكل الأصناف التي عليها خصم الآن.',
  alternates: { canonical: '/offers' },
};

/** Panes come in pairs, and the wide one changes sides on every row. */
function paneWidth(index: number, count: number): { isWide: boolean; span: string } {
  if (index === count - 1 && index % 2 === 0) return { isWide: true, span: 'md:col-span-5' };
  const isWide = Math.floor(index / 2) % 2 === 0 ? index % 2 === 0 : index % 2 === 1;
  return { isWide, span: isWide ? 'md:col-span-3' : 'md:col-span-2' };
}

export default async function OffersPage() {
  const [offers, menu, { general }] = await Promise.all([getOffers(), getMenu(), getStorefront()]);
  if (offers.length === 0) {
    return (
      <ClosedWindow title="ما فيه عروض الآن" text="نعلن العروض الجديدة هنا أول ما تبدأ. إلى ذلك الوقت، القائمة كلها مفتوحة.">
        <ButtonLink href="/menu">افتح القائمة</ButtonLink>
      </ClosedWindow>
    );
  }

  const reduced = menu.categories.flatMap(({ products, course }, floor) =>
    products.filter((item) => item.finalPrice < item.price).map((item) => ({ item, course, tone: toneAt(floor) })),
  );
  return (
    <>
      <PageHead title="العروض">الخصم يُحسب تلقائيًا في سفرتك. والكوبون نحفظه لك بضغطة، فلا تحتاج أن تكتبه.</PageHead>
      <div className="shell">
        <div className="leaded grid gap-2.5 md:grid-cols-5">
          {offers.map((offer, i) => {
            const { isWide, span } = paneWidth(i, offers.length);
            return (
              <OfferPane
                key={offer.id}
                offer={offer}
                href={offerLink(offer, menu)}
                tone={toneAt([1, 0, 2, 3][i % 4]!)}
                currency={general.currency}
                isLarge={isWide}
                className={cx(span, 'md:min-h-88', isWide && 'max-md:min-h-96')}
              />
            );
          })}
        </div>
      </div>
      {reduced.length > 0 && (
        <section className="shell mt-20 md:mt-28" aria-labelledby="reduced-title">
          <h2 id="reduced-title" className="mb-9 text-4xl md:text-5xl">عليها خصم الآن</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {reduced.map(({ item, course, tone }) => (
              <ProductCard key={item.id} item={item} course={course} tone={tone} currency={general.currency} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
