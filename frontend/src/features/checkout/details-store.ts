'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** What a customer would otherwise type again on every order. Kept in this browser, never in an account. */
export interface CustomerDetails {
  name: string;
  phone: string;
  zoneId: string;
  addressDetails: string;
  landmark: string;
}

interface DetailsState {
  details: CustomerDetails;
  remember: (details: Partial<CustomerDetails>) => void;
}

export const useDetails = create<DetailsState>()(
  persist(
    (set) => ({
      details: { name: '', phone: '', zoneId: '', addressDetails: '', landmark: '' },
      remember: (changed) => set((state) => ({ details: { ...state.details, ...changed } })),
    }),
    { name: 'customer', version: 1, skipHydration: true, partialize: ({ details }) => ({ details }) },
  ),
);
