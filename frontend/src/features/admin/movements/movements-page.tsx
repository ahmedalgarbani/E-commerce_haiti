'use client';

import { ListPlus } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCan } from '../session';
import { PageTitle } from '../ui/page-title';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { ActivityMovements } from './activity-movements';
import { OrderMovements } from './order-movements';
import { ProductMovements } from './product-movements';
import { StockSheet } from './stock-sheet';

const TABS = [
  { value: '', label: 'الأصناف' },
  { value: 'orders', label: 'الطلبات' },
  { value: 'activity', label: 'عمل الفريق' },
];

/** What changed, when and by whom. Nothing here can be edited, so the tables can be trusted. */
export function MovementsPage() {
  const { values, change } = useFilters('tab', 'q', 'type', 'from', 'to', 'productId');
  const maySeeAll = useCan('movements.view');
  const mayCount = useCan('stock.manage');
  const [isCounting, setIsCounting] = useState(false);
  const tab = maySeeAll ? values.tab : '';

  return (
    <>
      <PageTitle title="جداول الحركة" note="كل ما تغيّر في صنف أو طلب: ماذا، ومتى، ومن.">
        {mayCount && tab === '' && (
          <Button onClick={() => setIsCounting(true)}>
            <ListPlus size={20} weight="bold" />
            سجّل حركة كمية
          </Button>
        )}
      </PageTitle>
      {maySeeAll && (
        // Each table has filters of its own, so none of them is carried over to the next one.
        <Segments label="أي جدول" value={tab} onChange={(next) => change({ tab: next, q: '', type: '', from: '', to: '', productId: '' })} options={TABS} className="mb-4 w-fit" />
      )}
      {tab === 'orders' ? <OrderMovements /> : tab === 'activity' ? <ActivityMovements /> : <ProductMovements />}
      <StockSheet isOpen={isCounting} onClose={() => setIsCounting(false)} />
    </>
  );
}
