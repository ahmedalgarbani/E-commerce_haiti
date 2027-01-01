'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addLine, setQuantity, type TrayLine } from './tray';

interface TrayState {
  lines: TrayLine[];
  /** Coupon the customer picked up from an offer, waiting for checkout. */
  coupon: string | null;
  isOpen: boolean;
  /** Grows with every addition; the tray button nods each time. */
  additions: number;
  add: (...lines: TrayLine[]) => void;
  setQuantity: (key: string, quantity: number) => void;
  keepCoupon: (code: string | null) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
}

/** Lives in this browser only, and is read after the page appears so server and browser markup agree. */
export const useTray = create<TrayState>()(
  persist(
    (set) => ({
      lines: [],
      coupon: null,
      isOpen: false,
      additions: 0,
      add: (...added) => set((state) => ({ lines: added.reduce(addLine, state.lines), additions: state.additions + 1 })),
      setQuantity: (key, quantity) => set((state) => ({ lines: setQuantity(state.lines, key, quantity) })),
      keepCoupon: (coupon) => set({ coupon }),
      clear: () => set({ lines: [], coupon: null }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    { name: 'tray', version: 1, skipHydration: true, partialize: ({ lines, coupon }) => ({ lines, coupon }) },
  ),
);
