'use client';

import { useLayoutEffect } from 'react';
import type { Settings } from '@/lib/api/types';
import { paintTheme } from './paint-theme';

/** «Not found» pages are drawn by the browser alone, and a browser does not run scripts that arrive that way. */
export function ThemeKeeper({ fallback }: { fallback: Settings['appearance']['defaultTheme'] }) {
  useLayoutEffect(() => {
    if (!document.documentElement.dataset.theme) paintTheme(fallback);
  }, [fallback]);
  return null;
}
