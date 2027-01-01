import {
  CalendarStar, ChatCircleText, CookingPot, ForkKnife, Gear, ListChecks, Receipt, SquaresFour, Stack, Tag, UsersThree, IdentificationBadge,
} from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { Permission, Pulse } from './types';

export interface NavLink {
  href: string;
  label: string;
  icon: Icon;
  /** Any one of these opens the page. */
  needs: Permission[];
  /** What may be waiting behind it. */
  waiting?: keyof Omit<Pulse, 'newest'>;
}

/** The house from top to bottom; each group is one floor. */
export const FLOORS: NavLink[][] = [
  [{ href: '/admin', label: 'نظرة عامة', icon: SquaresFour, needs: ['dashboard.view'] }],
  [
    { href: '/admin/orders', label: 'الطلبات', icon: Receipt, needs: ['orders.view'], waiting: 'pending' },
    { href: '/admin/requests', label: 'الأطباق الخاصة', icon: CookingPot, needs: ['orders.view'], waiting: 'unpriced' },
  ],
  [
    { href: '/admin/products', label: 'الأصناف', icon: ForkKnife, needs: ['catalog.manage', 'stock.manage'] },
    { href: '/admin/categories', label: 'الأقسام', icon: Stack, needs: ['catalog.manage'] },
  ],
  [
    { href: '/admin/offers', label: 'العروض', icon: Tag, needs: ['offers.manage'] },
    { href: '/admin/events', label: 'الفعاليات', icon: CalendarStar, needs: ['events.manage'], waiting: 'bookings' },
  ],
  [
    { href: '/admin/reviews', label: 'التقييمات', icon: ChatCircleText, needs: ['reviews.manage'], waiting: 'reviews' },
    { href: '/admin/customers', label: 'العملاء', icon: UsersThree, needs: ['customers.view'] },
  ],
  [
    { href: '/admin/movements', label: 'جداول الحركة', icon: ListChecks, needs: ['movements.view', 'stock.manage'] },
    { href: '/admin/team', label: 'المستخدمون', icon: IdentificationBadge, needs: ['team.manage'] },
    { href: '/admin/settings', label: 'الإعدادات', icon: Gear, needs: ['settings.manage'] },
  ],
];

export function floorsFor(permissions: readonly string[]): NavLink[][] {
  return FLOORS.map((floor) => floor.filter((link) => link.needs.some((need) => permissions.includes(need)))).filter((floor) => floor.length > 0);
}

/** The dashboard owns only its own address; every other page also owns what lies below it. */
export const isOpenAt = (href: string, pathname: string) => (href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

/** False on a page behind a door this person has no key to, for example one opened from a colleague's link. */
export const mayOpen = (pathname: string, permissions: readonly string[]) =>
  FLOORS.flat().every((link) => !isOpenAt(link.href, pathname) || link.needs.some((need) => permissions.includes(need)));
