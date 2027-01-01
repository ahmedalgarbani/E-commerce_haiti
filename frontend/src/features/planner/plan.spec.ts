import { describe, expect, it } from 'vitest';
import type { Course, MenuCategory, MenuItem } from '@/lib/api/types';
import { moodsFor, planTable, type Mood } from './plan';

const dish = (id: string, serves: number, more: Partial<MenuItem> = {}) =>
  ({ id, name: id, serves, leadHours: 0, isOrderable: true, optionGroups: [], price: 1000, finalPrice: 1000, ...more }) as MenuItem;

const category = (course: Course, ...products: MenuItem[]) => ({ id: course, course, products }) as unknown as MenuCategory;

const menu = [
  category('main', dish('saltah', 2), dish('mandi', 2), dish('zurbian', 2), dish('sold-out', 2, { isOrderable: false }), dish('tray', 8, { leadHours: 12 })),
  category('side', dish('bread', 2), dish('sambusa', 2)),
  category('dessert', dish('kunafa', 3), dish('bint-sahn', 4)),
  category('drink', dish('tea', 1), dish('juice', 1)),
];

const portions = (guests: number, mood: Mood, course: Course, seed = 7) =>
  planTable(menu, { guests, mood, seed }).filter((d) => d.course === course).reduce((sum, d) => sum + d.item.serves * d.quantity, 0);

describe('moodsFor', () => {
  it('offers only what the menu can serve today', () => {
    expect(moodsFor(menu)).toEqual(['homely', 'light', 'sweet', 'feast']);
    expect(moodsFor([category('dessert', dish('kunafa', 3)), category('side', dish('bread', 2, { isOrderable: false }))])).toEqual(['sweet']);
    expect(moodsFor([category('main', dish('tray', 8, { leadHours: 12 }))])).toEqual(['feast']);
    expect(moodsFor([])).toEqual([]);
  });
});

describe('planTable', () => {
  it('feeds everyone without piling up', () => {
    for (let guests = 1; guests <= 20; guests += 1) {
      for (let seed = 1; seed <= 5; seed += 1) {
        const mains = portions(guests, 'homely', 'main', seed);
        expect(mains).toBeGreaterThanOrEqual(guests);
        expect(mains).toBeLessThanOrEqual(guests + 1);
        expect(portions(guests, 'homely', 'drink', seed)).toBe(guests);
      }
    }
  });

  it('never offers what cannot be ordered now', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const names = planTable(menu, { guests: 12, mood: 'homely', seed }).map((d) => d.item.id);
      expect(names).not.toContain('sold-out');
      expect(names).not.toContain('tray');
    }
  });

  it('brings out the big tray for a feast', () => {
    expect(planTable(menu, { guests: 10, mood: 'feast', seed: 3 })[0]!.item.id).toBe('tray');
  });

  it('serves only sweets and tea at a dessert gathering', () => {
    expect(new Set(planTable(menu, { guests: 4, mood: 'sweet', seed: 3 }).map((d) => d.course))).toEqual(new Set(['dessert', 'drink']));
  });

  it('sets the same table for the same seed', () => {
    const ids = (seed: number) => planTable(menu, { guests: 6, mood: 'homely', seed }).map((d) => d.item.id).join();
    expect(ids(5)).toBe(ids(5));
    expect(new Set([1, 2, 3, 4, 5, 6].map(ids)).size).toBeGreaterThan(1);
  });

  it('copes with an empty menu', () => {
    expect(planTable([], { guests: 4, mood: 'homely', seed: 1 })).toEqual([]);
  });
});
