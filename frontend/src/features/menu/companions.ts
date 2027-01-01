import type { Course, Menu, MenuItem } from '@/lib/api/types';

/** What people reach for next to each kind of dish, best match first. */
const GOES_WITH: Record<Course, Course[]> = {
  main: ['side', 'drink', 'dessert'],
  side: ['main', 'drink'],
  dessert: ['drink', 'dessert'],
  drink: ['dessert', 'side'],
};

export interface Companion {
  item: MenuItem;
  course: Course;
  /** Place of its category in the menu, which decides its colour. */
  floor: number;
}

/** A few dishes that complete this one, taking turns between the kinds that suit it. */
export function companionsOf(menu: Menu, dish: { id: string; course: Course }, count = 4): Companion[] {
  const all = menu.categories.flatMap(({ course, products }, floor) =>
    products.filter((item) => item.id !== dish.id && item.isOrderable && item.leadHours === 0).map((item) => ({ item, course, floor })),
  );
  const piles = GOES_WITH[dish.course].map((course) => all.filter((companion) => companion.course === course));
  const longest = Math.max(0, ...piles.map((pile) => pile.length));
  return Array.from({ length: longest }, (_, turn) => piles.flatMap((pile) => pile.slice(turn, turn + 1)))
    .flat()
    .slice(0, count);
}
