'use client';

import { dayName } from '@/lib/format';
import { useRead } from '../data';
import { useFormats, useSession } from '../session';
import type { ActivityRow, Page } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { DayRange } from '../ui/filter-select';
import { Loaded, Nothing } from '../ui/loaded';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';

/** What staff changed outside orders and dishes: offers, settings, people. */
export function ActivityMovements() {
  const { timeZone } = useSession().general;
  const { clock } = useFormats();
  const now = useNow();
  const { values, page, isFiltered, change, goTo } = useFilters('q', 'from', 'to');
  const activity = useRead<Page<ActivityRow>>('/movements/activity', { ...values, page });

  const columns: Column<ActivityRow>[] = [
    { head: 'ما حدث', onPhone: 'main', cell: ({ summary }) => <span className="font-medium">{summary}</span> },
    { head: 'القسم', onPhone: 'main', cell: ({ area }) => <span className="text-ink-2">{area}</span> },
    { head: 'بواسطة', onPhone: 'main', cell: ({ actorName }) => <span className="text-ink-2">{actorName}</span> },
    { head: 'الساعة', onPhone: 'side', cell: ({ createdAt }) => <span className="whitespace-nowrap text-ink-2">{clock(createdAt)}</span> },
  ];

  return (
    <>
      <FilterBar search={{ label: 'ابحث في ما حدث أو من فعله', value: values.q, onChange: (q) => change({ q }) }} active={values.from || values.to ? 1 : 0}>
        <DayRange from={values.from} to={values.to} onChange={change} />
      </FilterBar>
      <div className="panel overflow-hidden">
        <Loaded query={activity}>
          {(found) =>
            found.total === 0 ? (
              <Nothing title={isFiltered ? 'لا شيء بهذه المواصفات' : 'لم يغيّر أحد شيئًا بعد'} />
            ) : (
              <>
                <Table label="عمل الفريق" columns={columns} rows={found.rows} keyOf={({ id }) => id} groupOf={({ createdAt }) => dayName(createdAt, now, timeZone)} isStale={activity.isPlaceholderData} />
                <Pager page={found} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
    </>
  );
}
