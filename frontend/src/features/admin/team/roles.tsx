'use client';

import { DotsThreeVertical, PencilSimple, ShieldStar, Trash } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { api } from '@/lib/api/browser';
import { PEOPLE, plural } from '@/lib/format';
import { useRead, useSend } from '../data';
import type { PermissionGroup, Role } from '../types';
import { askFirst } from '../ui/confirm';
import { Loaded, RowsSkeleton } from '../ui/loaded';
import { PopupMenu } from '../ui/popup-menu';
import { RoleSheet } from './role-sheet';

/** What each kind of work opens and what it keeps closed. */
export function Roles() {
  const roles = useRead<Role[]>('/roles');
  const groups = useRead<PermissionGroup[]>('/permissions').data ?? [];
  const [edited, setEdited] = useState<Role | null>(null);
  const remove = useSend(({ id }: Role) => api(`/admin/roles/${id}`, { method: 'DELETE' }), { done: (_, { name }) => `حُذف دور ${name}` });
  const removeIfSure = async (role: Role) => {
    if (await askFirst({ title: `حذف دور ${role.name}؟`, action: 'احذفه' })) remove.mutate(role);
  };

  return (
    <>
      <Loaded query={roles} skeleton={<div className="panel"><RowsSkeleton rows={4} /></div>}>
        {(list) => (
          <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {list.map((role) => (
              <li key={role.id} className="panel flex flex-col p-5 md:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="flex items-center gap-2 text-2xl">{role.name}{role.isOwner && <ShieldStar size={22} weight="fill" className="text-accent-text" />}</h2>
                    {role.description && <p className="mt-0.5 text-ink-2">{role.description}</p>}
                  </div>
                  {!role.isOwner && (
                    <PopupMenu label={`خيارات دور ${role.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-me-2 -mt-1.5">
                      <button type="button" onClick={() => setEdited(role)} className="popup-item"><PencilSimple size={20} />عدّل الدور</button>
                      <button type="button" onClick={() => void removeIfSure(role)} className="popup-item text-bad"><Trash size={20} />احذف الدور</button>
                    </PopupMenu>
                  )}
                </div>
                <Allowed role={role} groups={groups} />
                <p className="mt-auto pt-4 text-sm font-medium text-ink-2">{role.memberCount > 0 ? `يحمله ${plural(role.memberCount, PEOPLE)}` : 'لا يحمله أحد'}</p>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
      <RoleSheet isOpen={edited !== null} edited={edited} onClose={() => setEdited(null)} />
    </>
  );
}

function Allowed({ role, groups }: { role: Role; groups: PermissionGroup[] }) {
  if (role.isOwner) return <p className="mt-4">يملك كل الصلاحيات، ولا يُعدّل ولا يُحذف.</p>;
  const open = groups
    .map(({ label, permissions }) => ({ label, permissions: permissions.filter(({ key }) => role.permissions.includes(key)) }))
    .filter(({ permissions }) => permissions.length > 0);
  if (open.length === 0) return <p className="mt-4 text-ink-2">بلا صلاحيات بعد.</p>;
  return (
    <dl className="mt-4 grid gap-1.5">
      {open.map(({ label, permissions }) => (
        <div key={label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
          <dt className="text-sm leading-6 font-semibold text-ink-2">{label}</dt>
          <dd>{permissions.map((permission) => permission.label).join('، ')}</dd>
        </div>
      ))}
    </dl>
  );
}
