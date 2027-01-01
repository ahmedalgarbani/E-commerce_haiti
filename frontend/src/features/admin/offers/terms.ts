import { ITEMS, number, plural, WEEKDAYS } from '@/lib/format';
import type { AdminOffer } from '../types';

const CATEGORIES = { one: 'قسم واحد', two: 'قسمين', few: 'أقسام', many: 'قسمًا' };

interface Words {
  money: (amount: number) => string;
  /** The name of a dish or a category, if it still exists. */
  nameOf: (id: string) => string | undefined;
}

type Rules = Pick<AdminOffer, 'kind' | 'value' | 'scope' | 'targetIds' | 'minSubtotal' | 'maxDiscount'>;

/** What the offer gives, in one line: «خصم 15% على الحلويات، للطلبات من 5,000 ر.ي». */
export function termsOf(offer: Rules, { money, nameOf }: Words): string {
  const gift = { free_delivery: 'توصيل مجاني', percent: `خصم ${number(offer.value, 2)}%`, amount: `خصم ${money(offer.value)}` }[offer.kind];
  return [
    offer.kind === 'free_delivery' ? gift : `${gift} على ${targetOf(offer, nameOf)}`,
    offer.maxDiscount !== null && offer.kind === 'percent' && `بحد أقصى ${money(offer.maxDiscount)}`,
    offer.minSubtotal > 0 && `للطلبات من ${money(offer.minSubtotal)}`,
  ]
    .filter(Boolean)
    .join('، ');
}

function targetOf({ scope, targetIds }: Rules, nameOf: Words['nameOf']): string {
  if (scope === 'order') return 'الطلب كله';
  const names = targetIds.flatMap((id) => nameOf(id) ?? []);
  const isCategories = scope === 'categories';
  if (names.length === 0 || names.length > 2) return plural(targetIds.length, isCategories ? CATEGORIES : ITEMS);
  return `${isCategories ? (names.length === 1 ? 'قسم ' : 'قسمي ') : ''}${names.join(' و')}`;
}

/** «كل الخميس والجمعة», or nothing when it runs every day. */
export const daysOf = (weekdays: number[]): string => (weekdays.length === 0 || weekdays.length === 7 ? '' : `كل ${weekdays.map((day) => WEEKDAYS[day]).join(' و')}`);
