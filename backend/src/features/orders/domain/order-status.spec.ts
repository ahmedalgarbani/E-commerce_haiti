import { describe, expect, it } from 'vitest';
import { canMove, isCommitted, nextStatuses } from './order-status.js';

describe('order status', () => {
  it('lets staff confirm, cancel or write off a new order, and nothing else', () => {
    expect(nextStatuses('pending', 'delivery')).toEqual(['confirmed', 'cancelled', 'abandoned']);
    expect(canMove('pending', 'completed', 'delivery')).toBe(false);
  });

  it('never sends a pickup order out for delivery', () => {
    expect(canMove('ready', 'out_for_delivery', 'delivery')).toBe(true);
    expect(canMove('ready', 'out_for_delivery', 'pickup')).toBe(false);
  });

  it('can revive an order the customer came back to', () => {
    expect(canMove('abandoned', 'confirmed', 'delivery')).toBe(true);
  });

  it('treats a completed order as final', () => {
    expect(nextStatuses('completed', 'delivery')).toEqual([]);
  });

  it('holds stock only after confirmation', () => {
    expect(isCommitted('pending')).toBe(false);
    expect(isCommitted('confirmed')).toBe(true);
    expect(isCommitted('cancelled')).toBe(false);
  });
});
