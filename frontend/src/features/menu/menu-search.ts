import type { MenuCategory, MenuItem } from '@/lib/api/types';

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g;

/** Letters people swap when typing fast are treated as one: أ إ آ ا، ة ه، ى ي. */
export const simplify = (text: string) =>
  text
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();

export type Filter = 'offer' | 'today' | 'mild' | 'family';

const FAMILY_SIZE = 4;

export const FILTERS: Record<Filter, { label: string; accepts: (item: MenuItem) => boolean }> = {
  offer: { label: 'عليه عرض', accepts: (item) => item.finalPrice < item.price },
  today: { label: 'جاهز اليوم', accepts: (item) => item.isOrderable && item.leadHours === 0 },
  mild: { label: 'بدون حار', accepts: (item) => item.spiceLevel === 0 },
  family: { label: 'يكفي العائلة', accepts: (item) => item.serves >= FAMILY_SIZE },
};

/** A filter is worth showing only when it keeps some dishes and drops others. */
export function usefulFilters(categories: MenuCategory[]): Filter[] {
  const items = categories.flatMap((category) => category.products);
  return (Object.keys(FILTERS) as Filter[]).filter((name) => {
    const kept = items.filter(FILTERS[name].accepts).length;
    return kept > 0 && kept < items.length;
  });
}

/** Keeps the dishes that pass every filter and contain every word; floors left empty disappear. */
export function searchMenu(categories: MenuCategory[], query: string, filters: Filter[]): MenuCategory[] {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  return categories.flatMap((category) => {
    const products = category.products.filter((item) => {
      const text = simplify(`${item.name} ${item.summary} ${category.name}`);
      return filters.every((name) => FILTERS[name].accepts(item)) && words.every((word) => text.includes(word));
    });
    return products.length > 0 ? [{ ...category, products }] : [];
  });
}
