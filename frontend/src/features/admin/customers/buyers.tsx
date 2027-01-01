'use client';

import { WhatsappLogo } from '@phosphor-icons/react/ssr';
import { ago, number, ORDERS, plural } from '@/lib/format';
import { whatsappLink } from '@/lib/whatsapp';
import { useRead } from '../data';
import { useFormats, useSession } from '../session';
import type { CustomerRow, Page } from '../types';
import { FilterBar } from '../ui/filter-bar';
import { Loaded, Nothing } from '../ui/loaded';
import { Segments } from '../ui/segments';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';

/** Everyone who ever ordered, known by phone number. Opens into that person's orders. */
export function Buyers() {
  const { general } = useSession();
  const { money } = useFormats();
  const now = useNow();
  const { values, page, change, goTo } = useFilters('q', 'sort');
  const customers = useRead<Page<CustomerRow>>('/customers', { ...values, page });

  const columns: Column<CustomerRow>[] = [
    {
      head: 'العميل',
      onPhone: 'main',
      cell: ({ name, phone }) => (
        <>
          <span className="block text-base font-semibold">{name}</span>
          <bdi dir="ltr" className="text-sm text-ink-2 tabular-nums">+{phone}</bdi>
        </>
      ),
    },
    { head: 'المنطقة', onPhone: 'hidden', cell: ({ zoneName }) => zoneName ?? <span className="text-ink-3">لم يطلب توصيلًا</span> },
    {
      head: 'الطلبات',
      onPhone: 'main',
      cell: ({ orderCount, completedCount }) => (
        <span className="whitespace-nowrap">
          {plural(orderCount, ORDERS)}
          {completedCount < orderCount && <span className="text-ink-2">، اكتمل {number(completedCount)}</span>}
        </span>
      ),
    },
    { head: 'دفع', onPhone: 'side', isNumber: true, cell: ({ spent }) => <span className="font-semibold whitespace-nowrap">{money(spent)}</span> },
    { head: 'آخر طلب', onPhone: 'main', cell: ({ lastOrderAt }) => <span className="whitespace-nowrap text-ink-2">{ago(lastOrderAt, now)}</span> },
    {
      head: 'واتساب',
      onPhone: 'side',
      isActive: true,
      className: 'md:w-20',
      cell: ({ name, phone }) => (
        <a href={whatsappLink(phone, `مرحبًا ${name}، معك مطعم ${general.name}.`)} target="_blank" rel="noopener" aria-label={`كلّم ${name} في الواتساب`} className="-my-1.5 grid size-10 place-items-center rounded-full text-support-text transition hover:bg-support-soft">
          <WhatsappLogo size={23} weight="fill" />
        </a>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap gap-x-4 [&>:first-child]:flex-1 [&>:first-child]:basis-64">
        <FilterBar search={{ label: 'اسم العميل أو رقمه', value: values.q, onChange: (q) => change({ q }) }} />
        <Segments label="الترتيب" value={values.sort} onChange={(sort) => change({ sort })} options={[{ value: '', label: 'الأحدث' }, { value: 'orders', label: 'الأكثر طلبًا' }, { value: 'spent', label: 'الأعلى شراءً' }]} className="mb-5" />
      </div>
      <div className="panel overflow-hidden">
        <Loaded query={customers}>
          {(found) =>
            found.total === 0 ? (
              <Nothing title={values.q ? 'لا عميل بهذا الاسم أو الرقم' : 'لم يطلب أحد بعد'}>{!values.q && <p>لا يحتاج الزبون إلى حساب. يُعرف هنا برقم جواله من أول طلب.</p>}</Nothing>
            ) : (
              <>
                <Table label="من طلبوا" columns={columns} rows={found.rows} keyOf={({ phone }) => phone} hrefOf={({ phone }) => `/admin/orders?view=history&q=${phone}`} isStale={customers.isPlaceholderData} />
                <Pager page={found} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
    </>
  );
}
