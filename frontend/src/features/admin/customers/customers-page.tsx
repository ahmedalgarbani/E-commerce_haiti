'use client';

import { PageTitle } from '../ui/page-title';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { Accounts } from './accounts';
import { Buyers } from './buyers';

/** People who ordered need no account, so they and the accounts opened for reviews are two lists. */
export function CustomersPage() {
  const { values, change } = useFilters('tab', 'q', 'sort');
  return (
    <>
      <PageTitle title="العملاء" />
      <Segments label="أي قائمة" value={values.tab} onChange={(tab) => change({ tab, q: '', sort: '' })} options={[{ value: '', label: 'من طلبوا' }, { value: 'accounts', label: 'حسابات التقييم' }]} className="mb-4 w-fit" />
      {values.tab === 'accounts' ? <Accounts /> : <Buyers />}
    </>
  );
}
