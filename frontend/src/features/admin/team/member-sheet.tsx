'use client';

import { SelectField, TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { useRead } from '../data';
import { useSession } from '../session';
import type { Member, Role } from '../types';
import { PasswordField } from '../ui/password-field';
import { SheetForm } from '../ui/sheet-form';
import { useForm } from '../ui/use-form';
import { mayHandOut } from './rules';

interface Props {
  isOpen: boolean;
  /** Null adds a new one. */
  member: Member | null;
  onClose: () => void;
}

export function MemberSheet({ isOpen, member, onClose }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={member ? member.name : 'مستخدم جديد'} place="side">
      {isOpen && <MemberForm member={member} onClose={onClose} />}
    </Sheet>
  );
}

function MemberForm({ member, onClose }: Omit<Props, 'isOpen'>) {
  const { me } = useSession();
  const roles = useRead<Role[]>('/roles').data ?? [];
  const form = useForm({
    initial: { name: member?.name ?? '', email: member?.email ?? '', roleId: member?.roleId ?? '', password: '' },
    save: ({ password, ...profile }) =>
      member
        ? api(`/admin/members/${member.id}`, { method: 'PUT', body: { ...profile, isActive: member.isActive, password: password || undefined } })
        : api('/admin/members', { method: 'POST', body: { ...profile, password } }),
    done: member ? 'حُفظ المستخدم' : 'أُضيف المستخدم',
    onSaved: onClose,
  });
  const { values, errors, set, text } = form;
  const isMe = member?.id === me.id;
  const role = roles.find(({ id }) => id === values.roleId);

  return (
    <SheetForm form={form} action={member ? 'احفظ' : 'أضف المستخدم'}>
      <TextField label="الاسم" maxLength={60} autoComplete="off" {...text('name')} />
      <TextField label="البريد" type="email" dir="ltr" autoComplete="off" hint="يدخل به إلى اللوحة" {...text('email')} />
      <SelectField label="الدور" disabled={isMe} hint={isMe ? 'لا يغيّر أحد دوره بنفسه' : role?.description} {...text('roleId')}>
        <option value="" disabled>اختر الدور</option>
        {roles.map((one) => <option key={one.id} value={one.id} disabled={!mayHandOut(one, me)}>{one.name}</option>)}
      </SelectField>
      <PasswordField
        label={member ? 'كلمة مرور جديدة' : 'كلمة المرور'}
        isOptional={member !== null}
        hint={member ? 'اتركها فارغة لتبقى كما هي. تغييرها يُخرجه من كل أجهزته.' : 'أعطها له، ويغيّرها بنفسه بعد الدخول'}
        value={values.password}
        onChange={(password) => set({ password })}
        error={errors.password}
      />
    </SheetForm>
  );
}
