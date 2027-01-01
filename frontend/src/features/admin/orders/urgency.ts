import type { OrderBase } from '../types';

export type Urgency = 'calm' | 'soon' | 'late';

const MINUTE = 60_000;
/** Minutes an order may wait before its ticket asks for attention, and before it insists. */
const SOON_AFTER = 15;
const LATE_AFTER = 40;
/** An order with an appointment asks for attention this long before it is due. */
const PREPARE_BEFORE = 60;

type Timed = Pick<OrderBase, 'createdAt' | 'scheduledFor'>;

/** The moment the kitchen has to think about: the appointment if there is one, otherwise when it was placed. */
export const dueAt = ({ createdAt, scheduledFor }: Timed) => Date.parse(scheduledFor ?? createdAt);

export function urgencyOf(order: Timed, now: number): Urgency {
  const passed = (now - dueAt(order)) / MINUTE;
  if (order.scheduledFor) return passed >= 0 ? 'late' : passed > -PREPARE_BEFORE ? 'soon' : 'calm';
  return passed >= LATE_AFTER ? 'late' : passed >= SOON_AFTER ? 'soon' : 'calm';
}

/** New orders come first while they wait for an answer, because their customer is on WhatsApp right now. */
export const newestFirst = (a: Timed, b: Timed) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

/** In the kitchen: first in, first served. An order for tomorrow does not stand in the way of one for now. */
export const inTurn = (now: number) => (a: Timed, b: Timed) => turnOf(a, now) - turnOf(b, now);

const turnOf = (order: Timed, now: number) => (order.scheduledFor && urgencyOf(order, now) === 'calm' ? dueAt(order) : Date.parse(order.createdAt));
