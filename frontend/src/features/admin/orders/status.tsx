import { BellRinging, ChatCircleSlash, CookingPot, Handshake, Hourglass, Moped, SealCheck, XCircle } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { OrderStatus } from '@/lib/api/types';
import { Badge, type Mood } from '../ui/badge';

export const STATUS: Record<OrderStatus, { label: string; mood: Mood; icon: Icon }> = {
  pending: { label: 'بانتظار التأكيد', mood: 'warn', icon: Hourglass },
  confirmed: { label: 'مؤكد', mood: 'info', icon: Handshake },
  preparing: { label: 'قيد التحضير', mood: 'info', icon: CookingPot },
  ready: { label: 'جاهز', mood: 'info', icon: BellRinging },
  out_for_delivery: { label: 'في الطريق', mood: 'info', icon: Moped },
  completed: { label: 'مكتمل', mood: 'good', icon: SealCheck },
  cancelled: { label: 'ملغي', mood: 'bad', icon: XCircle },
  abandoned: { label: 'لم يكتمل', mood: 'quiet', icon: ChatCircleSlash },
};

/** The words on the button that moves an order to this status. */
export const MOVE: Record<OrderStatus, string> = {
  pending: 'أعده إلى الانتظار',
  confirmed: 'أكّد الطلب',
  preparing: 'ابدأ التحضير',
  ready: 'صار جاهزًا',
  out_for_delivery: 'خرج مع المندوب',
  completed: 'تم التسليم',
  cancelled: 'ألغِ الطلب',
  abandoned: 'لم يكتمل',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, mood, icon } = STATUS[status];
  return <Badge mood={mood} icon={icon}>{label}</Badge>;
}
