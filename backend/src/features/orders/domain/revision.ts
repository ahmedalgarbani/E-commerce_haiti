import { roundMoney } from '../../../common/money.js';
import type { AppliedOffer } from '../../../database/schema/index.js';
import type { Offer } from '../../offers/offer-rules.js';
import { priceOrder, type PricingLine } from './pricing.js';

/** A line of a saved order, with what the offers need to know about it. */
export interface SavedLine extends PricingLine {
  id: string;
  kind: 'product' | 'custom';
  name: string;
  discount: number;
}

/** The money side of a saved order. */
export interface Bill {
  subtotal: number;
  itemDiscount: number;
  orderDiscount: number;
  deliveryFee: number;
  deliveryDiscount: number;
  /** Signed amount agreed with the customer. */
  adjustment: number;
  total: number;
  hasUnpricedItems: boolean;
  appliedOffers: AppliedOffer[];
}

/** What was agreed in the chat. Anything left out stays as it was. */
export interface Agreement {
  deliveryFee?: number;
  adjustment?: number;
  customPrices: { itemId: string; unitPrice: number | null }[];
  /** Zero takes the item off the order. */
  quantities: { itemId: string; quantity: number }[];
}

/**
 * The same order after the chat changed it. Offers are worked out again only when the quantity of a
 * menu item changes, and they never touch a custom dish or a delivery fee: those were agreed by hand.
 */
export function reviseOrder<Line extends SavedLine>(
  bill: Bill,
  lines: Line[],
  agreement: Agreement,
  offers: Offer[],
  decimals: number,
): { bill: Bill; lines: Line[] } {
  const round = (amount: number) => roundMoney(amount, decimals);
  const prices = new Map(agreement.customPrices.map(({ itemId, unitPrice }) => [itemId, unitPrice]));
  const quantities = new Map(agreement.quantities.map(({ itemId, quantity }) => [itemId, quantity]));
  const quantityOf = (line: Line) => quantities.get(line.id) ?? line.quantity;

  let left = lines
    .map((line) => ({
      ...line,
      quantity: quantityOf(line),
      unitPrice: line.kind === 'custom' && prices.has(line.id) ? prices.get(line.id)! : line.unitPrice,
    }))
    .filter(({ quantity }) => quantity > 0);

  let { itemDiscount, orderDiscount } = bill;
  let foodOffers = bill.appliedOffers.filter(({ isOnDelivery }) => !isOnDelivery);
  if (lines.some((line) => line.kind === 'product' && quantityOf(line) !== line.quantity)) {
    const quote = priceOrder({
      lines: left.map((line) => (line.kind === 'custom' ? { ...line, unitPrice: null } : line)),
      automaticOffers: offers.filter(({ code }) => code === null),
      coupon: offers.find(({ code }) => code !== null) ?? null,
      deliveryFee: 0,
      decimals,
    });
    ({ itemDiscount, orderDiscount, appliedOffers: foodOffers } = quote);
    left = left.map((line, index) => ({ ...line, discount: quote.lines[index]!.discount }));
  }

  // A fee agreed by hand replaces both the usual fee and the offer that covered it.
  const { deliveryFee = bill.deliveryFee, adjustment = bill.adjustment } = agreement;
  const isFeeKept = deliveryFee === bill.deliveryFee;
  const deliveryDiscount = isFeeKept ? bill.deliveryDiscount : 0;
  const deliveryOffers = isFeeKept ? bill.appliedOffers.filter(({ isOnDelivery }) => isOnDelivery) : [];

  const subtotal = round(left.reduce((sum, line) => sum + (line.unitPrice ?? 0) * line.quantity, 0));
  return {
    lines: left,
    bill: {
      subtotal,
      itemDiscount,
      orderDiscount,
      deliveryFee,
      deliveryDiscount,
      adjustment,
      total: round(subtotal - itemDiscount - orderDiscount + deliveryFee - deliveryDiscount + adjustment),
      hasUnpricedItems: left.some(({ unitPrice }) => unitPrice === null),
      appliedOffers: [...foodOffers, ...deliveryOffers],
    },
  };
}
