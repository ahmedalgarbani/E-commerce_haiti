import { cx } from '@/lib/cx';
import { number } from '@/lib/format';

/** How full the evening is. Only a figure when its seats are not limited. */
export function SeatsMeter({ taken, capacity, className }: { taken: number; capacity: number | null; className?: string }) {
  if (capacity === null) return <span className={cx('whitespace-nowrap tabular-nums', className)}>{taken > 0 ? number(taken) : <span className="text-ink-3">لا أحد بعد</span>}</span>;
  const isFull = taken >= capacity;
  return (
    <span className={cx('inline-grid min-w-32 gap-1.5', className)}>
      <span className="whitespace-nowrap tabular-nums">
        {number(taken)}
        <span className="text-ink-2"> من {number(capacity)}{isFull && '، اكتملت'}</span>
      </span>
      <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-sunken">
        <span className={cx('block h-full rounded-full', isFull ? 'bg-good' : 'bg-tone')} style={{ width: `${Math.min(100, (taken / capacity) * 100)}%` }} />
      </span>
    </span>
  );
}
