import { SealCheck } from '@phosphor-icons/react/ssr';
import { Suspense } from 'react';
import type { ProductPage, Review } from '@/lib/api/types';
import { plural, REVIEWS, shortDate } from '@/lib/format';
import { ReviewButton } from './review-button';
import { Stars } from './stars';

interface Props {
  product: ProductPage;
  reviews: Review[];
  restaurant: string;
  timeZone: string;
}

export function Reviews({ product, reviews, restaurant, timeZone }: Props) {
  return (
    <section id="reviews" className="shell mt-20 scroll-mt-28 md:mt-28" aria-labelledby="reviews-title">
      <div className="grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="self-start lg:sticky lg:top-28">
          <h2 id="reviews-title" className="text-4xl">رأي من جرّبه</h2>
          {product.rating ? (
            <p className="mt-4 flex items-center gap-4">
              <span className="font-display text-7xl leading-none font-bold">{product.rating.average.toFixed(1)}</span>
              <span className="grid gap-1">
                <Stars value={product.rating.average} size={22} />
                <span className="text-ink-2">{plural(product.rating.count, REVIEWS)}</span>
              </span>
            </p>
          ) : (
            <p className="mt-3 text-lg text-ink-2">ما أحد قيّمه إلى الآن. كن أول من يقول رأيه.</p>
          )}
          <div className="mt-6">
            <Suspense>
              <ReviewButton productId={product.id} productName={product.name} />
            </Suspense>
          </div>
        </div>
        {reviews.length > 0 && (
          <ul className="divide-y divide-line">
            {reviews.map((review) => (
              <li key={review.id} className="py-6 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold">{review.author}</span>
                  <Stars value={review.rating} size={17} />
                  {review.isVerified && (
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-good">
                      <SealCheck size={17} weight="fill" />
                      طلبه منّا
                    </span>
                  )}
                  <time dateTime={review.createdAt} className="ms-auto text-sm text-ink-3">{shortDate(review.createdAt, timeZone)}</time>
                </div>
                {review.comment && <p className="mt-2 max-w-prose text-lg leading-relaxed">{review.comment}</p>}
                {review.reply && (
                  <p className="mt-3 max-w-prose rounded-2xl rounded-ss-sm bg-sunken px-4 py-3">
                    <span className="font-semibold">رد {restaurant}: </span>
                    {review.reply}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
