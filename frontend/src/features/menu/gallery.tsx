'use client';

import { useState, ViewTransition } from 'react';
import { ArchWindow } from '@/components/arch-window';
import { EmptyPlate } from '@/components/empty-plate';
import { Picture } from '@/components/picture';
import type { WindowPattern } from '@/components/qamariya/pattern';
import { cx } from '@/lib/cx';
import { isCutout } from '@/lib/image';
import type { Glass } from '@/lib/theme/theme';

interface Props {
  id: string;
  name: string;
  images: string[];
  tone: Glass;
  pattern: WindowPattern;
}

/** The dish in its own large window; more pictures wait on the sill below. */
export function Gallery({ id, name, images, tone, pattern }: Props) {
  const [shown, setShown] = useState(0);
  const picture = images[shown];
  return (
    <div data-dish="page">
      <ArchWindow tone={tone} pattern={pattern} picture={null} sizes="" className="aspect-[10/13.6]">
        <div key={picture} className="window-dish">
          {picture ? (
            <ViewTransition name={`dish-${id}`} share="dish" default="none">
              <Picture src={picture} alt={name} sizes="(min-width: 64rem) 34rem, 90vw" isUrgent className={isCutout(picture) ? undefined : 'size-full object-cover'} />
            </ViewTransition>
          ) : (
            <EmptyPlate className="mb-[15%] w-[62%]" />
          )}
        </div>
      </ArchWindow>
      {images.length > 1 && (
        <div className="mt-5 flex justify-center gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={`الصورة ${i + 1}`}
              aria-pressed={i === shown}
              onClick={() => setShown(i)}
              className={cx('size-18 overflow-hidden rounded-t-full border-[3px] bg-sunken transition', i === shown ? 'border-tone' : 'border-transparent opacity-70 hover:opacity-100')}
            >
              <Picture src={src} alt="" sizes="5rem" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
