'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PastOrder {
  token: string;
  number: number;
}

const KEPT = 30;

/** Orders placed from this browser. It replaces the account nobody has to open. */
export const useHistory = create<{ orders: PastOrder[]; remember: (order: PastOrder) => void; forget: (token: string) => void }>()(
  persist(
    (set) => ({
      orders: [],
      remember: (order) => set((state) => ({ orders: [order, ...state.orders.filter(({ token }) => token !== order.token)].slice(0, KEPT) })),
      forget: (token) => set((state) => ({ orders: state.orders.filter((order) => order.token !== token) })),
    }),
    { name: 'orders', version: 1, skipHydration: true, partialize: ({ orders }) => ({ orders }) },
  ),
);
