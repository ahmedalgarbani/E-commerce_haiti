'use client';

import { ArrowLeft } from '@phosphor-icons/react/ssr';
import { dayName } from '@/lib/format';
import { useRead } from '../data';
import { StatusBadge } from '../orders/status';
import { signOf } from '../orders/timeline';
import { useFormats, useSession } from '../session';
import type { OrderMovement, OrderMovementRow, Page } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { DayRange, FilterSelect } from '../ui/filter-select';
import { Loaded, Nothing } from '../ui/loaded';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';
import { ORDER_MOVES } from './movement-kinds';

/** Every step of every order, in the order it happened. */
export function OrderMovements() {
  const { timeZone } = useSession().general;
  const { clock } = useFormats();
  const now = useNow();
  const { values, page, isFiltered, change, goTo } = useFilters('q', 'type', 'from', 'to');
  const movements = useRead<Page<OrderMovementRow>>('/movements/orders', { ...values, page });

  const columns: Column<OrderMovementRow>[] = [
    {
      head: 'الطلب',
      onPhone: 'main',
      cell: ({ orderNumber, customerName }) => (
        <>
          <span className="text-lg font-semibold tabular-nums">{orderNumber}</span>
          <span className="ms-2.5 text-ink-2">{customerName}</span>
        </>
      ),
    },
    { head: 'الحركة', onPhone: 'main', cell: (movement) => <Move movement={movement} /> },
    { head: 'التفاصيل', onPhone: 'main', cell: ({ type, summary, note }) => <>{(type === 'payment' || type === 'pricing') && <span className="block">{summary}</span>}{note && <span className="block text-ink-2">{note}</span>}</> },
    { head: 'بواسطة', onPhone: 'main', cell: ({ actorName }) => <span className="text-ink-2">{actorName}</span> },
    { head: 'الساعة', onPhone: 'side', cell: ({ createdAt }) => <span className="whitespace-nowrap text-ink-2">{clock(createdAt)}</span> },
  ];

  return (
    <>
      <FilterBar
        search={{ label: 'رقم الطلب أو اسم العميل أو من حرّكه', value: values.q, onChange: (q) => change({ q }) }}
        active={[values.type, values.from || values.to].filter(Boolean).length}
      >
        <FilterSelect label="كل الحركات" value={values.type} onChange={(type) => change({ type })}>
          {(Object.keys(ORDER_MOVES) as OrderMovement['type'][]).map((type) => <option key={type} value={type}>{ORDER_MOVES[type]}</option>)}
        </FilterSelect>
        <DayRange from={values.from} to={values.to} onChange={change} />
      </FilterBar>
      <div className="panel overflow-hidden">
        <Loaded query={movements}>
          {(found) =>
            found.total === 0 ? (
              <Nothing title={isFiltered ? 'لا حركة بهذه المواصفات' : 'لم يصل أي طلب بعد'} />
            ) : (
              <>
                <Table
                  label="حركة الطلبات"
                  columns={columns}
                  rows={found.rows}
                  keyOf={({ id }) => id}
                  hrefOf={({ orderId }) => `/admin/orders/${orderId}`}
                  groupOf={({ createdAt }) => dayName(createdAt, now, timeZone)}
                  isStale={movements.isPlaceholderData}
                />
                <Pager page={found} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
    </>
  );
}

function Move({ movement }: { movement: OrderMovementRow }) {
  const { fromStatus, toStatus } = movement;
  if (fromStatus && toStatus) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <StatusBadge status={fromStatus} />
        <ArrowLeft size={16} weight="bold" aria-label="إلى" className="text-ink-3" />
        <StatusBadge status={toStatus} />
      </span>
    );
  }
  const { icon: Sign, title } = signOf(movement);
  return <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap"><Sign size={19} className="text-ink-2" />{title}</span>;
}
