'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Account, Settings } from '@/lib/api/types';
import { clock, dateAndTime, longDate, money, shortDate } from '@/lib/format';
import type { Permission } from './types';

export interface Session {
  me: Account;
  general: Settings['general'];
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a SessionProvider above it');
  return session;
}

/** True when the person's role includes any of these. The API checks again; this only tidies the screen. */
export function useCan(...permissions: Permission[]): boolean {
  const { me } = useSession();
  return permissions.some((permission) => me.permissions.includes(permission));
}

/** Money and times the way this restaurant writes them. */
export function useFormats() {
  const { currency, timeZone } = useSession().general;
  return useMemo(
    () => ({
      currency,
      timeZone,
      money: (amount: number) => money(amount, currency),
      moment: (iso: string) => dateAndTime(iso, timeZone),
      date: (iso: string) => shortDate(iso, timeZone),
      longDate: (iso: string) => longDate(iso, timeZone),
      clock: (iso: string) => clock(iso, timeZone),
    }),
    [currency, timeZone],
  );
}
