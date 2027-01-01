import type { Offer } from '@/lib/api/types';
import type { AdminOffer } from '../types';

/** What the form holds. «How it is used» is a choice of its own, so a coupon without its word yet can be told apart. */
export interface OfferValues {
  title: string;
  description: string;
  image: string | null;
  kind: AdminOffer['kind'];
  value: number | null;
  scope: AdminOffer['scope'];
  targetIds: string[];
  minSubtotal: number | null;
  maxDiscount: number | null;
  isCoupon: boolean;
  code: string;
  startsAt: string | null;
  endsAt: string | null;
  weekdays: number[];
  usageLimit: number | null;
  isActive: boolean;
  showOnHome: boolean;
}

export const blankOffer = (now: string): OfferValues => ({
  title: '', description: '', image: null, kind: 'percent', value: null, scope: 'order', targetIds: [],
  minSubtotal: null, maxDiscount: null, isCoupon: false, code: '', startsAt: now, endsAt: null, weekdays: [],
  usageLimit: null, isActive: true, showOnHome: true,
});

export const valuesOf = (offer: AdminOffer): OfferValues => ({
  title: offer.title,
  description: offer.description,
  image: offer.image,
  kind: offer.kind,
  value: offer.value || null,
  scope: offer.scope,
  targetIds: offer.targetIds,
  minSubtotal: offer.minSubtotal || null,
  maxDiscount: offer.maxDiscount,
  isCoupon: offer.code !== null,
  code: offer.code ?? '',
  startsAt: offer.startsAt,
  endsAt: offer.endsAt,
  weekdays: offer.weekdays,
  usageLimit: offer.usageLimit,
  isActive: offer.isActive,
  showOnHome: offer.showOnHome,
});

/** A new offer that starts out like an old one. It gets its own dates, and its own word if it is a coupon. */
export const likeOffer = (offer: AdminOffer, now: string): OfferValues => ({ ...valuesOf(offer), code: '', startsAt: now, endsAt: null });

export const toInput = ({ isCoupon, ...values }: OfferValues) => ({
  ...values,
  value: values.value ?? 0,
  minSubtotal: values.minSubtotal ?? 0,
  maxDiscount: values.kind === 'percent' ? values.maxDiscount : null,
  code: isCoupon ? values.code : null,
  startsAt: values.startsAt ?? undefined,
});

/** The pane customers will see, before the offer is saved. */
export const previewOf = (values: OfferValues, today: number): Offer => ({
  id: 'preview',
  title: values.title || 'عنوان العرض',
  description: values.description,
  image: values.image,
  kind: values.kind,
  value: values.value ?? 0,
  scope: values.scope,
  targetIds: values.targetIds,
  minSubtotal: values.minSubtotal ?? 0,
  code: values.isCoupon ? values.code || 'الكوبون' : null,
  endsAt: values.endsAt,
  weekdays: values.weekdays,
  isRunningToday: values.weekdays.includes(today),
});
