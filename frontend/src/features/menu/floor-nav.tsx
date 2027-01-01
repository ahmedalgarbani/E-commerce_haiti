'use client';

import { useEffect, useRef } from 'react';
import { cx } from '@/lib/cx';
import type { Glass } from '@/lib/theme/theme';

export interface Floor {
  slug: string;
  name: string;
  tone: Glass;
}

interface Props {
  floors: Floor[];
  current: string | undefined;
}

/** The menu as a tower house. Lights go on in the floor you are visiting. */
export function Tower({ floors, current }: Props) {
  return (
    <nav aria-label="أقسام القائمة" className="tower sticky top-30 hidden self-start lg:block">
      <ul>
        {floors.map(({ slug, name, tone }) => (
          <li key={slug} data-tone={tone}>
            <a href={`#${slug}`} aria-current={slug === current ? 'location' : undefined} className={cx('tower-floor', slug === current && 'is-lit')}>
              <span>{name}</span>
              <span className="flex gap-1.5" aria-hidden="true">
                <i className="tower-window" />
                <i className="tower-window" />
                <i className="tower-window" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <span className="tower-door" aria-hidden="true" />
    </nav>
  );
}

/** The same list on a phone: a row that follows the reader. */
export function FloorChips({ floors, current }: Props) {
  const row = useRef<HTMLElement>(null);

  useEffect(() => {
    const chip = row.current?.querySelector(`[data-floor="${current}"]`);
    if (!row.current || !chip) return;
    const [box, target] = [row.current.getBoundingClientRect(), chip.getBoundingClientRect()];
    row.current.scrollBy({ left: target.left + target.width / 2 - (box.left + box.width / 2), behavior: 'smooth' });
  }, [current]);

  return (
    <nav ref={row} aria-label="أقسام القائمة" className="site-header no-scrollbar sticky top-17 z-20 -mx-4 flex gap-2 overflow-x-auto px-4 py-2.5 md:top-20 md:-mx-8 md:px-8 lg:hidden">
      {floors.map(({ slug, name, tone }) => {
        const isHere = slug === current;
        return (
          <a
            key={slug}
            href={`#${slug}`}
            data-floor={slug}
            data-tone={tone}
            aria-current={isHere ? 'location' : undefined}
            className={cx('flex min-h-11 shrink-0 items-center rounded-full px-4.5 font-semibold transition', isHere ? 'bg-tone text-on-tone' : 'bg-sunken text-ink-2')}
          >
            {name}
          </a>
        );
      })}
    </nav>
  );
}
