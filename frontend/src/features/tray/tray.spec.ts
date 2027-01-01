import { describe, expect, it } from 'vitest';
import type { MenuItem } from '@/lib/api/types';
import { addLine, defaultChoices, estimate, MAX_PLATES, peopleFed, platePositions, priceOf, setQuantity, toBasketItems, toLine, type TrayCustom } from './tray';

const choice = (id: string, priceDelta = 0, more = {}) => ({ id, name: id, priceDelta, isDefault: false, isAvailable: true, ...more });

const saltah: MenuItem = {
  id: 'saltah', categoryId: 'c', name: 'سلتة', slug: 'سلتة', summary: '', price: 3500, finalPrice: 3500, offer: null, images: ['/samples/cut-saltah/1200.webp'],
  prepMinutes: 20, leadHours: 0, serves: 2, spiceLevel: 2, isOrderable: true, remaining: null, rating: null,
  optionGroups: [
    { id: 'size', name: 'الحجم', type: 'single', isRequired: true, choices: [choice('small', 0, { isDefault: true }), choice('family', 3000)] },
    { id: 'heat', name: 'الحرارة', type: 'single', isRequired: true, choices: [choice('mild', 0, { isAvailable: false }), choice('hot')] },
    { id: 'extra', name: 'إضافات', type: 'multiple', isRequired: false, choices: [choice('bread', 500), choice('cheese', 900)] },
  ],
};

const custom: TrayCustom = { kind: 'custom', key: 'x', title: 'كبسة', ingredients: ['ربيان'], details: '', servings: 4, budget: null, image: null, quantity: 1 };

describe('tray', () => {
  it('starts from the default choice, or the first available one', () => {
    expect(defaultChoices(saltah)).toEqual(['small', 'hot']);
  });

  it('prices options, then the offer on top', () => {
    expect(priceOf(saltah, ['family', 'bread'])).toEqual({ full: 7000, final: 7000 });
    const percent: MenuItem = { ...saltah, finalPrice: 2975, offer: { title: '', kind: 'percent', value: 15, endsAt: null } };
    expect(priceOf(percent, ['family', 'bread']).final).toBe(5950);
    const amount: MenuItem = { ...saltah, finalPrice: 3000, offer: { title: '', kind: 'amount', value: 500, endsAt: null } };
    expect(priceOf(amount, ['family']).final).toBe(6000);
  });

  it('joins equal dishes and keeps different ones apart', () => {
    const a = toLine(saltah, 'main', ['family', 'hot'], 1);
    const same = toLine(saltah, 'main', ['hot', 'family'], 2);
    const spicy = toLine(saltah, 'main', ['small', 'hot'], 1, ' زيادة بسباس ');
    const lines = [same, spicy].reduce(addLine, [a] as ReturnType<typeof addLine>);
    expect(lines.map((line) => line.quantity)).toEqual([3, 1]);
    expect(estimate(lines)).toBe(3 * 6500 + 3500);
  });

  it('removes a line at zero', () => {
    const line = toLine(saltah, 'main', ['small', 'hot'], 1);
    expect(setQuantity([line], line.key, 0)).toEqual([]);
    expect(setQuantity([line], line.key, 500)[0]!.quantity).toBe(99);
  });

  it('counts people by main and custom dishes only', () => {
    const main = toLine(saltah, 'main', [], 2);
    const sweet = toLine(saltah, 'dessert', [], 5);
    expect(peopleFed([main, sweet, custom])).toBe(8);
  });

  it('sends the API only what it needs', () => {
    expect(toBasketItems([toLine(saltah, 'main', ['small'], 1), custom])).toEqual([
      { kind: 'product', productId: 'saltah', quantity: 1, choiceIds: ['small'], note: '' },
      { kind: 'custom', title: 'كبسة', quantity: 1, ingredients: ['ربيان'], details: '', servings: 4, budget: null, image: null },
    ]);
  });
});

describe('platePositions', () => {
  it('keeps every plate on the tray and off its neighbours', () => {
    for (let count = 1; count <= 14; count += 1) {
      const plates = platePositions(count);
      expect(plates).toHaveLength(Math.min(count, MAX_PLATES));
      plates.forEach((a, i) => {
        expect(Math.hypot(a.x - 50, a.y - 50) + a.size / 2, `plate ${i} of ${count}`).toBeLessThanOrEqual(46);
        for (const b of plates.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${count} plates`).toBeGreaterThan(((a.size + b.size) / 2) * 0.82);
      });
    }
  });
});
