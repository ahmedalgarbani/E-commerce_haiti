import type { orderStatus, orderType } from '../../../database/schema/orders.js';

export type OrderStatus = (typeof orderStatus.enumValues)[number];
export type OrderType = (typeof orderType.enumValues)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'بانتظار التأكيد',
  confirmed: 'مؤكد',
  preparing: 'قيد التحضير',
  ready: 'جاهز',
  out_for_delivery: 'في الطريق',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  abandoned: 'لم يكتمل',
};

/** Orders someone still has to act on. */
export const OPEN_STATUSES: readonly OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'];

export const TYPE_LABELS: Record<OrderType, string> = {
  delivery: 'توصيل',
  pickup: 'استلام من المطعم',
  dine_in: 'داخل المطعم',
};

/**
 * An order is saved before WhatsApp opens, so it starts as `pending` and may never go further.
 * `abandoned` is that dead end; it can come back to life if the customer writes later.
 */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'cancelled', 'abandoned'],
  confirmed: ['preparing', 'ready', 'completed', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'completed', 'cancelled'],
  out_for_delivery: ['completed', 'cancelled'],
  completed: [],
  cancelled: ['pending'],
  abandoned: ['confirmed', 'pending'],
};

/** A wrong tap is taken back one step at a time. The movement table keeps both directions. */
export function previousStatus(from: OrderStatus, type: OrderType): OrderStatus | null {
  switch (from) {
    case 'confirmed':
      return 'pending';
    case 'preparing':
      return 'confirmed';
    case 'ready':
      return 'preparing';
    case 'out_for_delivery':
      return 'ready';
    case 'completed':
      return type === 'delivery' ? 'out_for_delivery' : 'ready';
    default:
      return null;
  }
}

export function nextStatuses(from: OrderStatus, type: OrderType): OrderStatus[] {
  return TRANSITIONS[from].filter((to) => to !== 'out_for_delivery' || type === 'delivery');
}

export function canMove(from: OrderStatus, to: OrderStatus, type: OrderType): boolean {
  return nextStatuses(from, type).includes(to) || previousStatus(from, type) === to;
}

const COMMITTED: ReadonlySet<OrderStatus> = new Set([
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
]);

/** Once staff confirm an order its items leave the stock and its offers count as used. */
export function isCommitted(status: OrderStatus): boolean {
  return COMMITTED.has(status);
}
