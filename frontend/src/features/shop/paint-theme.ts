import type { Settings } from '@/lib/api/types';

/** Day or night: the visitor's own choice, else the restaurant's. Sent to the page as source code, so it may use nothing from outside. */
export function paintTheme(fallback: Settings['appearance']['defaultTheme']): void {
  let theme: string | null = null;
  try {
    theme = localStorage.getItem('theme');
  } catch {
    // Private windows may refuse storage.
  }
  if (theme !== 'light' && theme !== 'dark') theme = fallback;
  if (theme === 'system') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
}
