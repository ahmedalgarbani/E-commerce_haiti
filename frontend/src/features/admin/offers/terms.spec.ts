import { describe, expect, it } from 'vitest';
import { daysOf, termsOf } from './terms';

const names: Record<string, string> = { a: 'كنافة بالفستق', b: 'خلية النحل', c: 'لقيمات' };
const words = { money: (amount: number) => `${amount} ر.ي`, nameOf: (id: string) => names[id] };
const base = { kind: 'percent', value: 15, scope: 'order', targetIds: [], minSubtotal: 0, maxDiscount: null } as const;

describe('termsOf', () => {
  it('says what is taken off and from what', () => {
    expect(termsOf({ ...base, targetIds: [] }, words)).toBe('خصم 15% على الطلب كله');
    expect(termsOf({ ...base, kind: 'amount', value: 500, scope: 'products', targetIds: ['a', 'b'] }, words)).toBe('خصم 500 ر.ي على كنافة بالفستق وخلية النحل');
  });
  it('counts a long list instead of naming it', () => {
    expect(termsOf({ ...base, scope: 'products', targetIds: ['a', 'b', 'c'] }, words)).toBe('خصم 15% على 3 أصناف');
    expect(termsOf({ ...base, scope: 'categories', targetIds: ['gone'] }, words)).toBe('خصم 15% على قسم واحد');
  });
  it('calls a category a category', () => {
    expect(termsOf({ ...base, scope: 'categories', targetIds: ['a'] }, words)).toBe('خصم 15% على قسم كنافة بالفستق');
    expect(termsOf({ ...base, scope: 'categories', targetIds: ['a', 'b'] }, words)).toBe('خصم 15% على قسمي كنافة بالفستق وخلية النحل');
  });
  it('adds the conditions', () => {
    expect(termsOf({ ...base, targetIds: [], maxDiscount: 2000, minSubtotal: 5000 }, words)).toBe('خصم 15% على الطلب كله، بحد أقصى 2000 ر.ي، للطلبات من 5000 ر.ي');
    expect(termsOf({ ...base, targetIds: [], kind: 'free_delivery', value: 0, minSubtotal: 10000 }, words)).toBe('توصيل مجاني، للطلبات من 10000 ر.ي');
  });
});

describe('daysOf', () => {
  it('is silent when every day counts', () => {
    expect(daysOf([])).toBe('');
    expect(daysOf([0, 1, 2, 3, 4, 5, 6])).toBe('');
    expect(daysOf([4, 5])).toBe('كل الخميس والجمعة');
  });
});
