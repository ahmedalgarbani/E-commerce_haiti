import { CaretLeft, CookingPot, Hourglass, UsersThree } from '@phosphor-icons/react/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StructuredData } from '@/components/structured-data';
import { BuyForm } from '@/features/menu/buy-form';
import { companionsOf } from '@/features/menu/companions';
import { Gallery } from '@/features/menu/gallery';
import { Price } from '@/features/menu/price';
import { ProductCard, Spice } from '@/features/menu/product-card';
import { Reviews } from '@/features/reviews/reviews';
import { Stars } from '@/features/reviews/stars';
import { getMenu, getProduct, getReviews, getStorefront } from '@/lib/api/server';
import { hours, minutes, money, PEOPLE, plural, REVIEWS } from '@/lib/format';
import { linkCard, productData, trailData } from '@/lib/seo';
import { snippet } from '@/lib/snippet';
import { patternAt, toneAt } from '@/lib/tones';

interface Props {
  params: Promise<{ slug: string }>;
}

const find = async (params: Props['params']) => getProduct(decodeURIComponent((await params).slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [product, shop] = await Promise.all([find(params), getStorefront()]);
  if (!product) return {};
  const description = snippet(
    product.summary || product.description,
    `السعر ${money(product.finalPrice, shop.general.currency)}`,
    product.serves && `يكفي ${plural(product.serves, PEOPLE)}`,
    product.ingredients.length > 0 && `المكونات: ${product.ingredients.join('، ')}`,
    `اطلبه من ${shop.general.name} عبر الواتساب`,
  );
  return {
    title: product.name,
    description,
    alternates: { canonical: `/menu/${product.slug}` },
    openGraph: { title: product.name, description, images: linkCard(shop, product.images[0]) },
  };
}

export default async function DishPage({ params }: Props) {
  const product = await find(params);
  if (!product) notFound();
  const [menu, shop, reviews] = await Promise.all([getMenu(), getStorefront(), getReviews(product.id)]);
  const { general } = shop;
  const floor = Math.max(0, menu.categories.findIndex((category) => category.id === product.categoryId));
  const { category } = product;
  const companions = companionsOf(menu, { id: product.id, course: category.course });

  return (
    <div data-tone={toneAt(floor)}>
      <StructuredData data={productData(product, reviews, general.currency.code)} />
      <StructuredData data={trailData([['القائمة', '/menu'], [category.name, `/menu#${category.slug}`], [product.name, `/menu/${product.slug}`]])} />

      <div className="bricks pt-6 pb-4 md:pt-9">
        <nav aria-label="مسار الصفحة" className="shell mb-6 flex items-center gap-1.5 text-ink-2">
          <Link href="/menu" className="link">القائمة</Link>
          <CaretLeft size={14} weight="bold" />
          <Link href={`/menu#${category.slug}`} className="link">{category.name}</Link>
        </nav>

        <div className="shell grid grid-cols-1 items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,29rem)_minmax(0,1fr)]">
          <div className="mx-auto w-[86%] max-w-md lg:sticky lg:top-28 lg:w-full lg:max-w-none">
            <Gallery id={product.id} name={product.name} images={product.images} tone={toneAt(floor)} pattern={patternAt(floor)} />
          </div>

          <div className="[--sheet-surface:var(--wall)] max-md:[--bar-height:calc(4.3rem+env(safe-area-inset-bottom))] lg:pt-6">
            <h1 className="text-5xl md:text-7xl">{product.name}</h1>
            {product.rating && (
              <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-ink-2">
                <Stars value={product.rating.average} size={20} />
                <span className="link">{plural(product.rating.count, REVIEWS)}</span>
              </a>
            )}
            <p className="mt-4 max-w-xl text-xl leading-relaxed text-ink-2">{product.description || product.summary}</p>
            <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-3 font-medium">
              <li className="flex items-center gap-2"><UsersThree size={23} className="text-tone-text" />يكفي {plural(product.serves, PEOPLE)}</li>
              {product.prepMinutes && <li className="flex items-center gap-2"><CookingPot size={23} className="text-tone-text" />يجهز في {minutes(product.prepMinutes)}</li>}
              {product.leadHours > 0 && <li className="flex items-center gap-2"><Hourglass size={23} className="text-tone-text" />اطلبه قبلها بـ{hours(product.leadHours)}</li>}
              {product.spiceLevel > 0 && <li className="flex items-center gap-2"><Spice level={product.spiceLevel} />{['', 'حار خفيف', 'حار', 'حار جدًا'][product.spiceLevel]}</li>}
            </ul>
            <p className="mt-6">
              <Price final={product.finalPrice} full={product.price} currency={general.currency} className="text-4xl" />
              {product.offer && <span className="ms-3 font-medium text-primary-text">{product.offer.title}</span>}
            </p>
            <div className="mt-8">
              <BuyForm item={product} course={category.course} scope="page" />
            </div>
            {product.ingredients.length > 0 && (
              <section className="mt-10 border-t border-line pt-7" aria-labelledby="ingredients-title">
                <h2 id="ingredients-title" className="mb-3 text-2xl">إيش فيه؟</h2>
                <ul className="flex flex-wrap gap-2">
                  {product.ingredients.map((name) => (
                    <li key={name} className="rounded-full bg-tone-soft px-4 py-1.5 font-medium text-tone-text">{name}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>

      {shop.reviews.isEnabled && <Reviews product={product} reviews={reviews} restaurant={general.name} timeZone={general.timeZone} />}

      {companions.length > 0 && (
        <section className="shell mt-20 md:mt-28" aria-labelledby="companions-title">
          <h2 id="companions-title" className="mb-8 text-4xl">يكمّل السفرة</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {companions.map((companion) => (
              <ProductCard key={companion.item.id} item={companion.item} course={companion.course} tone={toneAt(companion.floor)} currency={general.currency} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
