import { describe, expect, it } from 'vitest';
import type { Course, Menu, MenuItem } from '@/lib/api/types';
import { companionsOf } from './companions';

const dish = (id: string, more: Partial<MenuItem> = {}) => ({ id, isOrderable: true, leadHours: 0, ...more }) as MenuItem;
const category = (course: Course, ...products: MenuItem[]) => ({ course, products });

const menu = {
  categories: [
    category('main', dish('saltah'), dish('fahsa')),
    category('side', dish('bread'), dish('lahoh'), dish('sold-out', { isOrderable: false })),
    category('dessert', dish('kunafa'), dish('cake', { leadHours: 24 })),
    category('drink', dish('tea'), dish('juice')),
  ],
} as unknown as Menu;

const ids = (id: string, course: Course, count?: number) => companionsOf(menu, { id, course }, count).map(({ item }) => item.id);

describe('companionsOf', () => {
  it('mixes the kinds that suit a dish instead of listing one kind', () => {
    expect(ids('saltah', 'main')).toEqual(['bread', 'tea', 'kunafa', 'lahoh']);
  });

  it('never suggests the dish itself, or what cannot be had today', () => {
    expect(ids('kunafa', 'dessert', 10)).toEqual(['tea', 'juice']);
    expect(ids('saltah', 'main', 10)).not.toContain('sold-out');
  });
});
