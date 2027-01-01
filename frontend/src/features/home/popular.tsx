import { ProductCard } from '@/features/menu/product-card';
import { toneAt } from '@/lib/tones';
import type { Currency, Menu } from '@/lib/api/types';
import { SectionHead } from './section-head';

export function Popular({ menu, currency }: { menu: Menu; currency: Currency }) {
  const dishes = menu.categories.flatMap(({ products, course }, index) => products.map((item) => ({ item, course, tone: toneAt(index) })));
  const ranked = menu.popularIds.flatMap((id) => dishes.filter(({ item }) => item.id === id));
  // Whole rows of four only; a lone card on a second row looks like a mistake.
  const shown = ranked.length > 4 ? ranked.slice(0, ranked.length - (ranked.length % 4)) : ranked;
  if (shown.length === 0) return null;
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="popular-title">
      <SectionHead id="popular-title" title="ننصحك بهذي" href="/menu" link="القائمة كاملة" />
      <div className="scroll-row -mx-4 gap-x-5 scroll-px-4 px-4 pt-3 pb-4 md:mx-0 md:grid md:grid-cols-3 md:gap-x-9 md:gap-y-14 md:overflow-visible md:px-0 lg:grid-cols-4">
        {shown.map(({ item, course, tone }) => (
          <div key={item.id} className="grid w-[62vw] max-w-72 md:w-auto md:max-w-none">
            <ProductCard item={item} course={course} tone={tone} currency={currency} />
          </div>
        ))}
      </div>
    </section>
  );
}
