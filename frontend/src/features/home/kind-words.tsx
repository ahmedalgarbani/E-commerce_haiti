import { SealCheck } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Picture } from '@/components/picture';
import { Stars } from '@/features/reviews/stars';
import type { ReviewHighlight } from '@/lib/api/types';
import { SectionHead } from './section-head';

/** Reviews customers really wrote. Nothing is shown until there are some. */
export function KindWords({ reviews }: { reviews: ReviewHighlight[] }) {
  const withWords = reviews.filter((review) => review.comment);
  if (withWords.length === 0) return null;
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="reviews-title">
      <SectionHead id="reviews-title" title="قالوا بعد ما أكلوا" />
      <ul className="columns-1 gap-8 md:columns-2 lg:columns-3">
        {withWords.map((review) => (
          <li key={review.id} className="mb-8 break-inside-avoid">
            <figure className="flex items-start gap-4">
              {review.productImages[0] && <Picture src={review.productImages[0]} alt="" sizes="5rem" className="size-18 shrink-0 object-contain" />}
              <div>
                <Stars value={review.rating} />
                <blockquote className="mt-1 text-lg leading-relaxed">{review.comment}</blockquote>
                <figcaption className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
                  <span className="font-semibold text-ink">{review.author}</span>
                  {review.isVerified && <span className="inline-flex items-center gap-1 text-good"><SealCheck size={16} weight="fill" />طلبه منّا</span>}
                  <Link href={`/menu/${review.productSlug}`} className="link">{review.productName}</Link>
                </figcaption>
              </div>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
