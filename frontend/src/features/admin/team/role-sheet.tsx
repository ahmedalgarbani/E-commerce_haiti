'use client';

import { TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { useRead } from '../data';
import { useSession } from '../session';
import type { Permission, PermissionGroup, Role } from '../types';
import { SheetForm } from '../ui/sheet-form';
import { Switch } from '../ui/switch';
import { useForm } from '../ui/use-form';

interface Props {
  isOpen: boolean;
  /** Null adds a new one. */
  edited: Role | null;
  onClose: () => void;
}

export function RoleSheet({ isOpen, edited, onClose }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={edited ? `دور ${edited.name}` : 'دور جديد'} place="side">
      {isOpen && <RoleForm edited={edited} onClose={onClose} />}
    </Sheet>
  );
}

function RoleForm({ edited, onClose }: Omit<Props, 'isOpen'>) {
  const { me } = useSession();
  const groups = useRead<PermissionGroup[]>('/permissions').data ?? [];
  const form = useForm({
    initial: { name: edited?.name ?? '', description: edited?.description ?? '', permissions: edited?.permissions ?? [] },
    save: (values) => api(edited ? `/admin/roles/${edited.id}` : '/admin/roles', { method: edited ? 'PUT' : 'POST', body: values }),
    done: edited ? 'حُفظ الدور' : 'أُضيف الدور',
    onSaved: onClose,
  });
  const { values, set, text } = form;
  const holds = (permission: Permission) => me.permissions.includes(permission);
  const allow = (keys: Permission[], isOn: boolean) => {
    const changed = keys.filter(holds);
    set({ permissions: isOn ? [...new Set([...values.permissions, ...changed])] : values.permissions.filter((key) => !changed.includes(key)) });
  };

  return (
    <SheetForm form={form} action={edited ? 'احفظ' : 'أضف الدور'}>
      <TextField label="اسم الدور" maxLength={40} placeholder="مثل: كاشير" {...text('name')} />
      <TextField label="وصفه" isOptional maxLength={160} {...text('description')} />
      <p className="rounded-2xl bg-sunken px-4 py-3 text-sm">ما لا تفتحه هنا لا يظهر لصاحب الدور أصلًا، ولا يستطيع الوصول إليه برابط.</p>
      {groups.map(({ label, permissions }) => {
        const keys = permissions.map(({ key }) => key);
        const isWhole = keys.every((key) => values.permissions.includes(key));
        return (
          <fieldset key={label} className="min-w-0">
            <legend className="flex w-full items-center justify-between font-display text-xl font-semibold">
              {label}
              {keys.length > 1 && <button type="button" onClick={() => allow(keys, !isWhole)} className="link min-h-9 font-sans text-sm font-medium text-ink-2">{isWhole ? 'أغلقها كلها' : 'افتحها كلها'}</button>}
            </legend>
            <ul className="divide-y divide-line">
              {permissions.map((permission) => (
                <li key={permission.key} className="flex min-h-13 items-center justify-between gap-4 py-2">
                  <span className={holds(permission.key) ? undefined : 'text-ink-3'}>
                    {permission.label}
                    {!holds(permission.key) && <span className="block text-sm">ليست من صلاحياتك لتمنحها</span>}
                  </span>
                  <Switch label={permission.label} isOn={values.permissions.includes(permission.key)} disabled={!holds(permission.key)} onChange={(isOn) => allow([permission.key], isOn)} />
                </li>
              ))}
            </ul>
          </fieldset>
        );
      })}
    </SheetForm>
  );
}
