import { describe, expect, it } from 'vitest';
import { canMove, type OrderStatus } from '../../features/orders/domain/order-status.js';
import { fateOf, pathTo, storyteller, timesOfDay } from './demo-orders.js';

describe('the demonstration month', () => {
  it('tells the same story every time', () => {
    const [first, second] = [storyteller(7), storyteller(7)];
    expect([first.next(), first.between(1, 9)]).toEqual([second.next(), second.between(1, 9)]);
  });

  it('only moves orders the way the restaurant itself can', () => {
    const tell = storyteller(1);
    for (const type of ['delivery', 'pickup', 'dine_in'] as const) {
      for (const status of ['confirmed', 'preparing', 'ready', 'completed', 'cancelled', 'abandoned'] as const) {
        let from: OrderStatus = 'pending';
        for (const step of pathTo(status, type, tell)) {
          expect(canMove(from, step.status, type)).toBe(true);
          from = step.status;
        }
        expect(from).toBe(status);
      }
    }
  });

  it('leaves no old order waiting', () => {
    const tell = storyteller(3);
    const fates = Array.from({ length: 200 }, () => fateOf(3000, 'pickup', tell));
    expect(new Set(fates)).toEqual(new Set(['completed', 'cancelled', 'abandoned']));
  });

  it('is busier on Friday than on Monday', () => {
    const tell = storyteller(5);
    const total = (weekday: number) => Array.from({ length: 20 }, () => timesOfDay(weekday, 1, tell).length).reduce((a, b) => a + b);
    expect(total(5)).toBeGreaterThan(total(1) * 1.5);
  });
});
