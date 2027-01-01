import type { Settings } from '@/lib/api/types';
import { paintTheme } from './paint-theme';
import { ThemeKeeper } from './theme-keeper';

/** Runs before the first paint, so a visitor at night never sees a white flash. */
export function ThemeScript({ fallback }: { fallback: Settings['appearance']['defaultTheme'] }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `(${paintTheme})(${JSON.stringify(fallback)})` }} />
      <ThemeKeeper fallback={fallback} />
    </>
  );
}
