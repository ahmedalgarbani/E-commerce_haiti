'use client';

import { useRef, useState } from 'react';
import { Money } from '@/components/money';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { Stepper } from '@/components/ui/stepper';
import { useShop } from '@/features/shop/shop-context';
import { flyToTray } from '@/features/tray/fly';
import { defaultChoices, priceOf, toLine } from '@/features/tray/tray';
import { useTray } from '@/features/tray/tray-store';
import type { Course, MenuItem } from '@/lib/api/types';
import { OptionGroups } from './option-groups';

interface Props {
  item: MenuItem;
  course: Course;
  scope: string;
  /** Runs after the dish has left for the tray. */
  onAdded?: () => void;
}

export function BuyForm({ item, course, scope, onAdded }: Props) {
  const { currency } = useShop().general;
  const add = useTray((state) => state.add);
  const [chosen, setChosen] = useState(() => defaultChoices(item));
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const price = priceOf(item, chosen);

  if (!item.isOrderable) {
    return <p className="rounded-2xl bg-sunken p-5 font-medium">«{item.name}» نفد اليوم. جرّبه غدًا أو اختر غيره.</p>;
  }

  const submit = () => {
    add(toLine(item, course, chosen, quantity, note));
    const dish = document.querySelector(`[data-dish="${scope}"] img`);
    flyToTray(dish ?? button.current, item.images[0] ?? null);
    setQuantity(1);
    onAdded?.();
  };

  return (
    <form
      className="grid grid-cols-1 gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <OptionGroups groups={item.optionGroups} chosen={chosen} onChange={setChosen} scope={scope} />
      <TextField label="ملاحظة للمطبخ" isOptional value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="مثال: بدون بصل، زيادة بسباس" />
      <div className="sticky bottom-(--bar-height,0px) z-10 -mx-4 flex items-center gap-3 bg-[linear-gradient(transparent,var(--sheet-surface,var(--raised))_18%)] px-4 pt-5 pb-5 md:static md:m-0 md:bg-none md:p-0">
        <Stepper value={quantity} onChange={setQuantity} max={item.remaining ?? 99} label="الكمية" />
        <Button ref={button} type="submit" size="lg" className="min-w-0 flex-1">
          <span className="truncate">أضف<span className="max-[25rem]:sr-only"> إلى سفرتك</span></span>
          <Money amount={price.final * quantity} currency={currency} />
        </Button>
      </div>
    </form>
  );
}
