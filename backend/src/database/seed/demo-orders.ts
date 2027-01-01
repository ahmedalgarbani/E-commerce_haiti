import type { OrderStatus, OrderType } from '../../features/orders/domain/order-status.js';

/** A random source that always tells the same story, so two runs give the same month. */
export function storyteller(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const between = (from: number, to: number) => from + Math.floor(next() * (to - from + 1));
  const happens = (share: number) => next() < share;
  /** Picks an entry with a chance in proportion to its weight. */
  const pick = <T>(entries: readonly (readonly [T, number])[]): T => {
    let left = next() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [value, weight] of entries) {
      left -= weight;
      if (left <= 0) return value;
    }
    return entries.at(-1)![0];
  };
  return { next, between, happens, pick };
}

export type Storyteller = ReturnType<typeof storyteller>;

/** Orders on a usual day, starting from Sunday. Thursday and Friday are the busy ones. */
const BY_WEEKDAY = [10, 9, 10, 12, 18, 21, 13];

/** Lunch is the main meal; the evening belongs to sweets. */
const BY_HOUR: [hour: number, weight: number][] = [
  [10, 2], [11, 4], [12, 9], [13, 12], [14, 8], [15, 4], [16, 4], [17, 5], [18, 6], [19, 9], [20, 12], [21, 11], [22, 7], [23, 2],
];

export const ORDER_TYPES: [OrderType, number][] = [['delivery', 62], ['pickup', 26], ['dine_in', 12]];

/** When the orders of one day came in, as minutes after its midnight. */
export function timesOfDay(weekday: number, growth: number, tell: Storyteller): number[] {
  const total = Math.round(BY_WEEKDAY[weekday]! * growth * (0.8 + tell.next() * 0.4));
  return Array.from({ length: total }, () => tell.pick(BY_HOUR) * 60 + tell.between(0, 59)).toSorted((a, b) => a - b);
}

/** Ages in minutes of the orders still in the kitchen, so there is something to see at any hour of the day. */
export const RIGHT_NOW = [3, 8, 17, 23, 34, 46, 58, 75, 98];

/** How far an order of this age has come. Fresh ones are still on their way through the kitchen. */
export function fateOf(ageInMinutes: number, type: OrderType, tell: Storyteller): OrderStatus {
  if (ageInMinutes < 12) return 'pending';
  if (ageInMinutes < 25) return tell.pick([['pending', 4], ['confirmed', 5]]);
  if (ageInMinutes < 60) return tell.pick([['preparing', 6], ['confirmed', 2], ['pending', 2]]);
  if (ageInMinutes < 110) return tell.pick([[type === 'delivery' ? 'out_for_delivery' : 'ready', 5], ['completed', 4], ['pending', 1]]);
  if (ageInMinutes < 24 * 60) return tell.pick([['completed', 15], ['cancelled', 2], ['pending', 2]]);
  return tell.pick([['completed', 71], ['cancelled', 9], ['abandoned', 20]]);
}

/** The steps an order took to reach its state, with the minutes each one came after the order. */
export function pathTo(status: OrderStatus, type: OrderType, tell: Storyteller): { status: OrderStatus; after: number }[] {
  if (status === 'pending') return [];
  if (status === 'abandoned') return [{ status, after: 24 * 60 + tell.between(0, 9) }];
  if (status === 'cancelled') return [{ status, after: tell.between(5, 40) }];
  const steps: OrderStatus[] = ['confirmed', 'preparing', 'ready', ...(type === 'delivery' ? (['out_for_delivery'] as const) : []), 'completed'];
  let after = 0;
  return steps.slice(0, steps.indexOf(status) + 1).map((step) => {
    after += step === 'confirmed' ? tell.between(2, 9) : tell.between(6, 20);
    return { status: step, after };
  });
}

const FIRST_NAMES = ['أحمد', 'فاطمة', 'محمد', 'أروى', 'خالد', 'بلقيس', 'وليد', 'هدى', 'عمار', 'أمل', 'ياسر', 'سمية', 'طارق', 'إيمان', 'صالح', 'نجلاء', 'مراد', 'جميلة', 'عبدالله', 'رنا'];
const LAST_NAMES = ['الحداد', 'الشامي', 'الصبري', 'باوزير', 'المقطري', 'العنسي', 'المطري', 'السقاف', 'اليافعي'];

/** The demonstration's own numbers; nobody real is given one. */
export const DEMO_PHONES = '9677700019';

export const PEOPLE = Array.from({ length: 64 }, (_, i) => ({
  name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 4) % LAST_NAMES.length]}`,
  phone: `${DEMO_PHONES}${String(i).padStart(2, '0')}`,
}));

export const ADDRESSES = ['شارع جمال، عمارة الأمل الدور الثالث', 'حي الجامعة، خلف المكتبة', 'شارع الزبيري، فوق الصيدلية', 'حارة الأبهر، البيت الأزرق', 'شارع تعز، بجانب المدرسة'];
export const PAYMENT_METHODS = ['نقدًا عند الاستلام', 'حوالة', 'محفظة إلكترونية'];

export const CUSTOM_DISHES = [
  { name: 'كبسة ربيان', ingredients: ['ربيان', 'أرز', 'طماطم', 'بهارات'], details: 'الربيان وسط، والأرز حبته طويلة.', servings: 4, price: 9000 },
  { name: 'كيكة تمر بدون سكر', ingredients: ['تمر', 'دقيق بر', 'جوز'], details: 'لشخص عنده سكري، نكتفي بحلاوة التمر.', servings: 8, price: 11000 },
  { name: 'حنيذ لحم', ingredients: ['لحم غنم', 'ورق موز', 'بهارات'], details: 'مطبوخ في التنور على الطريقة التهامية.', servings: 5, price: 18000 },
  { name: 'مقلوبة باذنجان', ingredients: ['باذنجان', 'دجاج', 'أرز', 'لوز'], details: 'بدون بصل لو سمحتم.', servings: 4, price: 8000 },
];

export const OPINIONS: [rating: number, comment: string][] = [
  [5, 'وصلت وهي تغلي فعلًا، والحلبة خفيفة.'],
  [5, 'طعمها مثل حق البيت.'],
  [4, 'لذيذة جدًا، بس تمنيت الكمية أكبر شوية.'],
  [5, 'العيال خلصوها قبل ما أوصل السفرة.'],
  [3, 'الطعم حلو لكن تأخر التوصيل.'],
  [5, 'العسل منفصل وهذا اللي خلاها مقرمشة.'],
  [4, 'مضبوطة، أطلبها كل جمعة.'],
  [5, ''],
];
