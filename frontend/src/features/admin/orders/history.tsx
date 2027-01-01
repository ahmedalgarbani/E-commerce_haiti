'use client';

import { ORDER_TYPES } from '@/features/checkout/order-types';
import type { OrderStatus, OrderType } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import { useRead } from '../data';
import { useFormats } from '../session';
import type { OrderRow, Page } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { DayRange, FilterSelect } from '../ui/filter-select';
import { Loaded, Nothing } from '../ui/loaded';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { PaymentBadge, PAYMENT } from './payment';
import { STATUS, StatusBadge } from './status';

/** Every order there ever was, to search and filter. */
export function History() {
  const { money, moment } = useFormats();
  const { values, page, isFiltered, change, goTo } = useFilters('q', 'status', 'type', 'payment', 'from', 'to');
  const orders = useRead<Page<OrderRow>>('/orders', { ...values, page });
  const counts = useRead<Record<OrderStatus, number>>('/orders/counts');

  const columns: Column<OrderRow>[] = [
    { head: 'الرقم', onPhone: 'main', isNumber: true, cell: (order) => <span className="text-lg font-semibold">{order.number}</span> },
    {
      head: 'العميل',
      onPhone: 'main',
      cell: (order) => (
        <>
          <span className="block font-medium">{order.customerName}</span>
          <span className="block text-sm text-ink-2" dir="ltr" style={{ textAlign: 'right' }}>{order.customerPhone}</span>
        </>
      ),
    },
    {
      head: 'الأصناف',
      onPhone: 'main',
      className: 'max-w-72 max-md:max-w-none',
      cell: (order) => <span className="line-clamp-2 text-ink-2">{order.items.map(({ name, quantity }) => (quantity > 1 ? `${quantity}× ${name}` : name)).join('، ')}</span>,
    },
    { head: 'الاستلام', onPhone: 'hidden', cell: (order) => ORDER_TYPES[order.type].label },
    { head: 'الحالة', onPhone: 'side', cell: (order) => <StatusBadge status={order.status} /> },
    { head: 'الدفع', onPhone: 'side', cell: (order) => <span className={cx(order.paymentStatus === 'unpaid' && 'max-md:hidden')}><PaymentBadge status={order.paymentStatus} /></span> },
    { head: 'المبلغ', onPhone: 'side', isNumber: true, cell: (order) => <span className="font-semibold whitespace-nowrap">{order.hasUnpricedItems ? 'ينتظر السعر' : money(order.total)}</span> },
    { head: 'الوقت', onPhone: 'main', cell: (order) => <span className="text-sm whitespace-nowrap text-ink-2">{moment(order.createdAt)}</span> },
  ];

  return (
    <>
      <FilterBar
        search={{ label: 'اسم العميل أو رقمه أو رقم الطلب', value: values.q, onChange: (q) => change({ q }) }}
        active={[values.status, values.type, values.payment, values.from || values.to].filter(Boolean).length}
      >
        <FilterSelect label="كل الحالات" value={values.status} onChange={(status) => change({ status })}>
          {(Object.keys(STATUS) as OrderStatus[]).map((status) => (
            <option key={status} value={status}>{STATUS[status].label}{counts.data ? ` (${number(counts.data[status])})` : ''}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="كل طرق الاستلام" value={values.type} onChange={(type) => change({ type })}>
          {(Object.keys(ORDER_TYPES) as OrderType[]).map((type) => <option key={type} value={type}>{ORDER_TYPES[type].label}</option>)}
        </FilterSelect>
        <FilterSelect label="الدفع" value={values.payment} onChange={(payment) => change({ payment })}>
          {Object.entries(PAYMENT).map(([status, { label }]) => <option key={status} value={status}>{label}</option>)}
        </FilterSelect>
        <DayRange from={values.from} to={values.to} onChange={change} />
      </FilterBar>
      <div className="panel overflow-hidden">
        <Loaded query={orders}>
          {(data) =>
            data.total === 0 ? (
              <Nothing title={isFiltered ? 'لا يوجد طلب بهذه المواصفات' : 'لم يصل أي طلب بعد'}>
                {isFiltered && <button type="button" onClick={() => change({ q: '', status: '', type: '', payment: '', from: '', to: '' })} className="link min-h-11 font-semibold text-ink">امسح التصفية</button>}
              </Nothing>
            ) : (
              <>
                <Table label="سجل الطلبات" columns={columns} rows={data.rows} keyOf={(order) => order.id} hrefOf={(order) => `/admin/orders/${order.id}`} isStale={orders.isPlaceholderData} />
                <Pager page={data} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
    </>
  );
}
