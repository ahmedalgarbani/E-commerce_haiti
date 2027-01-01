'use client';

import { Plus } from '@phosphor-icons/react/ssr';
import type { MouseEvent } from 'react';
import { flyToTray } from '@/features/tray/fly';
import { toLine } from '@/features/tray/tray';
import { useTray } from '@/features/tray/tray-store';
import type { Course, MenuItem } from '@/lib/api/types';
import { useOptions } from './options-store';

interface Props {
  item: MenuItem;
  course: Course;
}

/** Adds at once when there is nothing to choose, otherwise asks first. */
export function AddButton({ item, course }: Props) {
  const add = useTray((state) => state.add);
  const ask = useOptions((state) => state.ask);

  const handle = (event: MouseEvent<HTMLButtonElement>) => {
    if (item.optionGroups.length > 0) return ask({ item, course });
    add(toLine(item, course, [], 1));
    flyToTray(event.currentTarget.closest('[data-dish]')?.querySelector('img') ?? event.currentTarget, item.images[0] ?? null);
  };

  return (
    <button
      type="button"
      onClick={handle}
      aria-label={`أضف ${item.name} إلى سفرتك`}
      className="grid size-12 place-items-center rounded-full bg-tone text-on-tone shadow-float transition duration-300 ease-spring hover:scale-110 hover:rotate-90 active:scale-90"
    >
      <Plus size={22} weight="bold" />
    </button>
  );
}
