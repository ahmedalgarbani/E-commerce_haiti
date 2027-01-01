'use client';

import { DotsThreeOutline, UserCircle } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Qamariya } from '@/components/qamariya/qamariya';
import { Sheet } from '@/components/ui/sheet';
import { ThemeToggle } from '@/features/shop/theme-toggle';
import { cx } from '@/lib/cx';
import { floorsFor, isOpenAt, mayOpen } from '../nav';
import { useCan, useSession } from '../session';
import { ConfirmHost } from '../ui/confirm';
import { Nothing } from '../ui/loaded';
import { PopupMenu } from '../ui/popup-menu';
import { ReasonHost } from '../ui/reason-sheet';
import { AccountActions } from './account-actions';
import { Floors } from './floors';
import { OrderAlarm } from './order-alarm';
import { PasswordSheet } from './password-sheet';
import { usePulse } from './use-pulse';

/** The pages worth a place under the thumb, best first. */
const PHONE_FIRST = ['/admin/orders', '/admin', '/admin/products', '/admin/requests', '/admin/reviews', '/admin/events', '/admin/offers'];

export function Shell({ children }: { children: ReactNode }) {
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const seesOrders = useCan('orders.view');
  const isAllowed = mayOpen(usePathname(), useSession().me.permissions);
  const openPassword = () => setIsPasswordOpen(true);

  return (
    <div className="admin-shell">
      <a href="#content" className="sr-only z-50 rounded-xl bg-ink px-5 py-3 text-wall focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        تجاوز إلى المحتوى
      </a>
      <Tower onPassword={openPassword} />
      <div className="min-w-0">
        <PhoneTop />
        <main id="content" className="mx-auto w-full max-w-[92rem] px-4 pt-5 pb-28 md:px-8 md:pt-8 lg:pb-12">
          {isAllowed ? children : <div className="panel"><Nothing title="هذه الشاشة ليست ضمن صلاحياتك"><p>إن كنت تحتاجها في عملك فاطلب من المالك أن يضيفها إلى دورك.</p></Nothing></div>}
        </main>
      </div>
      <PhoneBar onPassword={openPassword} />
      <PasswordSheet isOpen={isPasswordOpen} onClose={() => setIsPasswordOpen(false)} />
      <ConfirmHost />
      <ReasonHost />
      {seesOrders && <OrderAlarm />}
    </div>
  );
}

function Tower({ onPassword }: { onPassword: () => void }) {
  const { me, general } = useSession();
  return (
    <aside className="admin-tower hidden lg:block">
      <div className="admin-house">
        <Link href="/admin" className="flex items-center gap-2.5 px-4 pt-3 pb-1">
          <span className="block w-11"><Qamariya pattern="mark" /></span>
          <span className="truncate font-display text-2xl leading-tight font-bold">{general.name}</span>
        </Link>
        <div className="floor-band" />
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto"><Floors /></div>
        <div className="flex items-center gap-1 border-t border-on-street/20 py-2 ps-1.5 pe-2">
          <PopupMenu label={`حساب ${me.name}`} trigger={<UserCircle size={30} weight="light" />} triggerClassName="hover:bg-on-street/12">
            <AccountActions onPassword={onPassword} />
          </PopupMenu>
          <div className="min-w-0 flex-1 leading-snug">
            <p className="truncate text-[0.9375rem] font-semibold">{me.name}</p>
            <p className="truncate text-[0.8125rem] opacity-80">{me.role}</p>
          </div>
          <ThemeToggle className="text-on-street hover:bg-on-street/12" />
        </div>
      </div>
    </aside>
  );
}

function PhoneTop() {
  const { general } = useSession();
  return (
    <header className="site-header sticky top-0 z-30 flex h-15 items-center justify-between ps-4 pe-2 lg:hidden">
      <Link href="/admin" className="flex min-w-0 items-center gap-2">
        <span className="block w-10 shrink-0"><Qamariya pattern="mark" /></span>
        <span className="truncate font-display text-2xl font-bold">{general.name}</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}

function PhoneBar({ onPassword }: { onPassword: () => void }) {
  const pathname = usePathname();
  const { me } = useSession();
  const { data: pulse } = usePulse();
  const [isOpen, setIsOpen] = useState(false);
  const all = floorsFor(me.permissions).flat();
  const links = PHONE_FIRST.flatMap((href) => all.find((link) => link.href === href) ?? []).slice(0, 3);
  const waitingElsewhere = all.some((link) => !links.includes(link) && link.waiting && pulse && pulse[link.waiting] > 0);
  const item = 'relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-semibold';
  const close = () => setIsOpen(false);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="flex h-16">
        {links.map(({ href, label, icon: Icon, waiting }) => {
          const isHere = isOpenAt(href, pathname);
          const count = waiting && pulse ? pulse[waiting] : 0;
          return (
            <Link key={href} href={href} aria-current={isHere ? 'page' : undefined} className={cx(item, isHere ? 'text-tone-text' : 'text-ink-2')}>
              <Icon size={24} weight={isHere ? 'fill' : 'regular'} />
              {label}
              {count > 0 && (
                <span className="absolute start-1/2 top-1 ms-1.5 min-w-5 rounded-full bg-tone px-1 text-center text-[0.7rem] leading-5 text-on-tone tabular-nums">
                  {count}
                  <span className="sr-only"> في الانتظار</span>
                </span>
              )}
            </Link>
          );
        })}
        <button type="button" onClick={() => setIsOpen(true)} className={cx(item, 'text-ink-2')}>
          <DotsThreeOutline size={24} weight="fill" />
          المزيد
          {waitingElsewhere && <span className="absolute start-1/2 top-2 ms-3 size-2.5 rounded-full bg-tone" />}
        </button>
      </div>

      <Sheet isOpen={isOpen} onClose={close} title={me.name}>
        <div className="min-h-0 overflow-y-auto">
          <div className="admin-house py-3"><Floors onGo={close} /></div>
          {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- keyboard users press the buttons inside */}
          <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onClick={close}>
            <AccountActions onPassword={onPassword} />
          </div>
        </div>
      </Sheet>
    </div>
  );
}
