import { describe, expect, it } from 'vitest';
import type { MenuCategory, MenuItem } from '@/lib/api/types';
import { searchMenu, simplify, usefulFilters } from './menu-search';

const dish = (name: string, more: Partial<MenuItem> = {}) =>
  ({ id: name, name, summary: '', price: 1000, finalPrice: 1000, serves: 2, spiceLevel: 0, leadHours: 0, isOrderable: true, ...more }) as MenuItem;

const menu = [
  { name: 'شعبيات', products: [dish('سلتة باللحم', { spiceLevel: 2 }), dish('مندي دجاج', { summary: 'أرز بالزعفران' })] },
  { name: 'حلويات', products: [dish('كنافة بالفستق', { finalPrice: 800 }), dish('كيكة الرمّان', { leadHours: 24, serves: 12 })] },
] as MenuCategory[];

const names = (query: string, ...filters: Parameters<typeof searchMenu>[2]) =>
  searchMenu(menu, query, filters).flatMap((category) => category.products.map((item) => item.name));

describe('searchMenu', () => {
  it('ignores spelling people do not bother with', () => {
    expect(simplify('إِبراهيمُ')).toBe('ابراهيم');
    expect(names('سلته')).toEqual(['سلتة باللحم']);
    expect(names('رمان')).toEqual(['كيكة الرمّان']);
    expect(names('ارز')).toEqual(['مندي دجاج']);
  });

  it('needs every word, in any order', () => {
    expect(names('فستق كنافة')).toEqual(['كنافة بالفستق']);
    expect(names('كنافة دجاج')).toEqual([]);
  });

  it('finds a whole floor by its name', () => {
    expect(names('حلويات')).toHaveLength(2);
  });

  it('adds filters together and drops empty floors', () => {
    expect(names('', 'mild', 'today')).toEqual(['مندي دجاج', 'كنافة بالفستق']);
    expect(searchMenu(menu, '', ['offer'])).toHaveLength(1);
  });

  it('offers only filters that change something', () => {
    expect(usefulFilters(menu)).toEqual(['offer', 'today', 'mild', 'family']);
    expect(usefulFilters([{ ...menu[0]!, products: [dish('خبز')] }])).toEqual([]);
  });
});
