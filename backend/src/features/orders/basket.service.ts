import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { InjectDb, type Database } from '../../database/database.module.js';
import { deliveryZones, optionChoices, optionGroups, products, type ChosenOption, type CustomDish } from '../../database/schema/index.js';
import { isOrderable } from '../catalog/menu.service.js';
import type { Offer } from '../offers/offer-rules.js';
import { OffersService } from '../offers/offers.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { priceOrder, type Quote } from './domain/pricing.js';
import type { BasketItem, QuoteInput } from './orders.schema.js';

export interface BasketLine {
  kind: 'product' | 'custom';
  productId: string | null;
  categoryId: string | null;
  name: string;
  image: string | null;
  unitPrice: number | null;
  quantity: number;
  options: ChosenOption[];
  custom: CustomDish | null;
  note: string;
  leadHours: number;
  /** Why this line cannot be ordered as it is; null when it is fine. */
  problem: string | null;
}

export interface PricedBasket {
  lines: BasketLine[];
  quote: Quote;
  coupon: { code: string; isApplied: boolean; message: string | null } | null;
  zone: typeof deliveryZones.$inferSelect | null;
  /** Longest notice any item needs. */
  leadHours: number;
}

/** Turns what the browser sent into real items at real prices. Prices from the browser are never read. */
@Injectable()
export class BasketService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly offers: OffersService,
    private readonly settings: SettingsService,
  ) {}

  async price(input: Pick<QuoteInput, 'type' | 'zoneId' | 'couponCode' | 'items'>): Promise<PricedBasket> {
    const [lines, automaticOffers, { currency }, zone, couponLookup] = await Promise.all([
      this.readLines(input.items),
      this.offers.runningAutomatic(),
      this.settings.get('general'),
      input.type === 'delivery' && input.zoneId ? this.findZone(input.zoneId) : null,
      input.couponCode ? this.offers.findCoupon(input.couponCode) : null,
    ]);

    const coupon: Offer | null = couponLookup && 'offer' in couponLookup ? couponLookup.offer : null;
    const quote = priceOrder({
      lines: lines.map((line) => (line.problem ? { ...line, unitPrice: 0 } : line)),
      automaticOffers,
      coupon,
      deliveryFee: zone?.fee ?? 0,
      decimals: currency.decimals,
    });
    const message = couponLookup && 'problem' in couponLookup ? couponLookup.problem : quote.couponNotice;

    return {
      lines,
      quote,
      coupon: input.couponCode ? { code: coupon?.code ?? input.couponCode, isApplied: coupon !== null && message === null, message } : null,
      zone,
      leadHours: Math.max(0, ...lines.map((line) => line.leadHours)),
    };
  }

  private async findZone(id: string) {
    const [zone] = await this.db
      .select()
      .from(deliveryZones)
      .where(and(eq(deliveryZones.id, id), eq(deliveryZones.isActive, true)));
    return zone ?? null;
  }

  private async readLines(items: BasketItem[]): Promise<BasketLine[]> {
    const ids = items.flatMap((item) => (item.kind === 'product' ? [item.productId] : []));
    const found = ids.length === 0 ? [] : await this.db.query.products.findMany({
      where: inArray(products.id, ids),
      with: {
        category: { columns: { isPublished: true } },
        optionGroups: { orderBy: asc(optionGroups.sortOrder), with: { choices: { orderBy: asc(optionChoices.sortOrder) } } },
      },
    });
    const byId = new Map(found.map((product) => [product.id, product]));
    const wanted = new Map<string, number>();
    for (const item of items) {
      if (item.kind === 'product') wanted.set(item.productId, (wanted.get(item.productId) ?? 0) + item.quantity);
    }

    return items.map((item): BasketLine => {
      if (item.kind === 'custom') return customLine(item);

      const product = byId.get(item.productId);
      if (!product || !product.category.isPublished || !product.isPublished) {
        return { ...emptyLine(item), problem: 'لم يعد هذا الصنف في القائمة' };
      }
      const { options, problem } = readOptions(product.optionGroups, item.choiceIds);
      const isShort = product.trackStock && (wanted.get(product.id) ?? 0) > product.stockQty;
      return {
        ...emptyLine(item),
        categoryId: product.categoryId,
        name: product.name,
        image: product.images[0] ?? null,
        unitPrice: product.price + options.reduce((sum, option) => sum + option.priceDelta, 0),
        options,
        leadHours: product.leadHours,
        problem: !isOrderable(product)
          ? `«${product.name}» نفد حاليًا`
          : isShort
            ? `المتبقي من «${product.name}» هو ${product.stockQty} فقط`
            : problem,
      };
    });
  }
}

function emptyLine(item: Extract<BasketItem, { kind: 'product' }>): BasketLine {
  return {
    kind: 'product',
    productId: item.productId,
    categoryId: null,
    name: 'صنف غير متوفر',
    image: null,
    unitPrice: 0,
    quantity: item.quantity,
    options: [],
    custom: null,
    note: item.note,
    leadHours: 0,
    problem: null,
  };
}

function customLine(item: Extract<BasketItem, { kind: 'custom' }>): BasketLine {
  const { ingredients, details, servings, budget, image } = item;
  return {
    kind: 'custom',
    productId: null,
    categoryId: null,
    name: item.title,
    image,
    unitPrice: null,
    quantity: item.quantity,
    options: [],
    custom: { ingredients, details, servings, budget, image },
    note: '',
    leadHours: 0,
    problem: null,
  };
}

type GroupWithChoices = typeof optionGroups.$inferSelect & { choices: (typeof optionChoices.$inferSelect)[] };

function readOptions(groups: GroupWithChoices[], choiceIds: string[]): { options: ChosenOption[]; problem: string | null } {
  const chosen = new Set(choiceIds);
  const options: ChosenOption[] = [];
  let problem: string | null = null;

  for (const group of groups) {
    const picked = group.choices.filter((choice) => chosen.has(choice.id));
    for (const choice of picked) {
      chosen.delete(choice.id);
      options.push({ group: group.name, choice: choice.name, priceDelta: choice.priceDelta });
      if (!choice.isAvailable) problem ??= `«${choice.name}» غير متوفر حاليًا`;
    }
    if (group.isRequired && picked.length === 0) problem ??= `اختر ${group.name}`;
    if (group.type === 'single' && picked.length > 1) problem ??= `اختر خيارًا واحدًا من ${group.name}`;
  }
  if (chosen.size > 0) problem ??= 'تغيّرت خيارات هذا الصنف، اخترها من جديد';
  return { options, problem };
}
