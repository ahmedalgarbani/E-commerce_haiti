'use client';

import { api } from '@/lib/api/browser';
import { useSend } from '../data';
import type { AdminProduct } from '../types';
import { askFirst } from '../ui/confirm';

/** Asks, then removes the dish. What was ordered before keeps its name and its history. */
export function useRemoveProduct(onDone?: () => void) {
  const remove = useSend(({ id }: AdminProduct) => api(`/admin/products/${id}`, { method: 'DELETE' }), { done: (_, { name }) => `حُذف «${name}»`, onDone });
  return async (product: AdminProduct) => {
    const isSure = await askFirst({
      title: `حذف ${product.name}؟`,
      text: 'يختفي من القائمة ولا يمكن استرجاعه. الطلبات السابقة وجدول الحركة يبقيان كما هما. إن كان غيابه مؤقتًا فأخفِه بدل الحذف.',
      action: 'احذفه',
    });
    if (isSure) remove.mutate(product);
  };
}
