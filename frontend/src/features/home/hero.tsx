import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArchWindow } from '@/components/arch-window';
import { EmptyPlate } from '@/components/empty-plate';
import { Qamariya } from '@/components/qamariya/qamariya';
import type { MenuCategory, Storefront } from '@/lib/api/types';
import { patternAt, toneAt } from '@/lib/tones';
import { OpenNow } from './open-now';

const YOUR_DISH = '/art/cut-your-dish/1200.webp';
const MAX_WINDOWS = 4;

interface Door {
  href: string;
  name: string;
  description: string;
  picture: string | null;
}

/** The front of the house. Every window leads somewhere: a floor of the menu, or a dish of your own. */
export function Hero({ shop, categories }: { shop: Storefront; categories: MenuCategory[] }) {
  const { home, ordering } = shop;
  const ranked = [...categories.filter((c) => c.isHighlighted), ...categories.filter((c) => !c.isHighlighted)];
  const custom: Door = { href: '/custom', name: 'على كيفك', description: 'صف الطبق الذي في بالك ونطبخه لك', picture: YOUR_DISH };
  const doors: Door[] = [
    ...ranked.slice(0, ordering.allowCustomDish ? MAX_WINDOWS - 1 : MAX_WINDOWS).map((category) => ({
      href: `/menu#${category.slug}`,
      name: category.name,
      description: category.description,
      picture: category.image ?? category.products[0]?.images[0] ?? null,
    })),
    ...(ordering.allowCustomDish ? [custom] : []),
  ];

  return (
    <section className="bricks overflow-x-clip pt-8 md:pt-14">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h1 className="text-[clamp(2.9rem,7.6vw,6.6rem)] leading-[1.2]">{home.title}</h1>
            <p className="mt-4 max-w-xl text-lg text-ink-2 md:mt-7 md:text-xl">{home.subtitle}</p>
          </div>
          <OpenNow shop={shop} />
        </div>
        <ul
          style={{ '--doors': doors.length } as CSSProperties}
          className="relative mt-9 grid grid-cols-2 justify-center gap-x-7 gap-y-9 md:mt-12 md:grid-cols-[repeat(var(--doors),minmax(0,21rem))] md:gap-x-9 lg:gap-x-14"
        >
          {doors.map(({ href, name, description, picture }, i) => (
            <li key={href} className="relative max-md:last:odd:col-span-2 max-md:last:odd:mx-auto max-md:last:odd:w-[calc(50%-0.875rem)]">
              <Link href={href} className="group block rounded-t-full">
                <div className="relative">
                  <ArchWindow tone={toneAt(i)} pattern={patternAt(i)} turn={i} index={i} isUrgent picture={picture} sizes="(min-width: 48rem) 22rem, 52vw" className="aspect-[10/15.5] md:aspect-[10/17]">
                    {picture ? null : <div className="window-dish"><EmptyPlate className="mb-[16%] w-[74%]" /></div>}
                  </ArchWindow>
                  <div className="cast inset-x-[6%] top-full -skew-x-[24deg]" aria-hidden="true">
                    <Qamariya pattern={patternAt(i)} turn={i} />
                  </div>
                </div>
                <h2 className="relative mt-5 text-[1.65rem] transition group-hover:text-tone-text md:text-3xl">{name}</h2>
                <p className="relative text-sm leading-relaxed text-ink-2 md:text-base">{description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
