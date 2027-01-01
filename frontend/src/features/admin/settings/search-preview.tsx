'use client';

import { Picture } from '@/components/picture';
import { QamariyaMark } from '@/components/qamariya/qamariya';
import { useSession } from '../session';

const DEFAULT_IMAGE = '/share.jpg';

interface Props {
  title: string;
  description: string;
  image: string | null;
  isIndexable: boolean;
}

/** The site as strangers first meet it: one search result, and one link sent by a friend. */
export function SearchPreview({ title, description, image, isIndexable }: Props) {
  const { general } = useSession();
  const host = typeof location === 'undefined' ? '' : location.host;
  return (
    <div className="grid grid-cols-1 gap-6">
      <figure>
        <figcaption className="mb-2 font-display text-xl font-semibold">في Google</figcaption>
        <div className="panel p-4">
          {isIndexable ? (
            <>
              <p className="flex items-center gap-2.5 text-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken"><span className="block w-6"><QamariyaMark /></span></span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-medium">{general.name}</span>
                  <span dir="ltr" className="block truncate text-end text-xs text-ink-2">{host}</span>
                </span>
              </p>
              <p className="mt-2 line-clamp-2 text-lg leading-snug font-medium text-info">{title}</p>
              <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-2">{description}</p>
            </>
          ) : (
            <p className="text-ink-2">الموقع مخفي الآن، فلا يظهر في أي محرك بحث.</p>
          )}
        </div>
      </figure>
      <figure>
        <figcaption className="mb-2 font-display text-xl font-semibold">في واتساب</figcaption>
        <div className="rounded-3xl bg-support-soft p-3">
          <div className="overflow-hidden rounded-2xl bg-raised">
            <Picture src={image ?? DEFAULT_IMAGE} alt="" sizes="21rem" className="aspect-[1200/630] w-full object-cover" />
            <div className="p-3">
              <p className="truncate font-semibold">{title}</p>
              <p className="line-clamp-2 text-sm text-ink-2">{description}</p>
              <p dir="ltr" className="mt-1 truncate text-end text-xs text-ink-3">{host}</p>
            </div>
          </div>
        </div>
      </figure>
    </div>
  );
}
