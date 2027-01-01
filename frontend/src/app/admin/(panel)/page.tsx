import { redirect } from 'next/navigation';
import { Dashboard } from '@/features/admin/dashboard/dashboard';
import { floorsFor } from '@/features/admin/nav';
import { Nothing } from '@/features/admin/ui/loaded';
import { getMe } from '@/lib/api/server';

/** People who may not see the numbers start at the first page they can work on. */
export default async function AdminHome() {
  const me = await getMe();
  if (!me) return null;
  const first = floorsFor(me.permissions)[0]?.[0];
  if (!first) return <Nothing title="حسابك جاهز">لم تُعطَ صلاحية بعد. اطلب من صاحب المطعم أن يحدد دورك.</Nothing>;
  if (first.href !== '/admin') redirect(first.href);
  return <Dashboard now={new Date().toISOString()} />;
}
