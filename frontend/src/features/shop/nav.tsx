'use client';

import { CookingPot, House, ReadCvLogo, SealPercent } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/lib/cx';
import { TrayTab } from '@/features/tray/tray-button';

const LINKS = [
  { href: '/menu', label: 'القائمة' },
  { href: '/custom', label: 'على كيفك' },
  { href: '/offers', label: 'العروض' },
  { href: '/events', label: 'الفعاليات' },
  { href: '/orders', label: 'طلباتي' },
];

const isUnder = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

export function MainNav({ hidden }: { hidden: string[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="الرئيسية" className="hidden items-center gap-1 lg:flex">
      {LINKS.filter((link) => !hidden.includes(link.href)).map(({ href, label }) => {
        const isHere = isUnder(pathname, href);
        return (
          <Link key={href} href={href} aria-current={isHere ? 'page' : undefined} className={cx('relative rounded-xl px-4 py-2.5 font-medium transition hover:text-tone-text', isHere && 'text-tone-text')}>
            {label}
            <span className={cx('absolute inset-x-0 -bottom-0.5 mx-auto h-2 w-4 rounded-t-full bg-tone transition duration-300', isHere ? 'scale-100' : 'scale-0')} />
          </Link>
        );
      })}
    </nav>
  );
}

const TABS: { href: string; label: string; icon: Icon }[] = [
  { href: '/', label: 'الرئيسية', icon: House },
  { href: '/menu', label: 'القائمة', icon: ReadCvLogo },
  { href: '/custom', label: 'على كيفك', icon: CookingPot },
  { href: '/offers', label: 'العروض', icon: SealPercent },
];

export function PhoneBar({ hidden }: { hidden: string[] }) {
  const pathname = usePathname();
  if (pathname === '/checkout') return null;
  const tabs = TABS.filter((tab) => !hidden.includes(tab.href));
  const half = Math.ceil(tabs.length / 2);
  const tab = ({ href, label, icon: TabIcon }: (typeof TABS)[number]) => {
    const isHere = isUnder(pathname, href);
    return (
      <Link key={href} href={href} aria-current={isHere ? 'page' : undefined} className={cx('grid justify-items-center gap-1 py-2 text-xs font-semibold', isHere ? 'text-tone-text' : 'text-ink-2')}>
        <TabIcon size={24} weight={isHere ? 'fill' : 'regular'} />
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col items-end border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.slice(0, half).map(tab)}
      <div className="grid justify-center pb-2">
        <TrayTab />
      </div>
      {tabs.slice(half).map(tab)}
    </nav>
  );
}
