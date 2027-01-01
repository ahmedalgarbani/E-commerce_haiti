import { describe, expect, it } from 'vitest';
import { blankProduct, newChoice, newGroup, previewOf, toInput, withDefault, withType } from './product-values';

describe('toInput', () => {
  it('gives emptied numbers their plain meaning and leaves a missing price for the API to ask about', () => {
    const input = toInput({ ...blankProduct('c1'), serves: null, lowStockAt: null });
    expect(input).toMatchObject({ categoryId: 'c1', price: null, serves: 1, leadHours: 0, lowStockAt: 0, prepMinutes: null });
  });
});

describe('previewOf', () => {
  it('closes the window when the dish has run out', () => {
    expect(previewOf({ ...blankProduct(), availability: 'sold_out' }, 0).isOrderable).toBe(false);
    expect(previewOf({ ...blankProduct(), trackStock: true }, 0).isOrderable).toBe(false);
  });
  it('says how many are left only when few are', () => {
    expect(previewOf({ ...blankProduct(), trackStock: true, lowStockAt: 5 }, 4).remaining).toBe(4);
    expect(previewOf({ ...blankProduct(), trackStock: true, lowStockAt: 5 }, 6).remaining).toBeNull();
    expect(previewOf(blankProduct(), 4).remaining).toBeNull();
  });
});

describe('starting choice', () => {
  const [small, large] = [newChoice('صغير', 0, true), newChoice('كبير')];
  const defaults = (group: ReturnType<typeof newGroup>) => group.choices.map(({ isDefault }) => isDefault);

  it('moves between choices when only one is allowed, and can be taken off', () => {
    const size = newGroup('الحجم', 'single', true, [small, large]);
    expect(defaults(withDefault(size, large.id))).toEqual([false, true]);
    expect(defaults(withDefault(size, small.id))).toEqual([false, false]);
  });
  it('adds up when several are allowed, and shrinks to one when they no longer are', () => {
    const extras = newGroup('إضافات', 'multiple', false, [small, large]);
    const both = withDefault(extras, large.id);
    expect(defaults(both)).toEqual([true, true]);
    expect(defaults(withType(both, 'single'))).toEqual([true, false]);
  });
});
