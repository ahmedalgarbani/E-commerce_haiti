import Link from 'next/link';
import { Picture } from '@/components/picture';
import { Qamariya } from '@/components/qamariya/qamariya';
import { cx } from '@/lib/cx';
import type { Settings } from '@/lib/api/types';

export function Brand({ general, className }: { general: Settings['general']; className?: string }) {
  return (
    <Link href="/" className={cx('flex items-center gap-2.5 rounded-lg', className)} aria-label={`${general.name}، الصفحة الرئيسية`}>
      {general.logo ? (
        <Picture src={general.logo} alt="" sizes="6rem" className="h-11 w-auto max-w-28 object-contain" isUrgent />
      ) : (
        <span className="brand-mark block w-12">
          <Qamariya pattern="mark" />
        </span>
      )}
      <span className="font-display text-[1.7rem] leading-none font-bold">{general.name}</span>
    </Link>
  );
}
