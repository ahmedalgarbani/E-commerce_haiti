'use client';

import { X } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { cx } from '@/lib/cx';
import { dayName, number } from '@/lib/format';
import { useRead } from '../data';
import { useCan, useFormats, useSession } from '../session';
import type { Page, ProductMovement, ProductMovementType, ProductName } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { DayRange, FilterSelect } from '../ui/filter-select';
import { Loaded, Nothing } from '../ui/loaded';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';
import { PRODUCT_MOVES } from './movement-kinds';

/** Every change to every dish, or the whole story of one of them. */
export function ProductMovements() {
  const { timeZone } = useSession().general;
  const { money, clock } = useFormats();
  const now = useNow();
  const { values, page, isFiltered, change, goTo } = useFilters('q', 'type', 'from', 'to', 'productId');
  const names = useRead<ProductName[]>('/products/names').data ?? [];
  const movements = useRead<Page<ProductMovement>>('/movements/products', { ...values, page });
  const tracked = names.find(({ id }) => id === values.productId);

  const columns: Column<ProductMovement>[] = [
    {
      head: 'الصنف',
      onPhone: 'main',
      isActive: true,
      cell: ({ productId, productName }) =>
        productId && !values.productId ? (
          <button type="button" title="تتبّع هذا الصنف وحده" onClick={() => change({ productId, q: '' })} className="text-start text-base font-semibold underline-offset-4 hover:underline max-md:-my-2 max-md:py-2">{productName}</button>
        ) : (
          <span className="text-base font-semibold">{productName}</span>
        ),
    },
    { head: 'الحركة', onPhone: 'main', cell: ({ type }) => <MoveName type={type} /> },
    {
      head: 'الكمية',
      onPhone: 'side',
      isNumber: true,
      cell: ({ quantity }) => quantity !== 0 && <bdi dir="ltr" className={cx('text-lg font-semibold', quantity > 0 && 'text-good')}>{quantity > 0 ? '+' : '−'}{number(Math.abs(quantity))}</bdi>,
    },
    { head: 'الرصيد بعدها', onPhone: 'side', isNumber: true, cell: ({ balanceAfter }) => balanceAfter !== null && <><span className="text-sm text-ink-2 md:hidden">الرصيد </span>{number(balanceAfter)}</> },
    { head: 'التفاصيل', onPhone: 'main', isActive: true, cell: (movement) => <Details movement={movement} money={money} /> },
    { head: 'بواسطة', onPhone: 'main', cell: ({ actorName, createdAt }) => <span className="text-ink-2">{actorName}<span className="md:hidden">، {clock(createdAt)}</span></span> },
    { head: 'الساعة', onPhone: 'hidden', cell: ({ createdAt }) => <span className="whitespace-nowrap text-ink-2">{clock(createdAt)}</span> },
  ];

  return (
    <>
      <FilterBar
        search={{ label: 'اسم الصنف أو السبب أو من سجّلها', value: values.q, onChange: (q) => change({ q }) }}
        active={[values.productId, values.type, values.from || values.to].filter(Boolean).length}
      >
        <FilterSelect label="كل الأصناف" value={values.productId} onChange={(productId) => change({ productId })}>
          {names.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </FilterSelect>
        <FilterSelect label="كل الحركات" value={values.type} onChange={(type) => change({ type })}>
          {(Object.keys(PRODUCT_MOVES) as ProductMovementType[]).map((type) => <option key={type} value={type}>{PRODUCT_MOVES[type].label}</option>)}
        </FilterSelect>
        <DayRange from={values.from} to={values.to} onChange={change} />
      </FilterBar>
      {tracked && <Tracked product={tracked} onClear={() => change({ productId: '' })} />}
      <div className="panel overflow-hidden">
        <Loaded query={movements}>
          {(found) =>
            found.total === 0 ? (
              <Nothing title={isFiltered ? 'لا حركة بهذه المواصفات' : 'لم يتحرك شيء بعد'} />
            ) : (
              <>
                <Table
                  label="حركة الأصناف"
                  columns={tracked ? columns.slice(1) : columns}
                  rows={found.rows}
                  keyOf={({ id }) => id}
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

function MoveName({ type }: { type: ProductMovementType }) {
  const { label, icon: Sign } = PRODUCT_MOVES[type];
  return <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap"><Sign size={19} className="text-ink-2" />{label}</span>;
}

function Details({ movement: { type, fromValue, toValue, orderId, orderNumber, note }, money }: { movement: ProductMovement; money: (amount: number) => string }) {
  const maySeeOrders = useCan('orders.view');
  const value = (stored: string | null) => (type === 'price' || type === 'created' ? money(Number(stored)) : stored);
  return (
    <span className="flex flex-wrap gap-x-3">
      {type === 'created' && toValue && <span>بسعر {value(toValue)}</span>}
      {type !== 'created' && fromValue && toValue && <span>من {value(fromValue)} إلى {value(toValue)}</span>}
      {orderNumber !== null && (orderId && maySeeOrders ? <Link href={`/admin/orders/${orderId}`} className="link font-medium">طلب {orderNumber}</Link> : <span>طلب {orderNumber}</span>)}
      {note && <span className="text-ink-2">{note}</span>}
    </span>
  );
}

/** Says whose story the table is telling, and how the dish stands now. */
function Tracked({ product, onClear }: { product: ProductName; onClear: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl bg-tone-soft py-3 ps-5 pe-3 text-tone-text">
      <p>
        <span className="font-display text-xl font-semibold">{product.name}</span>
        <span className="ms-3">{product.trackStock ? `الموجود الآن ${number(product.stockQty)}` : 'لا تُعدّ كميته'}</span>
      </p>
      <button type="button" onClick={onClear} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 font-semibold transition hover:bg-raised/60"><X size={17} weight="bold" />كل الأصناف</button>
    </div>
  );
}
