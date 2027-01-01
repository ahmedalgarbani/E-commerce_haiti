'use client';

import { SlidersHorizontal } from '@phosphor-icons/react/ssr';
import { useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { SearchBox } from './search-box';

interface Props {
  search?: { label: string; value: string; onChange: (value: string) => void };
  /** How many of the filters below are on, so a folded bar cannot hide why a list is short. */
  active?: number;
  children?: ReactNode;
}

/** Search first. The other filters stay folded on a phone until they are asked for. */
export function FilterBar({ search, active = 0, children }: Props) {
  const [isOpen, setIsOpen] = useState(active > 0);
  return (
    <div className="mb-5 flex flex-wrap gap-2.5">
      {search && <SearchBox {...search} className="min-w-0 flex-1 basis-56" />}
      {children && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className={cx('relative grid size-12 shrink-0 place-items-center rounded-2xl bg-raised md:hidden', active > 0 && 'text-tone-text ring-2 ring-tone')}
        >
          <SlidersHorizontal size={22} weight="bold" />
          <span className="sr-only">تصفية</span>
        </button>
      )}
      {children && <div className={cx('flex flex-wrap gap-2.5 max-md:w-full max-md:[&>*]:flex-1', !isOpen && 'max-md:hidden')}>{children}</div>}
    </div>
  );
}
