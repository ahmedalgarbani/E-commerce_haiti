import { describe, expect, it } from 'vitest';
import { canMove, isCommitted, nextStatuses, previousStatus } from './order-status.js';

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

  it('has nothing left to do after completion', () => {
    expect(nextStatuses('completed', 'delivery')).toEqual([]);
  });

  it('takes a wrong tap back one step, along the road the order came', () => {
    expect(previousStatus('completed', 'delivery')).toBe('out_for_delivery');
    expect(previousStatus('completed', 'pickup')).toBe('ready');
    expect(canMove('ready', 'preparing', 'pickup')).toBe(true);
    expect(canMove('ready', 'pending', 'pickup')).toBe(false);
    expect(previousStatus('pending', 'pickup')).toBeNull();
  });

  it('holds stock only after confirmation', () => {
    expect(isCommitted('pending')).toBe(false);
    expect(isCommitted('confirmed')).toBe(true);
    expect(isCommitted('cancelled')).toBe(false);
  });
});
