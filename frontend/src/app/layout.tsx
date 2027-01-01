import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import { Toaster } from '@/components/ui/toaster';
import { ThemeScript } from '@/features/shop/theme-script';
import { getStorefront } from '@/lib/api/server';
import { linkCard, SITE_URL } from '@/lib/seo';
import { themeCss, wallColor } from '@/lib/theme/theme';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getStorefront();
  const { general, seo } = shop;
  const title = seo.title || general.name;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${general.name}` },
    description: seo.description,
    keywords: seo.keywords,
    applicationName: general.name,
    robots: seo.isIndexable ? undefined : { index: false, follow: false },
    verification: seo.googleVerification ? { google: seo.googleVerification } : undefined,
    formatDetection: { telephone: false },
    icons: { icon: general.logo ?? '/brand/icon.svg', apple: '/brand/icon-180.png' },
    openGraph: { type: 'website', locale: 'ar_YE', siteName: general.name, title, description: seo.description, images: linkCard(shop) },
    twitter: { card: 'summary_large_image' },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { appearance } = await getStorefront();
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: wallColor(appearance, 'light') },
      { media: '(prefers-color-scheme: dark)', color: wallColor(appearance, 'dark') },
    ],
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Colours and texts belong to the restaurant's database, so pages are built on request, never at build time.
  await connection();
  const { appearance } = await getStorefront();
  preload('/fonts/reem-kufi-arabic.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  preload('/fonts/plex-arabic-arabic-400.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(appearance) }} />
        <ThemeScript fallback={appearance.defaultTheme} />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
