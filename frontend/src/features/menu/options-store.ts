'use client';

import { create } from 'zustand';
import type { Course, MenuItem } from '@/lib/api/types';

interface Asked {
  item: MenuItem;
  course: Course;
}

/** Which dish is asking for its options right now. One sheet serves every card on the page. */
export const useOptions = create<{ asked: Asked | null; isOpen: boolean; ask: (asked: Asked) => void; close: () => void }>((set) => ({
  asked: null,
  isOpen: false,
  ask: (asked) => set({ asked, isOpen: true }),
  close: () => set({ isOpen: false }),
}));
