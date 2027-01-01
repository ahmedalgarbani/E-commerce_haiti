import 'server-only';
import { cookies } from 'next/headers';
import type { Account, EventPage, Menu, Offer, ProductPage, RestaurantEvent, Review, ReviewHighlight, Storefront, TrackedOrder } from './types';

const API = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

type Tag = 'settings' | 'menu' | 'offers' | 'events' | 'reviews';

/** The API clears these tags when staff change something; the timer only covers offers that start or end by the clock. */
const REFRESH_SECONDS = 60;

/** An answer without tags belongs to one visitor and is never stored. */
async function read<T>(path: string, ...tags: Tag[]): Promise<T | null> {
  const response = await fetch(`${API}/api${path}`, tags.length > 0 ? { next: { tags, revalidate: REFRESH_SECONDS } } : { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The API answered ${response.status} to ${path}`);
  return (await response.json()) as T;
}

async function must<T>(path: string, ...tags: Tag[]): Promise<T> {
  const found = await read<T>(path, ...tags);
  if (found === null) throw new Error(`The API has no ${path}`);
  return found;
}

export const getStorefront = () => must<Storefront>('/storefront', 'settings');
export const getMenu = () => must<Menu>('/menu', 'menu');
export const getProduct = (slug: string) => read<ProductPage>(`/menu/${encodeURIComponent(slug)}`, 'menu');
export const getOffers = () => must<Offer[]>('/offers', 'offers');
export const getEvents = () => must<RestaurantEvent[]>('/events', 'events');
export const getEvent = (slug: string) => read<EventPage>(`/events/${encodeURIComponent(slug)}`, 'events');
export const getReviews = (productId: string) => must<Review[]>(`/products/${productId}/reviews`, 'reviews');
export const getOrder = (token: string) => read<TrackedOrder>(`/orders/${encodeURIComponent(token)}`);
export const getReviewHighlights = () => must<ReviewHighlight[]>('/reviews/highlights', 'reviews');

/** The person behind this request, or null for a guest. */
export async function getMe(): Promise<Account | null> {
  const session = (await cookies()).get('sid');
  if (!session) return null;
  const response = await fetch(`${API}/api/auth/me`, { headers: { cookie: `sid=${session.value}` }, cache: 'no-store' });
  if (!response.ok) throw new Error(`The API answered ${response.status} to /auth/me`);
  return ((await response.json()) as { user: Account | null }).user;
}
