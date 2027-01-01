'use client';

import { X } from '@phosphor-icons/react/ssr';
import { useState, type KeyboardEvent } from 'react';
import { Field } from '@/components/ui/field';
import { cx } from '@/lib/cx';

interface Props {
  label: string;
  hint?: string;
  error?: string;
  value: string[];
  onChange: (value: string[]) => void;
  max: number;
  placeholder?: string;
}

const split = (text: string) => text.split(/[,،\n]/).map((word) => word.trim()).filter(Boolean);

/** A list of short words: typed one by one, or pasted with commas between them. */
export function WordsField({ label, hint, error, value, onChange, max, placeholder }: Props) {
  const [draft, setDraft] = useState('');

  const add = (text: string) => {
    const words = split(text).filter((word) => !value.includes(word));
    if (words.length > 0) onChange([...value, ...new Set(words)].slice(0, max));
    setDraft('');
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      add(draft);
    }
    if (event.key === 'Backspace' && draft === '') onChange(value.slice(0, -1));
  };

  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => (
        <div className={cx(props.className, 'flex min-h-12 flex-wrap items-center gap-1.5 px-2! py-1.5 focus-within:border-secondary-text focus-within:ring-3 focus-within:ring-secondary-soft')}>
          {value.map((word) => (
            <span key={word} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-sunken ps-2.5 pe-1 text-[0.9375rem] font-medium">
              {word}
              <button type="button" aria-label={`احذف ${word}`} onClick={() => onChange(value.filter((other) => other !== word))} className="grid size-6 place-items-center rounded-md text-ink-2 hover:bg-raised hover:text-ink">
                <X size={12} weight="bold" />
              </button>
            </span>
          ))}
          <input
            id={props.id}
            aria-invalid={props['aria-invalid']}
            aria-describedby={props['aria-describedby']}
            value={draft}
            onChange={(event) => (/[,،\n]/.test(event.target.value) ? add(event.target.value) : setDraft(event.target.value))}
            onKeyDown={press}
            onBlur={() => add(draft)}
            placeholder={value.length === 0 ? placeholder : undefined}
            className="min-w-28 flex-1 bg-transparent px-2 py-1 outline-none placeholder:text-ink-3"
          />
        </div>
      )}
    </Field>
  );
}
