'use client';

import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Filters live in the address, so a list survives a reload, the back button and being sent to a colleague.
 * Changing any of them starts again from the first page.
 */
export function useFilters<Name extends string>(...names: Name[]) {
  const params = useSearchParams();
  const pathname = usePathname();

  const change = (patch: Partial<Record<Name | 'page', string>>) => {
    // Read from the address itself: two quick changes in a row must not undo each other.
    const next = new URLSearchParams(window.location.search);
    next.delete('page');
    for (const [name, value] of Object.entries(patch) as [string, string | undefined][]) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    // Only the list changes, so the address is rewritten without asking the server for the page again.
    window.history.replaceState(null, '', next.size > 0 ? `${pathname}?${next}` : pathname);
  };

  const values = Object.fromEntries(names.map((name) => [name, params.get(name) ?? ''])) as Record<Name, string>;
  return {
    values,
    page: Math.max(1, Number(params.get('page')) || 1),
    isFiltered: names.some((name) => values[name] !== ''),
    change,
    goTo: (page: number) => {
      change({ page: page > 1 ? String(page) : '' } as Partial<Record<Name | 'page', string>>);
      window.scrollTo({ top: 0 });
    },
  };
}
