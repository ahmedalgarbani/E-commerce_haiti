'use client';

import { CookingPot, MagnifyingGlass, X } from '@phosphor-icons/react/ssr';
import { useDeferredValue, useMemo, useState } from 'react';
import { ButtonLink, IconButton } from '@/components/ui/button';
import { useShop } from '@/features/shop/shop-context';
import type { MenuCategory } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { toneAt } from '@/lib/tones';
import { FloorChips, Tower } from './floor-nav';
import { FILTERS, searchMenu, usefulFilters, type Filter } from './menu-search';
import { ProductCard } from './product-card';
import { useCurrentFloor } from './use-current-floor';

export function MenuExplorer({ categories }: { categories: MenuCategory[] }) {
  const { general, ordering } = useShop();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filter[]>([]);
  const settledQuery = useDeferredValue(query);

  // A floor keeps its colour while a search hides the others.
  const tones = useMemo(() => new Map(categories.map(({ id }, index) => [id, toneAt(index)])), [categories]);
  const shown = useMemo(() => searchMenu(categories, settledQuery, filters), [categories, settledQuery, filters]);
  const floors = shown.map(({ id, slug, name }) => ({ slug, name, tone: tones.get(id)! }));
  const current = useCurrentFloor(floors.map((floor) => floor.slug));

  const toggle = (name: Filter) => setFilters(filters.includes(name) ? filters.filter((other) => other !== name) : [...filters, name]);
  const reset = () => {
    setQuery('');
    setFilters([]);
  };

  return (
    <div className="shell pt-8 md:pt-12">
      <header className="grid items-end gap-x-12 gap-y-5 md:grid-cols-[1fr_24rem]">
        <h1 className="text-5xl md:text-7xl">القائمة</h1>
        <search className="relative">
          <MagnifyingGlass size={22} className="pointer-events-none absolute start-4.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="ابحث في القائمة"
            placeholder="ابحث: سلتة، فستق، دجاج…"
            className="h-14 w-full rounded-2xl bg-raised ps-12.5 pe-13 text-lg shadow-float outline-none placeholder:text-ink-3 focus:ring-3 focus:ring-secondary-text"
          />
          {query && (
            <IconButton aria-label="امسح البحث" onClick={() => setQuery('')} className="absolute end-1.5 top-1.5">
              <X size={19} weight="bold" />
            </IconButton>
          )}
        </search>
        <fieldset className="flex flex-wrap gap-2 md:col-span-2">
          <legend className="sr-only">تصفية الأصناف</legend>
          {usefulFilters(categories).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={filters.includes(name)}
              onClick={() => toggle(name)}
              className={cx(
                'min-h-10 rounded-full border-[1.5px] px-4 text-sm font-semibold transition active:scale-95',
                filters.includes(name) ? 'border-ink bg-ink text-wall' : 'border-line-strong/60 hover:border-ink',
              )}
            >
              {FILTERS[name].label}
            </button>
          ))}
        </fieldset>
      </header>

      <div className={cx('mt-4 lg:mt-12', floors.length > 0 && 'lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-14')}>
        {floors.length > 0 && (
          <>
            <FloorChips floors={floors} current={current} />
            <Tower floors={floors} current={current} />
          </>
        )}
        <div className="min-w-0" aria-live="polite">
          {shown.length === 0 && <NothingFound query={settledQuery.trim()} canRequest={ordering.allowCustomDish} onReset={reset} />}
          {shown.map((category, floor) => (
            <section key={category.id} id={category.slug} data-tone={tones.get(category.id)} className="scroll-mt-34 md:scroll-mt-38 lg:scroll-mt-28" aria-labelledby={`${category.slug}-title`}>
              {floor > 0 && <div className="frieze mt-14 md:mt-18" aria-hidden="true" />}
              <div className={cx('mb-8', floor > 0 ? 'mt-9 md:mt-12' : 'mt-7 lg:mt-0')}>
                <h2 id={`${category.slug}-title`} className="text-4xl md:text-5xl">{category.name}</h2>
                {category.description && <p className="mt-1.5 text-lg text-ink-2">{category.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:gap-x-8 md:gap-y-13">
                {category.products.map((item, place) => (
                  <ProductCard key={item.id} item={item} course={category.course} tone={tones.get(category.id)!} currency={general.currency} isUrgent={floor === 0 && place < 4} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/** What we do not have becomes a request instead of a dead end. */
function NothingFound({ query, canRequest, onReset }: { query: string; canRequest: boolean; onReset: () => void }) {
  return (
    <div className="grid justify-items-center gap-4 rounded-[2rem] bg-sunken px-6 py-16 text-center">
      <CookingPot size={72} weight="duotone" className="text-tone-text" />
      <p className="font-display text-3xl font-bold">{query ? `ما عندنا «${query}» في القائمة` : 'ما فيه صنف يجمع هذي الشروط'}</p>
      {canRequest && <p className="max-w-md text-lg text-ink-2">لكن المطبخ موجود. صف لنا ما تريد ونطبخه لك.</p>}
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {canRequest && <ButtonLink href={{ pathname: '/custom', query: query ? { dish: query } : {} }}>اطلبه على كيفك</ButtonLink>}
        <ButtonLink href="/menu" look="outline" onClick={onReset}>اعرض القائمة كلها</ButtonLink>
      </div>
    </div>
  );
}
