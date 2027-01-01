import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getEvents, getMenu, getOffers, getStorefront } from '@/lib/api/server';
import { absolute } from '@/lib/seo';

/** Every page worth finding, with the pictures on it. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [{ seo, ordering }, menu, offers, events] = await Promise.all([getStorefront(), getMenu(), getOffers(), getEvents()]);
  if (!seo.isIndexable) return [];

  const page = (path: string, priority: number, images: (string | null)[] = []): MetadataRoute.Sitemap[number] => ({
    url: absolute(encodeURI(path)),
    priority,
    images: images.filter((image) => image !== null).map(absolute),
  });
  return [
    page('/', 1),
    page('/menu', 0.9),
    ...menu.categories.flatMap(({ products }) => products.map((item) => page(`/menu/${item.slug}`, 0.8, item.images))),
    ...(ordering.allowCustomDish ? [page('/custom', 0.7)] : []),
    ...(offers.length > 0 ? [page('/offers', 0.6)] : []),
    ...(events.length > 0 ? [page('/events', 0.6)] : []),
    ...events.map((event) => page(`/events/${event.slug}`, 0.6, [event.image])),
    page('/about', 0.4),
  ];
}
