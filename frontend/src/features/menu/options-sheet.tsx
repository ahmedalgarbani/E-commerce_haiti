'use client';

import { Picture } from '@/components/picture';
import { Sheet } from '@/components/ui/sheet';
import { BuyForm } from './buy-form';
import { useOptions } from './options-store';

export function OptionsSheet() {
  const { asked, isOpen, close } = useOptions();
  return (
    <Sheet isOpen={isOpen} onClose={close} title={asked?.item.name ?? ''}>
      {asked && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 md:pb-6">
          <div className="mb-5 flex items-center gap-4" data-dish="sheet">
            {asked.item.images[0] && <Picture src={asked.item.images[0]} alt="" sizes="8rem" className="size-28 shrink-0 object-contain" />}
            <p className="text-ink-2">{asked.item.summary}</p>
          </div>
          <BuyForm key={asked.item.id} item={asked.item} course={asked.course} scope="sheet" onAdded={() => setTimeout(close, 240)} />
        </div>
      )}
    </Sheet>
  );
}
