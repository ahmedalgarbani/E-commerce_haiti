'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { themeCss, type Palette, type ThemeMode } from '@/lib/theme/theme';
import { Segments } from '../ui/segments';

interface Props {
  /** Colours to try on before they are saved. */
  palette?: Palette;
  note: string;
  /** A new value loads the page again, for changes that only the server can draw. */
  stamp?: string;
}

const STYLE_ID = 'tried-colours';
/** A phone draws no scroll bar. */
const NO_SCROLL_BAR = 'html{scrollbar-width:none}';

/**
 * The storefront itself in a phone-sized window. It is our own page, so colours can be tried on it
 * directly. It can be browsed, and the sandbox keeps anyone from sending an order from here.
 */
export function SitePreview({ palette, note, stamp }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [mode, setMode] = useState<ThemeMode>('light');
  const css = NO_SCROLL_BAR + (palette ? themeCss(palette) : '');

  const dress = useCallback(() => {
    const page = frame.current?.contentDocument;
    if (!page?.head) return;
    const style = page.getElementById(STYLE_ID) ?? page.head.appendChild(Object.assign(page.createElement('style'), { id: STYLE_ID }));
    style.textContent = css;
    page.documentElement.dataset.theme = mode;
  }, [css, mode]);
  useEffect(dress, [dress]);

  return (
    <section aria-label="معاينة الموقع">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl">الموقع كما يراه الزبون</h2>
        <Segments label="وقت المعاينة" value={mode} onChange={setMode} options={[{ value: 'light', label: 'نهار' }, { value: 'dark', label: 'ليل' }]} className="[&_button]:min-h-8 [&_button]:px-3" />
      </div>
      <div className="site-preview">
        {/* Our own page may run its scripts here; the sandbox is for what it leaves out, which is sending forms. */}
        {/* oxlint-disable-next-line react/iframe-missing-sandbox */}
        <iframe key={stamp} ref={frame} src="/" title="الصفحة الرئيسية للموقع" sandbox="allow-same-origin allow-scripts" onLoad={dress} loading="lazy" />
      </div>
      <p className="mt-2 text-center text-sm text-ink-2">{note}</p>
    </section>
  );
}
