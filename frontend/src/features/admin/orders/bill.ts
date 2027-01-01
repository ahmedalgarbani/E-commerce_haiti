import type { OrderDetail } from '../types';

export interface PriceEdit {
  deliveryFee: number;
  /** Agreed by hand: below zero is a discount, above it an extra. */
  adjustment: number;
  /** Price of one portion of each dish the customer described. */
  customPrices: Record<string, number | null>;
}

type Priced = Pick<OrderDetail, 'items' | 'itemDiscount' | 'orderDiscount' | 'deliveryFee' | 'deliveryDiscount'>;

/** What the order will cost once the edit is saved, worked out the way the API does it. */
export function totalAfter(order: Priced, { deliveryFee, adjustment, customPrices }: PriceEdit): number {
  const subtotal = order.items.reduce((sum, item) => {
    const price = item.kind === 'custom' ? customPrices[item.id] : item.unitPrice;
    return sum + (price ?? 0) * item.quantity;
  }, 0);
  // A fee agreed by hand replaces both the usual fee and the offer on it.
  const deliveryDiscount = deliveryFee === order.deliveryFee ? order.deliveryDiscount : 0;
  return subtotal - order.itemDiscount - order.orderDiscount + deliveryFee - deliveryDiscount + adjustment;
}
