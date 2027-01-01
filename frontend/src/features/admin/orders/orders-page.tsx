'use client';

import { PageTitle } from '../ui/page-title';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { Board } from './board';
import { History } from './history';

const VIEWS = [
  { value: 'board', label: 'المفتوحة' },
  { value: 'history', label: 'السجل' },
] as const;

export function OrdersPage() {
  const { values, change } = useFilters('view');
  const view = values.view === 'history' ? 'history' : 'board';
  return (
    <>
      <PageTitle title="الطلبات">
        <Segments label="طريقة العرض" value={view} options={[...VIEWS]} onChange={(next) => change({ view: next === 'board' ? '' : next })} />
      </PageTitle>
      {view === 'board' ? <Board /> : <History />}
    </>
  );
}
