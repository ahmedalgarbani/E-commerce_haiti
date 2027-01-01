import 'server-only';
import type { EventPage, Menu, Offer, ProductPage, RestaurantEvent, Review, ReviewHighlight, Storefront } from './types';

const API = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

type Tag = 'settings' | 'menu' | 'offers' | 'events' | 'reviews';

/** The API clears these tags when staff change something; the timer only covers offers that start or end by the clock. */
const REFRESH_SECONDS = 60;

async function read<T>(path: string, ...tags: Tag[]): Promise<T | null> {
  const response = await fetch(`${API}/api${path}`, { next: { tags, revalidate: REFRESH_SECONDS } });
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
export const getReviewHighlights = () => must<ReviewHighlight[]>('/reviews/highlights', 'reviews');
