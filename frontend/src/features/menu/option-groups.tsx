'use client';

import { Check } from '@phosphor-icons/react/ssr';
import { useMoney } from '@/features/shop/shop-context';
import { cx } from '@/lib/cx';
import type { OptionGroup } from '@/lib/api/types';

interface Props {
  groups: OptionGroup[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
  /** Keeps radio names apart when two forms for the same dish are on the page. */
  scope: string;
}

export function OptionGroups({ groups, chosen, onChange, scope }: Props) {
  const money = useMoney();
  const toggle = (group: OptionGroup, id: string) => {
    const isChosen = chosen.includes(id);
    if (group.type === 'multiple') return onChange(isChosen ? chosen.filter((other) => other !== id) : [...chosen, id]);
    const siblings = new Set(group.choices.map((choice) => choice.id));
    const rest = chosen.filter((other) => !siblings.has(other));
    onChange(isChosen && !group.isRequired ? rest : [...rest, id]);
  };

  return groups.map((group) => (
    <fieldset key={group.id} className="min-w-0">
      <legend className="mb-2.5 flex items-baseline gap-2 font-display text-lg font-semibold">
        {group.name}
        {group.type === 'multiple' && <span className="font-sans text-sm font-normal text-ink-3">اختر ما تحب</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {group.choices.map((choice) => {
          const isChosen = chosen.includes(choice.id);
          return (
            <label
              key={choice.id}
              className={cx(
                'relative flex min-h-12 items-center gap-2 rounded-2xl border-[1.5px] px-4 font-medium transition select-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary-text',
                isChosen ? 'border-tone-text bg-tone-soft text-tone-text' : 'border-line-strong/60 hover:border-line-strong',
                !choice.isAvailable && 'cursor-not-allowed line-through opacity-50',
              )}
            >
              <input
                type={group.type === 'single' ? 'radio' : 'checkbox'}
                name={`${scope}-${group.id}`}
                className="sr-only"
                checked={isChosen}
                disabled={!choice.isAvailable}
                onChange={() => toggle(group, choice.id)}
                onClick={() => group.type === 'single' && !group.isRequired && isChosen && toggle(group, choice.id)}
              />
              {isChosen && <Check size={17} weight="bold" />}
              {choice.name}
              {choice.priceDelta !== 0 && (
                <span className="text-sm opacity-80">
                  {choice.priceDelta > 0 ? '+' : '−'}
                  {money(Math.abs(choice.priceDelta))}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  ));
}
