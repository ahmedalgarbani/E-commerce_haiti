import type { ReactNode } from 'react';
import { DataProvider } from '@/features/admin/data';
import { SessionProvider } from '@/features/admin/session';
import { Doorway } from '@/features/admin/shell/doorway';
import { Shell } from '@/features/admin/shell/shell';
import { getMe, getStorefront } from '@/lib/api/server';

/** Tidies the way in. What a person may read or change is decided by the API on every request. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const [me, { general }] = await Promise.all([getMe(), getStorefront()]);
  if (me?.kind !== 'staff') return <Doorway general={general} visitor={me} />;

  return (
    <SessionProvider session={{ me, general }}>
      <DataProvider>
        <Shell>{children}</Shell>
      </DataProvider>
    </SessionProvider>
  );
}
