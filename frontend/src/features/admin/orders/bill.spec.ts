import { describe, expect, it } from 'vitest';
import type { OrderItem } from '../types';
import { totalAfter } from './bill';

const item = (part: Partial<OrderItem>): OrderItem => ({
  id: 'a', kind: 'product', productId: null, name: '', image: null, unitPrice: 1000, quantity: 2, discount: 0, options: [], custom: null, note: '', ...part,
});
const order = { items: [item({}), item({ id: 'pot', kind: 'custom', unitPrice: null, quantity: 1 })], itemDiscount: 200, orderDiscount: 0, deliveryFee: 500, deliveryDiscount: 500 };

describe('agreeing on a price', () => {
  it('adds the price of the special dish and keeps the delivery offer', () => {
    expect(totalAfter(order, { deliveryFee: 500, adjustment: 0, customPrices: { pot: 3000 } })).toBe(4800);
  });

  it('lets a fee agreed by hand replace the offer, and takes the agreed discount off', () => {
    expect(totalAfter(order, { deliveryFee: 700, adjustment: -300, customPrices: { pot: null } })).toBe(2200);
  });
});
