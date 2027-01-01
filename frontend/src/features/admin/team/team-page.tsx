'use client';

import { Plus } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PageTitle } from '../ui/page-title';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { MemberSheet } from './member-sheet';
import { Members } from './members';
import { RoleSheet } from './role-sheet';
import { Roles } from './roles';

export function TeamPage() {
  const { values, change } = useFilters('tab');
  const isRoles = values.tab === 'roles';
  const [isAdding, setIsAdding] = useState(false);
  const stop = () => setIsAdding(false);

  return (
    <>
      <PageTitle title="المستخدمون">
        <Button onClick={() => setIsAdding(true)}>
          <Plus size={19} weight="bold" />
          {isRoles ? 'أضف دورًا' : 'أضف مستخدمًا'}
        </Button>
      </PageTitle>
      <Segments label="أي قائمة" value={values.tab} onChange={(tab) => change({ tab })} options={[{ value: '', label: 'الفريق' }, { value: 'roles', label: 'الأدوار والصلاحيات' }]} className="mb-4 w-fit" />
      {isRoles ? <Roles /> : <Members />}
      <MemberSheet isOpen={isAdding && !isRoles} member={null} onClose={stop} />
      <RoleSheet isOpen={isAdding && isRoles} edited={null} onClose={stop} />
    </>
  );
}
