import { describe, expect, it } from 'vitest';
import type { Offer } from '../../offers/offer-rules.js';
import { reviseOrder, type Agreement, type Bill, type SavedLine } from './revision.js';

const offer = (patch: Partial<Offer>): Offer => ({
  id: 'ten', title: 'خصم', kind: 'percent', value: 10, scope: 'order', targetIds: [], minSubtotal: 0, maxDiscount: null, code: null,
  startsAt: new Date(0), endsAt: null, weekdays: [], usageLimit: null, usedCount: 0, isActive: true, ...patch,
});
const line = (patch: Partial<SavedLine>): SavedLine => ({
  id: 'bread', kind: 'product', name: 'خبز', productId: 'bread', categoryId: 'bakery', unitPrice: 1000, quantity: 2, discount: 0, ...patch,
});
const pot = line({ id: 'pot', kind: 'custom', name: 'قدر', productId: null, categoryId: null, unitPrice: null, quantity: 1 });
const ten = { id: 'ten', title: 'خصم', amount: 200, isOnDelivery: false };
const freeRide = { id: 'ride', title: 'توصيل مجاني', amount: 500, isOnDelivery: true };
const bill: Bill = {
  subtotal: 2000, itemDiscount: 0, orderDiscount: 200, deliveryFee: 500, deliveryDiscount: 500, adjustment: 0,
  total: 1800, hasUnpricedItems: true, appliedOffers: [ten, freeRide],
};
const revise = (agreement: Partial<Agreement>, offers: Offer[] = [offer({})]) =>
  reviseOrder(bill, [line({}), pot], { customPrices: [], quantities: [], ...agreement }, offers, 0);

describe('reviseOrder', () => {
  it('adds the price of a custom dish and leaves every discount as it was', () => {
    const { bill: after } = revise({ customPrices: [{ itemId: 'pot', unitPrice: 3000 }] });
    expect(after).toMatchObject({ subtotal: 5000, orderDiscount: 200, deliveryDiscount: 500, total: 4800, hasUnpricedItems: false });
  });

  it('lets a fee agreed by hand replace the offer on it', () => {
    const { bill: after } = revise({ deliveryFee: 700, adjustment: -300 });
    expect(after).toMatchObject({ deliveryFee: 700, deliveryDiscount: 0, total: 2200, appliedOffers: [ten] });
  });

  it('works the offers out again for a new quantity, without counting the custom dish', () => {
    const { bill: after, lines } = revise({ quantities: [{ itemId: 'bread', quantity: 5 }], customPrices: [{ itemId: 'pot', unitPrice: 3000 }] });
    expect(after).toMatchObject({ subtotal: 8000, orderDiscount: 500, total: 7500 });
    expect(after.appliedOffers).toEqual([{ ...ten, amount: 500 }, freeRide]);
    expect(lines.map(({ quantity }) => quantity)).toEqual([5, 1]);
  });

  it('drops an offer whose smallest order is no longer reached', () => {
    const { bill: after } = revise({ quantities: [{ itemId: 'bread', quantity: 1 }] }, [offer({ minSubtotal: 1500 })]);
    expect(after).toMatchObject({ subtotal: 1000, orderDiscount: 0, total: 1000, appliedOffers: [freeRide] });
  });

  it('takes an item off the order at zero', () => {
    const { bill: after, lines } = revise({ quantities: [{ itemId: 'pot', quantity: 0 }] });
    expect(lines.map(({ id }) => id)).toEqual(['bread']);
    expect(after).toMatchObject({ total: 1800, hasUnpricedItems: false });
  });

  it('gives each line its own discount again', () => {
    const { lines, bill: after } = revise({ quantities: [{ itemId: 'bread', quantity: 4 }] }, [offer({ scope: 'products', targetIds: ['bread'], kind: 'amount', value: 100 })]);
    expect(lines[0]!.discount).toBe(400);
    expect(after).toMatchObject({ itemDiscount: 400, orderDiscount: 0, total: 3600 });
  });
});
