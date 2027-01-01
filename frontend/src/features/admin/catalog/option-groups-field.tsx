'use client';

import { ArrowUp, CheckCircle, Circle, Plus, Trash, X } from '@phosphor-icons/react/ssr';
import type { ComponentProps, ReactNode } from 'react';
import { IconButton } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { cx } from '@/lib/cx';
import type { Choice, OptionGroup } from '@/lib/api/types';
import { useFormats } from '../session';
import { NumberField } from '../ui/number-field';
import { Segments } from '../ui/segments';
import { Switch } from '../ui/switch';
import { newChoice, newGroup, STARTERS, withDefault, withType } from './product-values';

interface Props {
  value: OptionGroup[];
  onChange: (value: OptionGroup[]) => void;
  /** Keyed by path: `optionGroups.0.choices.1.name`. */
  errors: Record<string, string>;
}

/** One line per choice when there is room; the captions above share the same columns. */
const CHOICE_GRID = 'gap-x-2 sm:grid-cols-[minmax(0,1fr)_9.5rem_4.5rem_3.5rem_2.75rem]';

const swapUp = <T,>(list: T[], index: number): T[] => list.toSpliced(index - 1, 2, list[index]!, list[index - 1]!);

/** Questions the customer answers before the dish goes on the tray: which size, which extras. */
export function OptionGroupsField({ value, onChange, errors }: Props) {
  const replace = (index: number, group: OptionGroup) => onChange(value.with(index, group));
  return (
    <div className="grid grid-cols-1 gap-4">
      {value.map((group, index) => (
        <Group
          key={group.id}
          group={group}
          errorAt={(path) => errors[`optionGroups.${index}.${path}`]}
          onChange={(next) => replace(index, next)}
          onRemove={() => onChange(value.toSpliced(index, 1))}
          onRaise={index > 0 ? () => onChange(swapUp(value, index)) : undefined}
        />
      ))}
      <div className="flex flex-wrap items-center gap-2">
        {value.length === 0 && <span className="me-1 text-ink-2">ابدأ بـ</span>}
        {STARTERS.filter(({ label }) => value.every(({ name }) => name !== label)).map(({ label, make }) => (
          <AddChip key={label} onClick={() => onChange([...value, make()])}>{label}</AddChip>
        ))}
        <AddChip onClick={() => onChange([...value, newGroup()])}>سؤال آخر</AddChip>
      </div>
    </div>
  );
}

interface GroupProps {
  group: OptionGroup;
  errorAt: (path: string) => string | undefined;
  onChange: (group: OptionGroup) => void;
  onRemove: () => void;
  onRaise?: () => void;
}

function Group({ group, errorAt, onChange, onRemove, onRaise }: GroupProps) {
  const { choices } = group;
  const setChoice = (index: number, patch: Partial<Choice>) => onChange({ ...group, choices: choices.with(index, { ...choices[index]!, ...patch }) });
  return (
    <fieldset className="min-w-0 rounded-2xl bg-sunken p-4 md:p-5">
      <legend className="sr-only">{group.name || 'سؤال جديد'}</legend>
      <div className="flex items-end gap-1">
        <TextField
          label="اسم السؤال"
          placeholder="مثل: الحجم"
          maxLength={60}
          value={group.name}
          error={errorAt('name')}
          onChange={(event) => onChange({ ...group, name: event.target.value })}
          wrapperClassName="min-w-0 flex-1 md:max-w-80"
        />
        <span className="ms-auto flex">
          {onRaise && <IconButton aria-label={`ارفع ${group.name}`} onClick={onRaise} className="hover:bg-raised"><ArrowUp size={19} /></IconButton>}
          <IconButton aria-label={`احذف ${group.name || 'السؤال'}`} onClick={onRemove} className="hover:bg-raised"><Trash size={19} /></IconButton>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segments
          label="كم يختار العميل"
          value={group.type}
          onChange={(type) => onChange(withType(group, type))}
          options={[{ value: 'single', label: 'يختار واحدًا' }, { value: 'multiple', label: 'يختار أكثر من واحد' }]}
          className="bg-wall max-sm:w-full"
        />
        <div className="flex items-center gap-2.5 font-medium">
          <Switch label="لا بد أن يختار" isOn={group.isRequired} onChange={(isRequired) => onChange({ ...group, isRequired })} />
          <span aria-hidden>لا بد أن يختار</span>
        </div>
      </div>
      <div aria-hidden className={cx(CHOICE_GRID, 'mt-4 hidden px-2.5 text-[0.8125rem] text-ink-2 sm:grid')}>
        <span>الخيار</span>
        <span>فرق السعر</span>
        <span className="text-center">الافتراضي</span>
        <span className="text-center">متوفر</span>
      </div>
      <ul className="mt-1.5 grid grid-cols-1 gap-2.5 max-sm:mt-4">
        {choices.map((choice, index) => (
          <ChoiceRow
            key={choice.id}
            choice={choice}
            errorAt={(path) => errorAt(`choices.${index}.${path}`)}
            onChange={(patch) => setChoice(index, patch)}
            onDefault={() => onChange(withDefault(group, choice.id))}
            onRemove={choices.length > 1 ? () => onChange({ ...group, choices: choices.toSpliced(index, 1) }) : undefined}
          />
        ))}
      </ul>
      {errorAt('choices') && <p className="mt-2 text-sm font-medium text-bad">{errorAt('choices')}</p>}
      <AddChip onClick={() => onChange({ ...group, choices: [...choices, newChoice()] })} className="mt-3 bg-wall">خيار</AddChip>
    </fieldset>
  );
}

