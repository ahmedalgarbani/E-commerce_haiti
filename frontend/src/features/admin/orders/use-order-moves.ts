'use client';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/toaster';
import { api } from '@/lib/api/browser';
import type { OrderStatus } from '@/lib/api/types';
import { useSend } from '../data';
import type { OrderDetail } from '../types';
import { STATUS } from './status';

interface Move {
  id: string;
  number: number;
  from: OrderStatus;
  to: OrderStatus;
  note?: string;
}

const send = ({ id, to, note = '' }: Move) => api<OrderDetail>(`/admin/orders/${id}/status`, { method: 'POST', body: { status: to, note } });

/** Moves an order on, and offers to take the step back: a wrong tap in a busy kitchen is the usual mistake. */
export function useOrderMoves() {
  const client = useQueryClient();
  const takeBack = async (move: Move) => {
    await send({ ...move, to: move.from, from: move.to, note: 'تراجع عن الخطوة' });
    await client.invalidateQueries();
    toast.done(`عاد الطلب ${move.number} إلى «${STATUS[move.from].label}»`);
  };
  return useSend(send, {
    onDone: (order, move) => {
      const mayReturn = order.previousStatus === move.from || order.nextStatuses.includes(move.from);
      toast.done(`الطلب ${move.number}: ${STATUS[move.to].label}`, mayReturn ? { label: 'تراجع', run: () => void takeBack(move) } : undefined);
    },
  });
}
