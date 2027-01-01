import { Receipt } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import type { Storefront } from '@/lib/api/types';
import { TrayButton } from '@/features/tray/tray-button';
import { Brand } from './brand';
import { MainNav } from './nav';
import { ThemeToggle } from './theme-toggle';

export function Header({ shop, hiddenLinks }: { shop: Storefront; hiddenLinks: string[] }) {
  return (
    <header className="site-header sticky top-0 z-30">
      <div className="shell flex h-17 items-center justify-between gap-4 md:h-20">
        <Brand general={shop.general} />
        <MainNav hidden={hiddenLinks} />
        <div className="flex items-center gap-1 md:gap-2">
          <Link href="/orders" aria-label="طلباتي" className="grid size-11 place-items-center rounded-full transition hover:bg-sunken lg:hidden">
            <Receipt size={23} />
          </Link>
          <ThemeToggle />
          <TrayButton />
        </div>
      </div>
    </header>
  );
}

export function Announcement({ home }: { home: Storefront['home'] }) {
  if (!home.announcement) return null;
  const text = <span className="shell block py-2 text-center text-sm font-medium">{home.announcement}</span>;
  return (
    <div className="bg-secondary text-on-secondary">
      {home.announcementLink ? <Link href={home.announcementLink}>{text}</Link> : text}
    </div>
  );
}
