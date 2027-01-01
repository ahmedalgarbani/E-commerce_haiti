'use client';

import { ArrowClockwise } from '@phosphor-icons/react/ssr';
import { useState, type ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { useTray } from '@/features/tray/tray-store';
import { api, messageOf } from '@/lib/api/browser';
import type { Menu, TrackedOrder } from '@/lib/api/types';
import { linesFrom } from './reorder';

interface Props extends Pick<ComponentProps<typeof Button>, 'look' | 'size'> {
  order: TrackedOrder;
}

export function ReorderButton({ order, ...style }: Props) {
  const { add, open } = useTray();
  const [isBusy, setIsBusy] = useState(false);

  const reorder = async () => {
    setIsBusy(true);
    try {
      const { lines, missing } = linesFrom(order, await api<Menu>('/menu'));
      if (missing.length > 0) toast.problem(`غير متوفر الآن: ${missing.join('، ')}`);
      if (lines.length === 0) return;
      add(...lines);
      open();
    } catch (error) {
      toast.problem(messageOf(error));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Button onClick={reorder} disabled={isBusy} {...style}>
      <ArrowClockwise size={20} weight="bold" />
      أعد الطلب
    </Button>
  );
}
