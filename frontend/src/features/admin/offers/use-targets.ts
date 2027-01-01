'use client';

import { useMemo } from 'react';
import { useRead } from '../data';
import type { AdminCategory, ProductName } from '../types';

/** Everything an offer may point at: dishes and categories, and the name behind any of their ids. */
export function useTargets() {
  const products = useRead<ProductName[]>('/products/names').data;
  const categories = useRead<AdminCategory[]>('/categories').data;
  return useMemo(() => {
    const names = new Map([...(products ?? []), ...(categories ?? [])].map(({ id, name }) => [id, name]));
    return { products: products ?? [], categories: categories ?? [], nameOf: (id: string) => names.get(id) };
  }, [products, categories]);
}
