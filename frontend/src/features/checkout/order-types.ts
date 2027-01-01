import { ForkKnife, Moped, Storefront } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { OrderType, Settings, Storefront as Shop } from '@/lib/api/types';

export const ORDER_TYPES: Record<OrderType, { label: string; hint: string; icon: Icon; setting: keyof Settings['ordering'] }> = {
  delivery: { label: 'توصيل', hint: 'إلى بابك', icon: Moped, setting: 'allowDelivery' },
  pickup: { label: 'استلام', hint: 'تمر وتأخذه', icon: Storefront, setting: 'allowPickup' },
  dine_in: { label: 'في المطعم', hint: 'على طاولتك', icon: ForkKnife, setting: 'allowDineIn' },
};

/** Delivery needs somewhere to deliver to, so it is not offered before the first zone is added. */
export const typesOffered = ({ ordering, zones }: Pick<Shop, 'ordering' | 'zones'>) =>
  (Object.keys(ORDER_TYPES) as OrderType[]).filter((type) => ordering[ORDER_TYPES[type].setting] && (type !== 'delivery' || zones.length > 0));
