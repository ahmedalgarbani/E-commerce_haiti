'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from '@/components/ui/toaster';
import { useStored } from '@/lib/use-stored';
import { allowSound, playChime, useChime } from './chime';
import { usePulse } from './use-pulse';

/** Rings when an order arrives while the panel is open, whichever screen is showing. */
export function OrderAlarm() {
  useStored(useChime.persist);
  const { data } = usePulse();
  const client = useQueryClient();
  const router = useRouter();
  const lastSeen = useRef<number | null>(null);

  useEffect(() => {
    addEventListener('pointerdown', allowSound, { once: true });
    return () => removeEventListener('pointerdown', allowSound);
  }, []);

  useEffect(() => {
    if (!data) return;
    const { newest } = data;
    const isNew = newest !== null && lastSeen.current !== null && newest.number > lastSeen.current;
    lastSeen.current = newest?.number ?? 0;
    if (!isNew) return;
    if (useChime.getState().isOn) playChime();
    toast.done(`طلب جديد رقم ${newest.number} من ${newest.customerName}`, { label: 'افتحه', run: () => router.push(`/admin/orders/${newest.id}`) });
    void client.invalidateQueries();
  }, [data, client, router]);

  return null;
}
