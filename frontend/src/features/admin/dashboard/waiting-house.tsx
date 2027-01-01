'use client';

import Link from 'next/link';
import { ArchWindow } from '@/components/arch-window';
import { cx } from '@/lib/cx';
import { number, ORDERS, plural } from '@/lib/format';
import { patternAt, toneAt } from '@/lib/tones';
import { useSession } from '../session';
import type { Overview, Permission } from '../types';

const ROOMS: { key: keyof Omit<Overview['waiting'], 'neverOpened'>; label: string; href: string; needs: Permission }[] = [
  { key: 'pending', label: 'بانتظار التأكيد', href: '/admin/orders', needs: 'orders.view' },
  { key: 'active', label: 'قيد التنفيذ', href: '/admin/orders', needs: 'orders.view' },
  { key: 'unpriced', label: 'أطباق بلا سعر', href: '/admin/requests?unpriced=true', needs: 'orders.view' },
  { key: 'reviews', label: 'تقييمات جديدة', href: '/admin/reviews?status=pending', needs: 'reviews.manage' },
  { key: 'bookings', label: 'حجوزات جديدة', href: '/admin/events', needs: 'events.manage' },
];

/** The house after dark: a window is lit and open wherever someone is waiting for an answer. */
export function WaitingHouse({ waiting }: { waiting: Overview['waiting'] }) {
  const { me } = useSession();
  const rooms = ROOMS.filter(({ needs }) => me.permissions.includes(needs));
  const isQuiet = rooms.every(({ key }) => waiting[key] === 0);

  return (
    <section aria-label="ما ينتظرك الآن" className="house-front flex flex-col gap-x-10 gap-y-7 px-5 pt-7 md:px-8 xl:flex-row xl:items-center xl:pt-8">
      <div className="xl:w-64">
        <h2 className="text-2xl">{isQuiet ? 'كل شيء هادئ' : 'ينتظرك الآن'}</h2>
        <p className="mt-1.5 text-[0.9375rem] opacity-85">
          {waiting.neverOpened > 0 ? `${plural(waiting.neverOpened, ORDERS)} سُجلت وصاحبها لم يفتح الواتساب. كلّمه أنت قبل أن تضيع.` : isQuiet ? 'يضيء الشباك حين يصل شيء جديد.' : 'الشباك المضيء فيه من ينتظر ردك.'}
        </p>
      </div>
      <ul className="flex flex-1 justify-between gap-2.5 sm:gap-6 md:justify-around">
        {rooms.map(({ key, label, href }, i) => {
          const count = waiting[key];
          return (
            <li key={key} className="max-w-28 min-w-0 flex-1">
              <Link href={href} className="group flex h-full flex-col text-center">
                <span className="mb-3 flex flex-1 items-end justify-center text-xs leading-tight font-medium sm:text-[0.9375rem]">{label}</span>
                <span className={cx('order-window block', count === 0 && 'is-dark shutters-closed')}>
                  <ArchWindow tone={toneAt(i)} pattern={patternAt(i)} picture={null} sizes="" index={i} className="aspect-[10/13]">
                    <span className="grid size-full place-items-center pb-[8%] text-[clamp(1.4rem,3.6vw,2.4rem)] leading-none font-semibold text-on-tone">{number(count)}</span>
                  </ArchWindow>
                </span>
                <span className="sr-only">{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
