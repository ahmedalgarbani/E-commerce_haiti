import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getStorefront } from '@/lib/api/server';
import { wallColor } from '@/lib/theme/theme';

/** Lets customers keep the restaurant on their phone's home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  await connection();
  const { general, seo, appearance } = await getStorefront();
  return {
    name: general.name,
    short_name: general.name,
    description: seo.description || general.tagline,
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    display: 'standalone',
    background_color: wallColor(appearance, 'light'),
    theme_color: wallColor(appearance, 'light'),
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'القائمة', url: '/menu' },
      { name: 'طلباتي', url: '/orders' },
    ],
  };
}
