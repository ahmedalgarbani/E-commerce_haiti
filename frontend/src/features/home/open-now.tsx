import { wallClock } from '@/lib/format';
import { opensAt } from '@/lib/opening';
import type { Storefront } from '@/lib/api/types';
import { cx } from '@/lib/cx';

function describe({ openState, ordering, general }: Storefront): { text: string; isGood: boolean } {
  if (!ordering.isAccepting) return { text: 'استقبال الطلبات متوقف مؤقتًا', isGood: false };
  const { isOpen, changesAt } = openState;
  if (isOpen) return { text: changesAt ? `نطبخ الآن، حتى ${wallClock(changesAt.time)}` : 'نطبخ الآن', isGood: true };
  const when = changesAt ? `نفتح ${opensAt(changesAt, general.timeZone)}` : 'مغلق حاليًا';
  return { text: ordering.acceptWhenClosed ? `${when}، واطلب من الآن` : when, isGood: false };
}

export function OpenNow({ shop }: { shop: Storefront }) {
  const { text, isGood } = describe(shop);
  return (
    <p className="flex items-center gap-2.5 font-medium">
      <span className={cx('relative grid size-3 place-items-center rounded-full', isGood ? 'bg-good' : 'bg-warn')}>
        {isGood && <span className="absolute inset-0 animate-ping rounded-full bg-good opacity-60" />}
      </span>
      {text}
    </p>
  );
}
