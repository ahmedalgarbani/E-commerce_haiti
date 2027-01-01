import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getStorefront } from '@/lib/api/server';
import { absolute } from '@/lib/seo';

const PRIVATE = ['/admin', '/api/', '/checkout', '/order/', '/orders'];

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const { seo } = await getStorefront();
  if (!seo.isIndexable) return { rules: { userAgent: '*', disallow: '/' } };
  return { rules: { userAgent: '*', allow: '/', disallow: PRIVATE }, sitemap: absolute('/sitemap.xml') };
}
