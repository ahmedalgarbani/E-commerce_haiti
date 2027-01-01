import { roundMoney } from '../../../common/money.js';
import type { AppliedOffer } from '../../../database/schema/index.js';
import { covers, discountOn, type Offer } from '../../offers/offer-rules.js';

export interface PricingLine {
  productId: string | null;
  categoryId: string | null;
  /** Null for a custom dish: its price is agreed later on WhatsApp. */
  unitPrice: number | null;
  quantity: number;
}

export interface PricedLine extends PricingLine {
  gross: number | null;
  discount: number;
  offerTitle: string | null;
}

export interface Quote {
  lines: PricedLine[];
  subtotal: number;
  itemDiscount: number;
  orderDiscount: number;
  deliveryFee: number;
  deliveryDiscount: number;
  total: number;
  hasUnpricedItems: boolean;
  appliedOffers: AppliedOffer[];
  /** Why a coupon that exists changed nothing; null when it was used or none was given. */
  couponNotice: string | null;
}

export interface PricingInput {
  lines: PricingLine[];
  /** Offers running right now that need no code. */
  automaticOffers: Offer[];
  coupon: Offer | null;
  deliveryFee: number;
  decimals: number;
}

/**
 * Offers do not pile up: each line takes its single best item offer, then the whole order takes
 * the better of the best order offer and the coupon. Free delivery is counted separately.
 */
export function priceOrder(input: PricingInput): Quote {
  const round = (amount: number) => roundMoney(amount, input.decimals);
  const applied = new Map<string, AppliedOffer>();
  const note = (offer: Offer, amount: number) => {
    const entry = applied.get(offer.id) ?? { id: offer.id, title: offer.title, amount: 0, isOnDelivery: offer.kind === 'free_delivery' };
    entry.amount = round(entry.amount + amount);
    applied.set(offer.id, entry);
  };

  const subtotal = round(
    input.lines.reduce((sum, line) => sum + (line.unitPrice ?? 0) * line.quantity, 0),
  );
  const isReached = (offer: Offer) => subtotal >= offer.minSubtotal;
  const itemOffers = input.automaticOffers.filter((o) => o.scope !== 'order' && o.kind !== 'free_delivery' && isReached(o));
  const orderOffers = input.automaticOffers.filter((o) => o.scope === 'order' && o.kind !== 'free_delivery' && isReached(o));

  const lines = input.lines.map((line): PricedLine => {
    if (line.unitPrice === null) return { ...line, gross: null, discount: 0, offerTitle: null };
    const gross = round(line.unitPrice * line.quantity);
    const best = pickBest(
      itemOffers.filter((offer) => covers(offer, line)),
      (offer) => round(discountOn(offer, gross, line.quantity)),
    );
    if (best) note(best.offer, best.amount);
    return { ...line, gross, discount: best?.amount ?? 0, offerTitle: best?.offer.title ?? null };
  });

  const itemDiscount = round(lines.reduce((sum, line) => sum + line.discount, 0));
  const afterItems = round(subtotal - itemDiscount);

  const { coupon } = input;
  const couponAmount = coupon && isReached(coupon) ? round(couponDiscount(coupon, lines, afterItems)) : 0;
  const bestOrderOffer = pickBest(orderOffers, (offer) => round(discountOn(offer, afterItems)));

  const isCouponBetter = couponAmount > 0 && couponAmount >= (bestOrderOffer?.amount ?? 0);
  const orderDiscount = isCouponBetter ? couponAmount : (bestOrderOffer?.amount ?? 0);
  if (coupon && isCouponBetter) note(coupon, couponAmount);
  else if (bestOrderOffer) note(bestOrderOffer.offer, bestOrderOffer.amount);

  const freeDelivery =
    input.deliveryFee > 0
      ? [...input.automaticOffers, ...(coupon ? [coupon] : [])].find((o) => o.kind === 'free_delivery' && isReached(o))
      : undefined;
  const deliveryDiscount = freeDelivery ? input.deliveryFee : 0;
  if (freeDelivery) note(freeDelivery, deliveryDiscount);

  return {
    lines,
    subtotal,
    itemDiscount,
    orderDiscount,
    deliveryFee: input.deliveryFee,
    deliveryDiscount,
    total: round(afterItems - orderDiscount + input.deliveryFee - deliveryDiscount),
    hasUnpricedItems: lines.some((line) => line.gross === null),
    appliedOffers: [...applied.values()],
    couponNotice: coupon ? couponNotice(coupon, { isReached: isReached(coupon), isCouponBetter, couponAmount, deliveryFee: input.deliveryFee }) : null,
  };
}

function pickBest(offers: Offer[], amountOf: (offer: Offer) => number) {
  let best: { offer: Offer; amount: number } | null = null;
  for (const offer of offers) {
    const amount = amountOf(offer);
    if (amount > (best?.amount ?? 0)) best = { offer, amount };
  }
  return best;
}

function couponDiscount(coupon: Offer, lines: PricedLine[], afterItems: number): number {
  if (coupon.scope === 'order') return discountOn(coupon, afterItems);
  return lines
    .filter((line) => line.gross !== null && covers(coupon, line))
    .reduce((sum, line) => sum + discountOn(coupon, line.gross! - line.discount, line.quantity), 0);
}

function couponNotice(
  coupon: Offer,
  result: { isReached: boolean; isCouponBetter: boolean; couponAmount: number; deliveryFee: number },
): string | null {
  if (!result.isReached) return `يعمل هذا الكوبون عندما يصل طلبك إلى ${coupon.minSubtotal.toLocaleString('en-US')}`;
  if (coupon.kind === 'free_delivery') return result.deliveryFee > 0 ? null : 'هذا الكوبون للتوصيل المجاني فقط';
  if (result.couponAmount === 0) return 'هذا الكوبون لا يشمل الأصناف التي اخترتها';
  return result.isCouponBetter ? null : 'لديك خصم أفضل من هذا الكوبون وقد طبّقناه لك';
}
