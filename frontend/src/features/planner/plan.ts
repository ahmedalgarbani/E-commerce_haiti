import type { Course, MenuCategory, MenuItem } from '@/lib/api/types';

export type Mood = 'homely' | 'sweet' | 'light' | 'feast';

export const MOODS: Record<Mood, { label: string; hint: string }> = {
  homely: { label: 'غداء شعبي', hint: 'أطباق رئيسية وخبز وشيء حالي' },
  light: { label: 'شيء خفيف', hint: 'مقبلات ومشروب، بدون ثقل' },
  sweet: { label: 'جلسة حلا', hint: 'حلويات وشاي فقط' },
  feast: { label: 'عزومة', hint: 'صواني كبيرة، تُطلب قبلها بيوم' },
};

export interface PlannedDish {
  item: MenuItem;
  course: Course;
  quantity: number;
}

interface Share {
  course: Course;
  /** Portions for each guest. */
  perGuest: number;
  /** At most this many different dishes. */
  variety: number;
}

/** The first share is what the mood is about; the rest goes along with it. */
const SHARES: Record<Mood, Share[]> = {
  homely: [
    { course: 'main', perGuest: 1, variety: 4 },
    { course: 'side', perGuest: 0.5, variety: 2 },
    { course: 'dessert', perGuest: 0.5, variety: 2 },
    { course: 'drink', perGuest: 1, variety: 2 },
  ],
  light: [
    { course: 'side', perGuest: 1.3, variety: 3 },
    { course: 'drink', perGuest: 1, variety: 2 },
  ],
  sweet: [
    { course: 'dessert', perGuest: 1.2, variety: 3 },
    { course: 'drink', perGuest: 1, variety: 1 },
  ],
  feast: [
    { course: 'main', perGuest: 1, variety: 2 },
    { course: 'side', perGuest: 0.7, variety: 3 },
    { course: 'dessert', perGuest: 0.8, variety: 2 },
    { course: 'drink', perGuest: 1, variety: 1 },
  ],
};

const isReadyFor = (mood: Mood, item: MenuItem) => item.isOrderable && (mood === 'feast' || item.leadHours === 0);

/** The moods this menu can serve today. A house without sweets does not offer an evening of them. */
export function moodsFor(categories: MenuCategory[]): Mood[] {
  return (Object.keys(MOODS) as Mood[]).filter((mood) =>
    categories.some(({ course, products }) => course === SHARES[mood][0]!.course && products.some((item) => isReadyFor(mood, item))),
  );
}

/** A small seeded generator, so the same number always sets the same table. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sets a table for a number of guests. Dishes are drawn by lot, then repeated until everyone has a
 * portion; big trays that need a day's notice appear only at a feast.
 */
export function planTable(categories: MenuCategory[], { guests, mood, seed }: { guests: number; mood: Mood; seed: number }): PlannedDish[] {
  const random = randomFrom(seed);
  const available = categories.flatMap(({ course, products }) => products.filter((item) => isReadyFor(mood, item)).map((item) => ({ item, course })));

  return SHARES[mood].flatMap(({ course, perGuest, variety }) => {
    const ofCourse = available.filter((dish) => dish.course === course);
    const shuffled = ofCourse
      .map((dish) => ({ dish, rank: random() - (mood === 'feast' ? dish.item.serves : 0) }))
      .toSorted((a, b) => a.rank - b.rank)
      .map(({ dish }) => dish)
      .slice(0, variety);
    return cover(shuffled, guests * perGuest);
  });
}

function cover(dishes: Omit<PlannedDish, 'quantity'>[], portions: number): PlannedDish[] {
  const plan = dishes.map((dish) => ({ ...dish, quantity: 0 }));
  if (plan.length === 0) return [];
  let left = portions;
  for (let turn = 0; left > 0.25; turn += 1) {
    const dish = plan[turn % plan.length]!;
    dish.quantity += 1;
    left -= dish.item.serves;
  }
  return plan.filter((dish) => dish.quantity > 0);
}
