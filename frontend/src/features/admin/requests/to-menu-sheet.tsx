'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { useRead, useSend } from '../data';
import type { AdminCategory, AdminProduct, CustomRequest } from '../types';

/** Turns a request worth repeating into a dish on the menu, hidden until staff finish it. */
export function ToMenuSheet({ request, onClose }: { request: CustomRequest | null; onClose: () => void }) {
  return (
    <Sheet isOpen={request !== null} onClose={onClose} title="أضفه إلى القائمة" className="md:w-[27rem]!">
      {request && <ToMenuForm key={request.id} request={request} />}
    </Sheet>
  );
}

function ToMenuForm({ request }: { request: CustomRequest }) {
  const router = useRouter();
  const categories = useRead<AdminCategory[]>('/categories');
  const [categoryId, setCategoryId] = useState('');
  const add = useSend(() => api<AdminProduct>(`/admin/custom-requests/${request.id}/menu-item`, { method: 'POST', body: { categoryId } }), {
    done: 'أُضيف مخفيًا. أكمل بياناته ثم أظهره',
    onDone: ({ id }) => router.push(`/admin/products/${id}`),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate();
  };
  return (
    <form onSubmit={submit} className="grid gap-5 px-5 pb-6">
      <p className="text-ink-2">ننقل «{request.name}» بمكوناته وسعره إلى صنف جديد مخفي، فتراجعه قبل أن يراه الزبائن.</p>
      <SelectField label="القسم" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>
        <option value="" disabled>اختر القسم</option>
        {categories.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </SelectField>
      <Button type="submit" disabled={!categoryId || add.isPending}>أضفه وأكمل بياناته</Button>
    </form>
  );
}
