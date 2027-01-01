import type { PaymentStatus } from '@/lib/api/types';
import { Badge, type Mood } from '../ui/badge';

export const PAYMENT: Record<PaymentStatus, { label: string; mood: Mood }> = {
  unpaid: { label: 'غير مدفوع', mood: 'quiet' },
  partial: { label: 'مدفوع جزء منه', mood: 'warn' },
  paid: { label: 'مدفوع', mood: 'good' },
  refunded: { label: 'أُعيد المبلغ', mood: 'bad' },
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { label, mood } = PAYMENT[status];
  return <Badge mood={mood}>{label}</Badge>;
}
