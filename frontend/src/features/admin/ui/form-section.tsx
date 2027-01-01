import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props {
  title: string;
  note?: ReactNode;
  /** Replaces the two columns when the content arranges itself. */
  className?: string;
  children: ReactNode;
}

/** One subject of a long form. Fields pair up when there is room. */
export function FormSection({ title, note, className, children }: Props) {
  return (
    <section aria-label={title} className="panel p-5 md:p-7">
      <h2 className="text-2xl">{title}</h2>
      {note && <p className="mt-1 max-w-2xl text-ink-2">{note}</p>}
      <div className={cx('mt-5 grid grid-cols-1 items-start gap-5', className ?? 'sm:grid-cols-2')}>{children}</div>
    </section>
  );
}