interface ChoiceProps {
  choice: Choice;
  errorAt: (path: string) => string | undefined;
  onChange: (patch: Partial<Choice>) => void;
  onDefault: () => void;
  onRemove?: () => void;
}

function ChoiceRow({ choice, errorAt, onChange, onDefault, onRemove }: ChoiceProps) {
  const { currency } = useFormats();
  const Mark = choice.isDefault ? CheckCircle : Circle;
  return (
    <li className={cx(CHOICE_GRID, 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-y-2.5 rounded-xl bg-raised p-2.5')}>
      <TextField label="الخيار" hideLabel placeholder="مثل: كبير" maxLength={60} value={choice.name} error={errorAt('name')} onChange={(event) => onChange({ name: event.target.value })} />
      <NumberField
        label="فرق السعر"
        hideLabel
        unit={currency.symbol}
        placeholder="بلا زيادة"
        value={choice.priceDelta === 0 ? null : choice.priceDelta}
        onChange={(priceDelta) => onChange({ priceDelta: priceDelta ?? 0 })}
        error={errorAt('priceDelta')}
        className="max-sm:order-1 max-sm:col-span-2"
      />
      <span className="flex min-h-12 items-center gap-2.5 max-sm:order-2 sm:justify-center">
        <button type="button" aria-label={`${choice.name}: الاختيار الافتراضي`} aria-pressed={choice.isDefault} onClick={onDefault} className={cx('grid size-9 place-items-center rounded-full transition hover:bg-sunken', choice.isDefault ? 'text-good' : 'text-ink-3')}>
          <Mark size={25} weight={choice.isDefault ? 'fill' : 'regular'} />
        </button>
        <span aria-hidden className="text-sm text-ink-2 sm:hidden">الافتراضي</span>
      </span>
      <span className="flex min-h-12 items-center gap-2.5 max-sm:order-3 sm:justify-center">
        <span aria-hidden className="text-sm text-ink-2 sm:hidden">متوفر</span>
        <Switch label={`${choice.name} متوفر`} isOn={choice.isAvailable} onChange={(isAvailable) => onChange({ isAvailable })} />
      </span>
      <IconButton aria-label={`احذف ${choice.name || 'الخيار'}`} onClick={onRemove} disabled={!onRemove} className="disabled:opacity-25"><X size={17} weight="bold" /></IconButton>
    </li>
  );
}

function AddChip({ className, children, ...rest }: ComponentProps<'button'> & { children: ReactNode }) {
  return (
    <button type="button" className={cx('inline-flex min-h-10 items-center gap-1.5 rounded-full bg-sunken px-4 text-[0.9375rem] font-semibold transition hover:bg-line', className)} {...rest}>
      <Plus size={15} weight="bold" />
      {children}
    </button>
  );
}
