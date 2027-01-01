'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { money } from '@/lib/format';
import type { MenuItem, Storefront } from '@/lib/api/types';

export interface Shop extends Storefront {
  /** Small things worth adding to a full tray: drinks and sides that need no questions. */
  complements: { item: MenuItem; course: 'side' | 'drink' }[];
  /** Order value from which delivery is free, if such an offer is running. */
  freeDeliveryFrom: number | null;
}

const ShopContext = createContext<Shop | null>(null);

export function ShopProvider({ shop, children }: { shop: Shop; children: ReactNode }) {
  return <ShopContext value={shop}>{children}</ShopContext>;
}

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error('useShop needs a ShopProvider above it');
  return shop;
}

export function useMoney(): (amount: number) => string {
  const { currency } = useShop().general;
  return (amount) => money(amount, currency);
}
