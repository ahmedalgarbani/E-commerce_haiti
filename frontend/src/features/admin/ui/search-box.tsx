'use client';

import { MagnifyingGlass, X } from '@phosphor-icons/react/ssr';
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/lib/cx';

const PAUSE = 280;

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Searches once the typing rests for a moment. */
export function SearchBox({ label, value, onChange, className }: Props) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const type = (next: string, pause = PAUSE) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(next.trim()), pause);
  };

  return (
    <search className={cx('relative block', className)}>
      <MagnifyingGlass size={19} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={text}
        onChange={(event) => type(event.target.value)}
        aria-label={label}
        placeholder={label}
        className="h-12 w-full rounded-2xl bg-raised ps-11 pe-11 outline-none placeholder:text-ink-3 focus:ring-3 focus:ring-secondary-text"
      />
      {text && (
        <button type="button" aria-label="امسح البحث" onClick={() => type('', 0)} className="absolute end-1.5 top-1.5 grid size-9 place-items-center rounded-full hover:bg-sunken">
          <X size={16} weight="bold" />
        </button>
      )}
    </search>
  );
}
