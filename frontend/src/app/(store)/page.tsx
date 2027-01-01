import type { Metadata } from 'next';
import { StructuredData } from '@/components/structured-data';
import { ComingEvents } from '@/features/home/coming-events';
import { Hero } from '@/features/home/hero';
import { KindWords } from '@/features/home/kind-words';
import { OffersWindow } from '@/features/home/offers-window';
import { Popular } from '@/features/home/popular';
import { YourDish } from '@/features/home/your-dish';
import { Planner } from '@/features/planner/planner';
import { getEvents, getMenu, getOffers, getReviewHighlights, getStorefront } from '@/lib/api/server';
import { restaurantData } from '@/lib/seo';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const [shop, menu, offers, events, reviews] = await Promise.all([getStorefront(), getMenu(), getOffers(), getEvents(), getReviewHighlights()]);
  const { home, general, ordering } = shop;
  return (
    <>
      <StructuredData data={restaurantData(shop)} />
      <Hero shop={shop} categories={menu.categories} />
      {home.showOffers && <OffersWindow offers={offers} menu={menu} currency={general.currency} />}
      {home.showPopular && <Popular menu={menu} currency={general.currency} />}
      {home.showPlanner && <Planner categories={menu.categories} />}
      {ordering.allowCustomDish && <YourDish />}
      {home.showEvents && <ComingEvents events={events} general={general} />}
      {home.showReviews && <KindWords reviews={reviews} />}
    </>
  );
}
