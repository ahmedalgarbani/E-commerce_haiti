'use client';

import { Key } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { ago, plural, REVIEWS } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useCan, useFormats } from '../session';
import type { CustomerAccount, Page } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { Loaded, Nothing } from '../ui/loaded';
import { PasswordField } from '../ui/password-field';
import { QuickSwitch } from '../ui/quick-switch';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useForm } from '../ui/use-form';
import { useNow } from '../ui/use-now';

/** Accounts exist only so that a review has an author. */
export function Accounts() {
  const { date } = useFormats();
  const now = useNow();
  const mayManage = useCan('team.manage');
  const { values, page, change, goTo } = useFilters('q');
  const accounts = useRead<Page<CustomerAccount>>('/accounts', { q: values.q, page });
  const [forgetful, setForgetful] = useState<CustomerAccount | null>(null);
  const flip = useSend(({ id, isActive }: Pick<CustomerAccount, 'id' | 'isActive'>) => api(`/admin/accounts/${id}`, { method: 'PATCH', body: { isActive } }), {
    done: (_, { isActive }) => (isActive ? 'عاد الحساب يعمل' : 'أُوقف الحساب'),
  });

  const columns: Column<CustomerAccount>[] = [
    {
      head: 'الاسم',
      onPhone: 'main',
      cell: ({ name, email, phone }) => (
        <>
          <span className="block text-base font-semibold">{name}</span>
          <bdi dir="ltr" className="text-sm text-ink-2">{phone ? `+${phone}` : email}</bdi>
        </>
      ),
    },
    { head: 'التقييمات', onPhone: 'main', cell: ({ reviewCount }) => (reviewCount > 0 ? plural(reviewCount, REVIEWS) : <span className="text-ink-3">لم يقيّم بعد</span>) },
    { head: 'انضم', onPhone: 'line', cell: ({ createdAt }) => <span className="whitespace-nowrap text-ink-2">{date(createdAt)}</span> },
    { head: 'آخر دخول', onPhone: 'hidden', cell: ({ lastLoginAt }) => <span className="whitespace-nowrap text-ink-2">{lastLoginAt ? ago(lastLoginAt, now) : 'لم يدخل بعد'}</span> },
    ...(mayManage
      ? ([
          { head: 'يعمل', onPhone: 'side', isActive: true, cell: (account) => <QuickSwitch label={`حساب ${account.name} يعمل`} isOn={account.isActive} onFlip={(isActive) => flip.mutateAsync({ id: account.id, isActive })} /> },
          { head: 'كلمة المرور', onPhone: 'side', isActive: true, cell: (account) => <Button size="sm" look="ghost" aria-label={`كلمة مرور جديدة لحساب ${account.name}`} onClick={() => setForgetful(account)}><Key size={18} /><span><span className="md:hidden">كلمة مرور </span>جديدة</span></Button> },
        ] satisfies Column<CustomerAccount>[])
      : []),
  ];

  return (
    <>
      <FilterBar search={{ label: 'اسم صاحب الحساب أو رقمه أو بريده', value: values.q, onChange: (q) => change({ q }) }} />
      <div className="panel overflow-hidden">
        <Loaded query={accounts}>
          {(found) =>
            found.total === 0 ? (
              <Nothing title={values.q ? 'لا حساب بهذا الاسم أو الرقم' : 'لا حسابات بعد'}>{!values.q && <p>يفتح الزبون حسابًا حين يريد كتابة تقييم فقط.</p>}</Nothing>
            ) : (
              <>
                <Table label="حسابات التقييم" columns={columns} rows={found.rows} keyOf={({ id }) => id} isStale={accounts.isPlaceholderData} />
                <Pager page={found} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
      <Sheet isOpen={forgetful !== null} onClose={() => setForgetful(null)} title="كلمة مرور جديدة" className="md:w-[27rem]!">
        {forgetful && <NewPassword account={forgetful} onClose={() => setForgetful(null)} />}
      </Sheet>
    </>
  );
}

function NewPassword({ account, onClose }: { account: CustomerAccount; onClose: () => void }) {
  const form = useForm({
    initial: { password: '' },
    save: (body) => api(`/admin/accounts/${account.id}`, { method: 'PATCH', body }),
    done: 'تغيّرت كلمة المرور',
    onSaved: onClose,
  });
  return (
    <form ref={form.ref} onSubmit={form.submit} className="grid gap-5 px-5 pt-1 pb-6">
      <p className="text-ink-2">نسي {account.name} كلمة مروره؟ اختر له واحدة وأرسلها إليه. يخرج حسابه من كل أجهزته حتى يدخل بها.</p>
      <PasswordField label="كلمة المرور الجديدة" hint="8 أحرف أو أكثر" value={form.values.password} onChange={(password) => form.set({ password })} error={form.errors.password} />
      <Button type="submit" disabled={form.isSaving || !form.isDirty}>احفظها</Button>
    </form>
  );
}
