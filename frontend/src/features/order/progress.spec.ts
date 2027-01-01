import { describe, expect, it } from 'vitest';
import type { OrderStatus, OrderType, TrackedOrder } from '@/lib/api/types';
import { progressOf, storyOf } from './progress';

const order = (type: OrderType, status: OrderStatus, more: Partial<TrackedOrder> = {}) =>
  ({ type, status, history: [], customerName: 'أحمد علي', scheduledFor: null, whatsappUrl: null, ...more }) as TrackedOrder;

describe('progressOf', () => {
  it('lights one window for each step', () => {
    expect(progressOf(order('pickup', 'pending')).reached).toBe(0);
    expect(progressOf(order('pickup', 'ready')).reached).toBe(3);
    expect(progressOf(order('delivery', 'out_for_delivery')).reached).toBe(3);
    expect(progressOf(order('delivery', 'completed')).reached).toBe(4);
  });

  it('keeps a finished delivery with the kitchen until the driver leaves', () => {
    expect(progressOf(order('delivery', 'ready')).reached).toBe(2);
  });

  it('leaves the house dark when the order went nowhere', () => {
    expect(progressOf(order('delivery', 'cancelled')).reached).toBe(-1);
    expect(progressOf(order('pickup', 'abandoned')).reached).toBe(-1);
  });

  it('shows the last time a step was reached', () => {
    const history = [
      { status: 'pending', at: '2027-01-01T10:00:00Z' },
      { status: 'cancelled', at: '2027-01-01T10:05:00Z' },
      { status: 'pending', at: '2027-01-01T10:10:00Z' },
    ] as TrackedOrder['history'];
    const { steps } = progressOf(order('pickup', 'pending', { history }));
    expect(steps[0]!.at).toBe('2027-01-01T10:10:00Z');
    expect(steps[1]!.at).toBeNull();
  });
});

describe('storyOf', () => {
  it('asks for the WhatsApp message only when there is a number to send it to', () => {
    expect(storyOf(order('pickup', 'pending', { whatsappUrl: 'https://wa.me/1' }), 'UTC').text).toContain('الواتساب');
    expect(storyOf(order('pickup', 'pending'), 'UTC').text).not.toContain('الواتساب');
  });

  it('calls people by their first name', () => {
    expect(storyOf(order('pickup', 'completed'), 'UTC').title).toBe('بالعافية يا أحمد');
  });
});
