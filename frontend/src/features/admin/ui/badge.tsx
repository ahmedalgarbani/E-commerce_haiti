import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export type Mood = 'good' | 'warn' | 'bad' | 'info' | 'quiet';

const MOODS: Record<Mood, string> = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  info: 'bg-info-soft text-info',
  quiet: 'bg-sunken text-ink-2',
};

export function Badge({ mood, icon: Sign, children }: { mood: Mood; icon?: Icon; children: ReactNode }) {
  return (
    <span className={cx('inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] font-semibold whitespace-nowrap', MOODS[mood])}>
      {Sign && <Sign size={16} weight="fill" className="shrink-0" />}
      {children}
    </span>
  );
}
