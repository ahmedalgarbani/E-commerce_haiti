import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { roundMoney } from '../../common/money.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { categories, optionChoices, optionGroups, orderItems, orders, products } from '../../database/schema/index.js';
import { covers, discountOn, type Offer } from '../offers/offer-rules.js';
import { OffersService } from '../offers/offers.service.js';
import { SettingsService } from '../settings/settings.service.js';

const POPULAR_WINDOW_DAYS = 60;
const POPULAR_COUNT = 8;
const DAY = 24 * 60 * 60 * 1000;

const withOptions = {
  optionGroups: {
    orderBy: asc(optionGroups.sortOrder),
    with: { choices: { orderBy: asc(optionChoices.sortOrder) } },
  },
} as const;

/** The menu as customers see it: published items only, with today's offers already applied. */
@Injectable()
export class MenuService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly offers: OffersService,
    private readonly settings: SettingsService,
  ) {}

  async menu() {
    const [groups, items, running, { currency }, reviews, popularIds] = await Promise.all([
      this.db
        .select()
        .from(categories)
        .where(eq(categories.isPublished, true))
        .orderBy(asc(categories.sortOrder), asc(categories.name)),
      this.db.query.products.findMany({
        where: eq(products.isPublished, true),
        orderBy: [asc(products.sortOrder), asc(products.name)],
        with: withOptions,
      }),
      this.offers.runningAutomatic(),
      this.settings.get('general'),
      this.settings.get('reviews'),
      this.popularIds(),
    ]);

    const visible = groups
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        course: category.course,
        image: category.image,
        isHighlighted: category.isHighlighted,
        products: items
          .filter((product) => product.categoryId === category.id)
          .map((product) => toMenuItem(product, running, { decimals: currency.decimals, hasRatings: reviews.isEnabled })),
      }))
      .filter((category) => category.products.length > 0);

    return { categories: visible, popularIds };
  }

  async product(slug: string) {
    const product = await this.db.query.products.findFirst({
      where: and(eq(products.slug, slug), eq(products.isPublished, true)),
      with: { ...withOptions, category: true },
    });
    if (!product || !product.category.isPublished) throw new NotFoundException('هذا الصنف غير موجود في القائمة');

    const [running, { currency }, reviews] = await Promise.all([this.offers.runningAutomatic(), this.settings.get('general'), this.settings.get('reviews')]);
    const { category } = product;
    return {
      ...toMenuItem(product, running, { decimals: currency.decimals, hasRatings: reviews.isEnabled }),
      description: product.description,
      ingredients: product.ingredients,
      updatedAt: product.updatedAt,
      category: { id: category.id, name: category.name, slug: category.slug, course: category.course },
    };
  }

  /** What sold most lately, filled up with the items the restaurant features. */
  private async popularIds(): Promise<string[]> {
    const since = new Date(Date.now() - POPULAR_WINDOW_DAYS * DAY);
    const sold = await this.db
      .select({ id: orderItems.productId })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .innerJoin(products, and(eq(products.id, orderItems.productId), eq(products.isPublished, true)))
      .where(and(gte(orders.createdAt, since), inArray(orders.status, ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'])))
      .groupBy(orderItems.productId)
      .having(gte(count(), 2))
      .orderBy(desc(sql`sum(${orderItems.quantity})`))
      .limit(POPULAR_COUNT);
    const featured = await this.db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.isFeatured, true), eq(products.isPublished, true)))
      .orderBy(asc(products.sortOrder))
      .limit(POPULAR_COUNT);
    return [...new Set([...sold, ...featured].map((row) => row.id!))].slice(0, POPULAR_COUNT);
  }
}

type ProductWithOptions = typeof products.$inferSelect & {
  optionGroups: (typeof optionGroups.$inferSelect & { choices: (typeof optionChoices.$inferSelect)[] })[];
};

export function isOrderable(product: typeof products.$inferSelect): boolean {
  return product.isPublished && product.availability === 'available' && (!product.trackStock || product.stockQty > 0);
}

function toMenuItem(product: ProductWithOptions, running: Offer[], { decimals, hasRatings }: { decimals: number; hasRatings: boolean }) {
  const offer = bestVisibleOffer(product, running);
  return {
    id: product.id,
    categoryId: product.categoryId,
    name: product.name,
    slug: product.slug,
    summary: product.summary,
    price: product.price,
    finalPrice: offer ? roundMoney(product.price - offer.amount, decimals) : product.price,
    offer: offer ? { title: offer.offer.title, kind: offer.offer.kind, value: offer.offer.value, endsAt: offer.offer.endsAt } : null,
    images: product.images,
    prepMinutes: product.prepMinutes,
    leadHours: product.leadHours,
    serves: product.serves,
    spiceLevel: product.spiceLevel,
    isOrderable: isOrderable(product),
    /** Shown as "only N left"; never reveals a comfortable stock level. */
    remaining: product.trackStock && product.stockQty > 0 && product.stockQty <= product.lowStockAt ? product.stockQty : null,
    rating: hasRatings && product.ratingCount > 0 ? { average: product.ratingAvg, count: product.ratingCount } : null,
    optionGroups: product.optionGroups.map((group) => ({
      id: group.id,
      name: group.name,
      type: group.type,
      isRequired: group.isRequired,
      choices: group.choices.map(({ id, name, priceDelta, isDefault, isAvailable }) => ({ id, name, priceDelta, isDefault, isAvailable })),
    })),
  };
}

/** An offer that needs a minimum order cannot be promised on a single item's price. */
function bestVisibleOffer(product: { id: string; categoryId: string; price: number }, running: Offer[]) {
  return running
    .filter((o) => o.scope !== 'order' && o.kind !== 'free_delivery' && o.minSubtotal === 0)
    .filter((o) => covers(o, { productId: product.id, categoryId: product.categoryId }))
    .map((offer) => ({ offer, amount: discountOn(offer, product.price) }))
    .filter(({ amount }) => amount > 0)
    .toSorted((a, b) => b.amount - a.amount)[0];
}
