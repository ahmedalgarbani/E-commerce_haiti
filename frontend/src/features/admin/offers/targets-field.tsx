'use client';

import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { useId, useState } from 'react';
import { cx } from '@/lib/cx';
import { ITEMS, plural } from '@/lib/format';
import type { AdminCategory, ProductName } from '../types';

interface Props {
  products: ProductName[];
  categories: AdminCategory[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
}

/** Picks dishes out of the whole menu, shelf by shelf. */
export function ProductsField({ products, categories, value, onChange, error }: Props) {
  const id = useId();
  const [search, setSearch] = useState('');
  const chosen = new Set(value);
  const shelves = categories
    .map((category) => ({ ...category, products: products.filter((product) => product.categoryId === category.id && product.name.includes(search.trim())) }))
    .filter((shelf) => shelf.products.length > 0);
  const toggle = (ids: string[], isOn: boolean) => onChange(isOn ? [...new Set([...value, ...ids])] : value.filter((one) => !ids.includes(one)));

  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
        الأصناف المشمولة
        {value.length > 0 && <span className="font-medium text-ink-2">اخترت {plural(value.length, ITEMS)}</span>}
      </p>
      <div className={cx('overflow-hidden rounded-xl border-[1.5px]', error ? 'border-bad' : 'border-line-strong/60')}>
        <label className="relative block border-b border-line">
          <span className="sr-only">ابحث في الأصناف</span>
          <MagnifyingGlass size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث في الأصناف" className="h-11 w-full bg-transparent ps-10 pe-4 outline-none placeholder:text-ink-3" />
        </label>
        <div className="max-h-80 overflow-y-auto p-2">
          {shelves.map((shelf) => {
            const ids = shelf.products.map((product) => product.id);
            const isWhole = ids.every((one) => chosen.has(one));
            return (
              <fieldset key={shelf.id} className="min-w-0 pb-2">
                <legend className="flex w-full items-center justify-between gap-3 px-2.5 py-1.5 font-display text-lg font-semibold">
                  {shelf.name}
                  <button type="button" onClick={() => toggle(ids, !isWhole)} className="link min-h-8 font-sans text-sm font-medium text-ink-2">{isWhole ? 'ألغِ الكل' : 'اختر الكل'}</button>
                </legend>
                <div className="grid sm:grid-cols-2">
                  {shelf.products.map((product) => (
                    <label key={product.id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 hover:bg-sunken">
                      <input type="checkbox" checked={chosen.has(product.id)} onChange={(event) => toggle([product.id], event.target.checked)} className="size-4.5 accent-tone" />
                      <span className="truncate">{product.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
          {shelves.length === 0 && <p className="px-3 py-6 text-center text-ink-2">لا يوجد صنف بهذا الاسم</p>}
        </div>
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}
