import type { Settings } from '@/lib/api/types';

/** Runs before the first paint, so a visitor at night never sees a white flash. */
export function ThemeScript({ fallback }: { fallback: Settings['appearance']['defaultTheme'] }) {
  const code = `(()=>{let t;try{t=localStorage.getItem('theme')}catch{}if(t!=='light'&&t!=='dark')t=${JSON.stringify(fallback)};if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
