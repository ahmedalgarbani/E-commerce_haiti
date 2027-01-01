import { describe, expect, it } from 'vitest';
import type { Offer } from '../../offers/offer-rules.js';
import { priceOrder, type PricingInput, type PricingLine } from './pricing.js';

const offer = (patch: Partial<Offer>): Offer => ({
  id: patch.title ?? 'offer',
  title: 'offer',
  kind: 'percent',
  value: 10,
  scope: 'order',
  targetIds: [],
  minSubtotal: 0,
  maxDiscount: null,
  code: null,
  startsAt: new Date(0),
  endsAt: null,
  weekdays: [],
  usageLimit: null,
  usedCount: 0,
  isActive: true,
  ...patch,
});

const line = (patch: Partial<PricingLine>): PricingLine => ({
  productId: 'saltah',
  categoryId: 'popular',
  unitPrice: 3000,
  quantity: 1,
  ...patch,
});

const price = (patch: Partial<PricingInput>) =>
  priceOrder({ lines: [line({})], automaticOffers: [], coupon: null, deliveryFee: 0, decimals: 0, ...patch });

describe('priceOrder', () => {
  it('adds lines and the delivery fee', () => {
    const quote = price({ lines: [line({ quantity: 2 }), line({ productId: 'tea', unitPrice: 500 })], deliveryFee: 1000 });
    expect(quote).toMatchObject({ subtotal: 6500, total: 7500, hasUnpricedItems: false });
  });

  it('gives each line only its best item offer', () => {
    const quote = price({
      automaticOffers: [
        offer({ title: 'small', scope: 'products', targetIds: ['saltah'], value: 10 }),
        offer({ title: 'large', scope: 'categories', targetIds: ['popular'], value: 20 }),
      ],
    });
    expect(quote.itemDiscount).toBe(600);
    expect(quote.appliedOffers).toEqual([{ id: 'large', title: 'large', amount: 600, isOnDelivery: false }]);
  });

  it('takes a fixed amount off every unit, never below zero', () => {
    const fixed = (value: number) => [offer({ kind: 'amount', value, scope: 'products', targetIds: ['saltah'] })];
    expect(price({ lines: [line({ quantity: 3 })], automaticOffers: fixed(500) }).itemDiscount).toBe(1500);
    expect(price({ automaticOffers: fixed(9000) }).total).toBe(0);
  });

  it('uses the coupon only when it beats the automatic order offer', () => {
    const automaticOffers = [offer({ title: 'auto', value: 15 })];
    const weak = price({ automaticOffers, coupon: offer({ title: 'weak', code: 'W', value: 5 }) });
    expect(weak.orderDiscount).toBe(450);
    expect(weak.couponNotice).toContain('أفضل');

    const strong = price({ automaticOffers, coupon: offer({ title: 'strong', code: 'S', value: 25 }) });
    expect(strong.orderDiscount).toBe(750);
    expect(strong.couponNotice).toBeNull();
  });

  it('respects the minimum order and the discount cap', () => {
    const coupon = offer({ code: 'C', value: 50, minSubtotal: 5000, maxDiscount: 1000 });
    expect(price({ coupon }).couponNotice).toContain('5,000');
    expect(price({ coupon, lines: [line({ quantity: 2 })] }).orderDiscount).toBe(1000);
  });

  it('limits a scoped coupon to the items it covers', () => {
    const coupon = offer({ code: 'SWEET', value: 50, scope: 'categories', targetIds: ['sweets'] });
    const quote = price({ coupon, lines: [line({}), line({ productId: 'kunafa', categoryId: 'sweets', unitPrice: 2000 })] });
    expect(quote.orderDiscount).toBe(1000);
    expect(price({ coupon }).couponNotice).toContain('لا يشمل');
  });

  it('waives delivery without touching the food total', () => {
    const quote = price({ deliveryFee: 1500, automaticOffers: [offer({ kind: 'free_delivery', value: 0, minSubtotal: 2000 })] });
    expect(quote).toMatchObject({ deliveryDiscount: 1500, total: 3000 });
  });

  it('keeps a custom dish out of the total until its price is agreed', () => {
    const quote = price({ lines: [line({}), line({ productId: null, categoryId: null, unitPrice: null })] });
    expect(quote).toMatchObject({ total: 3000, hasUnpricedItems: true });
  });
});
