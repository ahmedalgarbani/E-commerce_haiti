import type { EventPage, Menu, ProductPage, Review, Storefront } from './api/types';

export const SITE_URL = (process.env.PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export const absolute = (path: string) => new URL(path, SITE_URL).toString();

/**
 * The picture on the card that chats draw for a link: the page's own, else the one chosen in the
 * settings. The API keeps a JPG of every picture for this, because not every app reads WebP.
 */
export function linkCard({ seo }: Storefront, picture?: string | null): string[] {
  const chosen = picture ?? seo.image;
  return [chosen ? chosen.replace(/\/1200\.webp$/, '/card.jpg') : '/share.jpg'];
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const restaurantId = () => `${SITE_URL}/#restaurant`;

/** Facts for search engines, in schema.org terms. Only what the page really says. */
export function restaurantData({ general, contact, hours, ordering, seo }: Storefront) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': restaurantId(),
    name: general.name,
    description: seo.description || general.tagline,
    url: SITE_URL,
    image: seo.image ? absolute(seo.image) : absolute('/share.jpg'),
    telephone: contact.phone || (contact.whatsapp ? `+${contact.whatsapp}` : undefined),
    email: contact.email || undefined,
    servesCuisine: ['يمني', 'حلويات'],
    currenciesAccepted: general.currency.code,
    hasMenu: absolute('/menu'),
    acceptsReservations: ordering.allowDineIn,
    address: {
      '@type': 'PostalAddress',
      streetAddress: contact.address || undefined,
      addressLocality: contact.city || undefined,
      addressCountry: contact.country,
    },
    openingHoursSpecification: hours.days.flatMap((day, index) =>
      day.isClosed ? [] : [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY_NAMES[index], opens: day.open, closes: day.close }],
    ),
    sameAs: [contact.instagram, contact.facebook, contact.tiktok, contact.snapchat, contact.x].filter(Boolean),
  };
}

export function menuData(menu: Menu, currency: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    inLanguage: 'ar',
    url: absolute('/menu'),
    hasMenuSection: menu.categories.map((category) => ({
      '@type': 'MenuSection',
      name: category.name,
      description: category.description || undefined,
      hasMenuItem: category.products.map((item) => ({
        '@type': 'MenuItem',
        name: item.name,
        description: item.summary || undefined,
        url: absolute(`/menu/${item.slug}`),
        image: item.images[0] && absolute(item.images[0]),
        offers: { '@type': 'Offer', price: item.finalPrice, priceCurrency: currency },
      })),
    })),
  };
}

export function productData(product: ProductPage, reviews: Review[], currency: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.summary,
    image: product.images.map(absolute),
    category: product.category.name,
    offers: {
      '@type': 'Offer',
      url: absolute(`/menu/${product.slug}`),
      price: product.finalPrice,
      priceCurrency: currency,
      availability: `https://schema.org/${product.isOrderable ? 'InStock' : 'OutOfStock'}`,
      seller: { '@id': restaurantId() },
    },
    aggregateRating: product.rating
      ? { '@type': 'AggregateRating', ratingValue: product.rating.average.toFixed(1), reviewCount: product.rating.count }
      : undefined,
    review: reviews.slice(0, 5).map((review) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: review.author },
      datePublished: review.createdAt.slice(0, 10),
      reviewBody: review.comment || undefined,
      reviewRating: { '@type': 'Rating', ratingValue: review.rating, bestRating: 5 },
    })),
  };
}

export function eventData(event: EventPage, { general, contact }: Storefront) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FoodEvent',
    name: event.title,
    description: event.summary || event.description,
    startDate: event.startsAt,
    endDate: event.endsAt ?? undefined,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: event.image ? [absolute(event.image)] : undefined,
    url: absolute(`/events/${event.slug}`),
    location: {
      '@type': 'Place',
      name: event.location || general.name,
      address: { '@type': 'PostalAddress', streetAddress: contact.address, addressLocality: contact.city, addressCountry: contact.country },
    },
    organizer: { '@type': 'Restaurant', '@id': restaurantId(), name: general.name, url: SITE_URL },
    offers:
      event.pricePerGuest === null
        ? undefined
        : {
            '@type': 'Offer',
            price: event.pricePerGuest,
            priceCurrency: general.currency.code,
            url: absolute(`/events/${event.slug}`),
            availability: `https://schema.org/${event.seatsLeft === 0 ? 'SoldOut' : 'InStock'}`,
          },
  };
}

export function trailData(trail: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: absolute(path) })),
  };
}
