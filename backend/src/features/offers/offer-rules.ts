import type { offerKind, offerScope } from '../../database/schema/offers.js';

export type OfferKind = (typeof offerKind.enumValues)[number];
export type OfferScope = (typeof offerScope.enumValues)[number];

export interface Offer {
  id: string;
  title: string;
  kind: OfferKind;
  value: number;
  scope: OfferScope;
  targetIds: string[];
  minSubtotal: number;
  maxDiscount: number | null;
  code: string | null;
  startsAt: Date;
  endsAt: Date | null;
  weekdays: number[];
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

export type OfferState = 'paused' | 'scheduled' | 'running' | 'off_day' | 'used_up' | 'ended';

export function offerState(offer: Offer, now: Date, weekday: number): OfferState {
  if (!offer.isActive) return 'paused';
  if (offer.endsAt && offer.endsAt <= now) return 'ended';
  if (offer.usageLimit !== null && offer.usedCount >= offer.usageLimit) return 'used_up';
  if (offer.startsAt > now) return 'scheduled';
  if (offer.weekdays.length > 0 && !offer.weekdays.includes(weekday)) return 'off_day';
  return 'running';
}

export function covers(offer: Offer, item: { productId: string | null; categoryId: string | null }): boolean {
  if (offer.scope === 'order') return true;
  const target = offer.scope === 'products' ? item.productId : item.categoryId;
  return target !== null && offer.targetIds.includes(target);
}

/** What an offer takes off `amount`, which covers `quantity` units. Never more than the amount itself. */
export function discountOn(offer: Offer, amount: number, quantity = 1): number {
  if (offer.kind === 'free_delivery') return 0;
  const raw = offer.kind === 'percent' ? (amount * offer.value) / 100 : offer.value * quantity;
  const capped = offer.maxDiscount !== null && offer.scope === 'order' ? Math.min(raw, offer.maxDiscount) : raw;
  return Math.min(capped, amount);
}
