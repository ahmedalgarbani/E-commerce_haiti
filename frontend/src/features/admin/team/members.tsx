'use client';

import { DotsThreeVertical, PencilSimple, ShieldStar, Trash } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { api } from '@/lib/api/browser';
import { ago } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useSession } from '../session';
import type { Member } from '../types';
import { Badge } from '../ui/badge';
import { askFirst } from '../ui/confirm';
import { Loaded } from '../ui/loaded';
import { PopupMenu } from '../ui/popup-menu';
import { QuickSwitch } from '../ui/quick-switch';
import { Table, type Column } from '../ui/table';
import { useNow } from '../ui/use-now';
import { MemberSheet } from './member-sheet';
import { mayChange } from './rules';

/** Everyone who can sign in to this panel. */
export function Members() {
  const { me } = useSession();
  const now = useNow();
  const members = useRead<Member[]>('/members');
  const [edited, setEdited] = useState<Member | null>(null);
  const flip = useSend(({ id, name, email, roleId, isActive }: Member) => api(`/admin/members/${id}`, { method: 'PUT', body: { name, email, roleId, isActive } }), {
    done: (_, { name, isActive }) => (isActive ? `عاد حساب ${name} يعمل` : `أُوقف حساب ${name}`),
  });
  const remove = useSend(({ id }: Member) => api(`/admin/members/${id}`, { method: 'DELETE' }), { done: (_, { name }) => `حُذف ${name}` });
  const removeIfSure = async (member: Member) => {
    const isSure = await askFirst({ title: `حذف ${member.name}؟`, text: 'لن يستطيع الدخول بعدها. كل ما فعله يبقى مسجلًا باسمه في جداول الحركة.', action: 'احذفه' });
    if (isSure) remove.mutate(member);
  };

  const columns: Column<Member>[] = [
    {
      head: 'الاسم',
      onPhone: 'main',
      cell: ({ id, name, email }) => (
        <>
          <span className="flex items-center gap-2 text-base font-semibold">{name}{id === me.id && <Badge mood="quiet">أنت</Badge>}</span>
          <bdi dir="ltr" className="text-sm text-ink-2">{email}</bdi>
        </>
      ),
    },
    { head: 'الدور', onPhone: 'main', cell: ({ roleName, isOwner }) => <span className="inline-flex items-center gap-1.5">{isOwner && <ShieldStar size={18} weight="fill" className="text-accent-text" />}{roleName}</span> },
    { head: 'آخر دخول', onPhone: 'line', cell: ({ lastLoginAt }) => <span className="whitespace-nowrap text-ink-2">{lastLoginAt ? ago(lastLoginAt, now) : 'لم يدخل بعد'}</span> },
    {
      head: 'يعمل',
      onPhone: 'side',
      isActive: true,
      cell: (member) => <QuickSwitch label={`حساب ${member.name} يعمل`} isOn={member.isActive} disabled={member.id === me.id || !mayChange(member, me)} onFlip={(isActive) => flip.mutateAsync({ ...member, isActive })} />,
    },
    {
      head: 'خيارات',
      onPhone: 'side',
      isActive: true,
      className: 'md:w-16',
      cell: (member) =>
        mayChange(member, me) && (
          <PopupMenu label={`خيارات ${member.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-my-1.5">
            <button type="button" onClick={() => setEdited(member)} className="popup-item"><PencilSimple size={20} />عدّل بياناته</button>
            {member.id !== me.id && <button type="button" onClick={() => void removeIfSure(member)} className="popup-item text-bad"><Trash size={20} />احذفه</button>}
          </PopupMenu>
        ),
    },
  ];

  return (
    <div className="panel overflow-hidden">
      <Loaded query={members}>{(list) => <Table label="الفريق" columns={columns} rows={list} keyOf={({ id }) => id} />}</Loaded>
      <MemberSheet isOpen={edited !== null} member={edited} onClose={() => setEdited(null)} />
    </div>
  );
}
