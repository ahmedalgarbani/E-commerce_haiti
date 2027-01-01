import type { ReactNode } from 'react';
import { OptionsSheet } from '@/features/menu/options-sheet';
import { Footer } from '@/features/shop/footer';
import { Announcement, Header } from '@/features/shop/header';
import { PhoneBar } from '@/features/shop/nav';
import { ShopProvider, type Shop } from '@/features/shop/shop-context';
import { TrayDrawer } from '@/features/tray/tray-drawer';
import { getEvents, getMenu, getOffers, getStorefront } from '@/lib/api/server';
import type { Menu } from '@/lib/api/types';

const complementsIn = (menu: Menu): Shop['complements'] =>
  menu.categories.flatMap(({ course, products }) =>
    course === 'side' || course === 'drink' ? products.filter((item) => item.isOrderable).map((item) => ({ item, course })) : [],
  );

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const [storefront, menu, offers, events] = await Promise.all([getStorefront(), getMenu(), getOffers(), getEvents()]);
  const freeDelivery = offers.find((offer) => offer.kind === 'free_delivery' && !offer.code && offer.isRunningToday && offer.minSubtotal > 0);
  const shop: Shop = { ...storefront, complements: complementsIn(menu), freeDeliveryFrom: freeDelivery?.minSubtotal ?? null };
  // A page with nothing on it is not worth a place in the menu.
  const hiddenLinks = [
    ...(storefront.ordering.allowCustomDish ? [] : ['/custom']),
    ...(offers.length > 0 ? [] : ['/offers']),
    ...(events.length > 0 ? [] : ['/events']),
  ];

  return (
    <ShopProvider shop={shop}>
      <a href="#content" className="sr-only z-50 rounded-xl bg-ink px-5 py-3 text-wall focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        تجاوز إلى المحتوى
      </a>
      <Announcement home={storefront.home} />
      <Header shop={storefront} hiddenLinks={hiddenLinks} />
      <main id="content">{children}</main>
      <Footer shop={storefront} hiddenLinks={hiddenLinks} />
      <PhoneBar hidden={hiddenLinks} />
      <TrayDrawer />
      <OptionsSheet />
    </ShopProvider>
  );
}
