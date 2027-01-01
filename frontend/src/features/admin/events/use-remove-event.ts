'use client';

import { api } from '@/lib/api/browser';
import { useSend } from '../data';
import type { AdminEvent } from '../types';
import { askFirst } from '../ui/confirm';

export function useRemoveEvent(onDone?: () => void) {
  const remove = useSend(({ id }: AdminEvent) => api(`/admin/events/${id}`, { method: 'DELETE' }), { done: (_, { title }) => `حُذفت «${title}»`, onDone });
  return async (event: AdminEvent) => {
    const isSure = await askFirst({
      title: `حذف ${event.title}؟`,
      text: 'تُحذف معها سجلات من حضروا. إن أردت إخفاءها فقط فأطفئ ظهورها في الموقع.',
      action: 'احذفها',
    });
    if (isSure) remove.mutate(event);
  };
}
