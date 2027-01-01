'use client';

import { api } from '@/lib/api/browser';
import { useSend } from '../data';
import type { AdminOffer } from '../types';
import { askFirst } from '../ui/confirm';

export function useRemoveOffer(onDone?: () => void) {
  const remove = useSend(({ id }: AdminOffer) => api(`/admin/offers/${id}`, { method: 'DELETE' }), { done: (_, { title }) => `حُذف «${title}»`, onDone });
  return async (offer: AdminOffer) => {
    const isSure = await askFirst({
      title: `حذف ${offer.title}؟`,
      text: 'الطلبات التي استفادت منه تحتفظ بخصمها. إن أردته لاحقًا فأوقفه بدل الحذف.',
      action: 'احذفه',
    });
    if (isSure) remove.mutate(offer);
  };
}
