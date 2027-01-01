import { describe, expect, it } from 'vitest';
import type { Menu, TrackedItem, TrackedOrder } from '@/lib/api/types';
import { linesFrom } from './reorder';

const size = {
  id: 'size', name: 'الحجم', type: 'single', isRequired: true,
  choices: [
    { id: 'small', name: 'لشخصين', priceDelta: 0, isDefault: true, isAvailable: true },
    { id: 'large', name: 'عائلي', priceDelta: 3000, isDefault: false, isAvailable: true },
  ],
};
const menu = {
  categories: [{
    course: 'main',
    products: [
      { id: 'saltah', name: 'سلتة', price: 3700, finalPrice: 3700, offer: null, images: [], isOrderable: true, optionGroups: [size] },
      { id: 'fahsa', name: 'فحسة', price: 4000, finalPrice: 4000, offer: null, images: [], isOrderable: false, optionGroups: [] },
    ],
  }],
} as unknown as Menu;

const old = (more: Partial<TrackedItem>) => ({ kind: 'product', quantity: 2, options: [], custom: null, note: '', ...more }) as TrackedItem;
const order = (...items: TrackedItem[]) => ({ items }) as TrackedOrder;

describe('linesFrom', () => {
  it('uses the price of today with the same choices', () => {
    const { lines } = linesFrom(order(old({ productId: 'saltah', name: 'سلتة', unitPrice: 6500, options: [{ group: 'الحجم', choice: 'عائلي', priceDelta: 3000 }] })), menu);
    expect(lines[0]).toMatchObject({ productId: 'saltah', quantity: 2, choiceIds: ['large'], unitPrice: 6700 });
  });

  it('falls back when a choice no longer exists', () => {
    const { lines } = linesFrom(order(old({ productId: 'saltah', options: [{ group: 'الحجم', choice: 'وسط', priceDelta: 0 }] })), menu);
    expect(lines[0]).toMatchObject({ choiceIds: ['small'] });
  });

  it('names what cannot be had any more', () => {
    const { lines, missing } = linesFrom(order(old({ productId: 'fahsa', name: 'فحسة' }), old({ productId: 'gone', name: 'عصيد' })), menu);
    expect(lines).toEqual([]);
    expect(missing).toEqual(['فحسة', 'عصيد']);
  });

  it('keeps the recipe of a custom dish', () => {
    const custom = { ingredients: ['رز'], details: '', servings: 4, budget: null, image: null };
    expect(linesFrom(order(old({ kind: 'custom', name: 'كبسة', custom })), menu).lines[0]).toMatchObject({ kind: 'custom', title: 'كبسة', ingredients: ['رز'], servings: 4 });
  });
});
