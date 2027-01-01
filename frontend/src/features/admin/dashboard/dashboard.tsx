'use client';

import { ArrowLeft, PlusMinus, WarningOctagon } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { ButtonLink, IconButton } from '@/components/ui/button';
import { ORDER_TYPES } from '@/features/checkout/order-types';
import { ago, number, ORDERS, plural, wallClock, WEEKDAYS } from '@/lib/format';
import { weekdayOf } from '@/lib/zoned-time';
import { cx } from '@/lib/cx';
import { ChartCard } from '../charts/chart-card';
import { Columns, type Column } from '../charts/columns';
import { RankedBars } from '../charts/ranked-bars';
import { inWeeks } from '../charts/scale';
import { SplitBar, type Part } from '../charts/split-bar';
import { useRead } from '../data';
import { StockSheet } from '../movements/stock-sheet';
import { StatusBadge } from '../orders/status';
import { useCan, useFormats, useSession } from '../session';
import type { Overview } from '../types';
import { Loaded } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { Segments } from '../ui/segments';
import { useFilters } from '../ui/use-filters';
import { useNow } from '../ui/use-now';
import { Change, Figure } from './figures';
import { WaitingHouse } from './waiting-house';

const RANGES = [
  { value: '7', label: '7 أيام' },
  { value: '30', label: '30 يومًا' },
  { value: '90', label: '90 يومًا' },
];
const USUAL = '30';
/** Longer ranges are drawn by the week. */
const DAILY_UP_TO = 31;

/** «يا أحمد» reads well, «يا المدير» does not, so an account named after a job is greeted without it. */
const callBy = (name: string) => (name.startsWith('ال') ? '' : ` يا ${name.split(' ')[0]}`);

/** `now` comes from the server, so both sides greet the same way. */
export function Dashboard({ now }: { now: string }) {
  const { me } = useSession();
  const formats = useFormats();
  const { values, change } = useFilters('days');
  const days = RANGES.some(({ value }) => value === values.days) ? values.days : USUAL;
  const overview = useRead<Overview>('/dashboard', { days }, { refetchInterval: 60_000 });
  const isMorning = Number(new Intl.DateTimeFormat('en-US', { timeZone: formats.timeZone, hour: 'numeric', hourCycle: 'h23' }).format(new Date(now))) < 12;

  return (
    <>
      <PageTitle title={`${isMorning ? 'صباح الخير' : 'مساء الخير'}${callBy(me.name)}`} note={formats.longDate(now)} />
      <Loaded query={overview} skeleton={<DashboardSkeleton />}>
        {(data) => (
          <div className="grid grid-cols-1 gap-5">
            {data.isWhatsappMissing && <MissingWhatsapp />}
            <WaitingHouse waiting={data.waiting} />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl">كيف يمشي الشغل</h2>
              <Segments label="الفترة" value={days} options={RANGES} onChange={(value) => change({ days: value === USUAL ? '' : value })} />
            </div>
            <div className={cx('grid grid-cols-1 gap-5 transition-opacity xl:grid-cols-12', overview.isPlaceholderData && 'opacity-55')}>
              <Performance data={data} />
              <div className="grid grid-cols-1 gap-5 md:max-xl:grid-cols-2 xl:col-span-4 xl:grid-rows-[auto_1fr]">
                <Outcomes data={data} />
                <Types data={data} />
              </div>
              <PeakHours data={data} />
              <TopItems data={data} />
            </div>
            <div className="mt-3 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
              <LatestOrders data={data} />
              <LowStock data={data} />
            </div>
          </div>
        )}
      </Loaded>
    </>
  );
}

function MissingWhatsapp() {
  const mayFix = useCan('settings.manage');
  return (
    <section role="alert" className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[1.25rem] bg-bad-soft px-5 py-4">
      <WarningOctagon size={30} weight="fill" className="shrink-0 text-bad" />
      <div className="min-w-52 flex-1">
        <h2 className="text-lg">رقم الواتساب غير محدد</h2>
        <p className="text-[0.9375rem] text-ink-2">العميل يسجّل طلبه ولا يجد من يرسل له الرسالة.</p>
      </div>
      {mayFix && <ButtonLink href="/admin/settings/contact" size="sm">أضف الرقم</ButtonLink>}
    </section>
  );
}

type Measure = 'revenue' | 'registered';

function Performance({ data: { current, previous, daily, range } }: { data: Overview }) {
  const { money, longDate, date } = useFormats();
  const [measure, setMeasure] = useState<Measure>('revenue');
  const isWeekly = range.days > DAILY_UP_TO;
  const nameOf = (day: string) => `${longDate(`${day}T12:00:00Z`)}${day === range.to ? '، لم ينته بعد' : ''}`;
  const tickOf = (day: string) => (range.days <= 7 ? WEEKDAYS[weekdayOf(day)]! : `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`);
  const spans = isWeekly
    ? inWeeks(daily).map((week) => ({ ...week, key: week.from, tick: tickOf(week.from), name: `من ${date(`${week.from}T12:00:00Z`)} إلى ${date(`${week.to}T12:00:00Z`)}` }))
    : daily.map((day) => ({ ...day, key: day.day, tick: tickOf(day.day), name: nameOf(day.day) }));
  const columns: Column[] = spans.map((span) => ({
    key: span.key,
    tick: span.tick,
    name: span.name,
    value: span[measure],
    detail: measure === 'revenue' ? `من ${plural(span.completed, ORDERS)}` : `اكتمل منها ${number(span.completed)}`,
  }));
  const average = (figures: Overview['current']) => (figures.completed > 0 ? Math.round(figures.revenue / figures.completed) : 0);

  return (
    <section aria-label="المبيعات" className="panel flex min-w-0 flex-col p-5 md:p-7 xl:col-span-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div>
          <p className="text-ink-2">مبيعات الطلبات المكتملة</p>
          <p className="mb-1.5 text-[clamp(2rem,10.5vw,3rem)] leading-tight font-semibold md:text-[3.5rem]">{money(current.revenue)}</p>
          <Change current={current.revenue} previous={previous.revenue} days={range.days} />
        </div>
        <dl className="flex flex-wrap gap-x-7 gap-y-4">
          <Figure label="طلبات سُجلت" value={number(current.registered)}>
            <Change current={current.registered} previous={previous.registered} days={range.days} isShort />
          </Figure>
          <Figure label="متوسط الطلب" value={money(average(current))}>
            <Change current={average(current)} previous={average(previous)} days={range.days} isShort />
          </Figure>
        </dl>
      </div>
      <ChartCard
        title={isWeekly ? 'أسبوعًا بأسبوع' : 'يومًا بيوم'}
        className="flex-1 bg-transparent p-0!"
        actions={
          <Segments
            label="ما يعرضه الرسم"
            value={measure}
            onChange={setMeasure}
            options={[{ value: 'revenue', label: 'المبيعات' }, { value: 'registered', label: 'عدد الطلبات' }]}
            className="[&_button]:min-h-9 [&_button]:px-3 [&_button]:text-sm"
          />
        }
        table={{
          head: [isWeekly ? 'الأسبوع' : 'اليوم', 'المبيعات', 'سُجلت', 'اكتملت', 'ضاعت'],
          rows: spans.toReversed().map((span) => [span.name, money(span.revenue), span.registered, span.completed, span.lost]),
        }}
      >
        <Columns
          label={measure === 'revenue' ? 'المبيعات' : 'عدد الطلبات'}
          columns={columns}
          format={measure === 'revenue' ? money : (value) => plural(value, ORDERS)}
          className="h-60"
        />
      </ChartCard>
    </section>
  );
}

function Outcomes({ data: { current, previous, range } }: { data: Overview }) {
  const { money } = useFormats();
  const ended = current.completed + current.lost;
  const parts: Part[] = [
    { name: 'اكتمل', value: current.completed, fill: 'var(--chart-won)', ink: 'var(--on-chart-won)', detail: money(current.revenue) },
    { name: 'قيد التنفيذ', value: current.agreed - current.completed, fill: 'var(--chart-active)', ink: 'var(--on-chart-active)' },
    { name: 'بانتظار التأكيد', value: current.registered - current.agreed - current.lost, fill: 'var(--chart-waiting)', ink: 'var(--on-chart-waiting)' },
    { name: 'ضاع', value: current.lost, fill: 'var(--chart-lost)', ink: 'var(--on-chart-lost)', detail: money(current.lostValue) },
  ];
  return (
    <ChartCard
      title={ended > 0 ? `من كل 10 طلبات يكتمل ${number((current.completed / ended) * 10, 0)}` : 'مصير الطلبات'}
      note={current.lost > 0 ? `طلبات لم تكتمل قيمتها ${money(current.lostValue)}` : 'لم يضع أي طلب'}
      table={{ head: ['الحالة', 'الطلبات'], rows: current.registered > 0 ? parts.map(({ name, value }) => [name, value]) : [] }}
    >
      <SplitBar label="مصير الطلبات المسجلة" parts={parts} />
      <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-ink-2">
        قيمة ما ضاع <Change current={current.lostValue} previous={previous.lostValue} days={range.days} isLessBetter />
      </div>
    </ChartCard>
  );
}

function Types({ data: { types } }: { data: Overview }) {
  const rows = types.map(({ type, total }) => ({ name: ORDER_TYPES[type].label, value: total }));
  return (
    <ChartCard title="كيف يستلمون طلباتهم" table={{ head: ['الطريقة', 'الطلبات'], rows: rows.map(({ name, value }) => [name, value]) }}>
      <RankedBars rows={rows} />
    </ChartCard>
  );
}

const hourName = (hour: number) => wallClock(`${hour % 24}:00`);

function PeakHours({ data: { hours } }: { data: Overview }) {
  const total = hours.reduce((sum, hour) => sum + hour.total, 0);
  const peak = hours.reduce((best, hour) => (hour.total > best.total ? hour : best));
  const columns: Column[] = hours.map(({ hour, total: value }) => ({ key: String(hour), value, tick: hourName(hour), name: `من ${hourName(hour)} إلى ${hourName(hour + 1)}` }));
  return (
    <ChartCard
      title={total > 0 ? `الذروة بين ${hourName(peak.hour)} و${hourName(peak.hour + 1)}` : 'ساعات الطلب'}
      note="الطلبات حسب ساعة تسجيلها"
      className="xl:col-span-6"
      table={{ head: ['الساعة', 'الطلبات'], rows: total > 0 ? columns.map(({ name, value }) => [name, value]) : [] }}
    >
      <Columns label="الطلبات حسب الساعة" columns={columns} format={(value) => plural(value, ORDERS)} ticks={8} className="h-52" />
    </ChartCard>
  );
}

function TopItems({ data: { topItems } }: { data: Overview }) {
  const { money } = useFormats();
  return (
    <ChartCard
      title={topItems[0] ? `${topItems[0].name} في المقدمة` : 'الأكثر طلبًا'}
      note="كم مرة طُلب كل صنف في الطلبات المؤكدة"
      className="xl:col-span-6"
      table={{ head: ['الصنف', 'الكمية', 'المبيعات'], rows: topItems.map(({ name, quantity, revenue }) => [name, quantity, money(revenue)]) }}
    >
      <RankedBars rows={topItems.map(({ name, quantity, revenue }) => ({ name, value: quantity, detail: `مبيعاته ${money(revenue)}` }))} />
    </ChartCard>
  );
}

function LatestOrders({ data: { latest } }: { data: Overview }) {
  const { money } = useFormats();
  const now = useNow();
  const seesOrders = useCan('orders.view');
  if (!seesOrders) return null;
  return (
    <section aria-label="آخر الطلبات" className="panel overflow-hidden xl:col-span-8">
      <div className="flex items-center justify-between px-5 pt-4 pb-3 md:px-6">
        <h2 className="text-xl">آخر الطلبات</h2>
        <Link href="/admin/orders" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-tone-text hover:underline">
          كل الطلبات
          <ArrowLeft size={16} weight="bold" />
        </Link>
      </div>
      {latest.length === 0 && <p className="px-6 pt-4 pb-10 text-center text-ink-2">لم يصل أي طلب بعد</p>}
      <ul>
        {latest.map((order) => (
          <li key={order.id} className="border-t border-line">
            <Link href={`/admin/orders/${order.id}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-3 transition hover:bg-sunken/60 md:grid-cols-[3.5rem_minmax(0,1fr)_10rem_8rem] md:px-6">
              <span className="font-semibold tabular-nums">{order.number}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{order.customerName}</span>
                <span className="block text-sm text-ink-2">{ORDER_TYPES[order.type].label}، {ago(order.createdAt, now)}</span>
              </span>
              <span className="max-md:col-start-3 max-md:row-start-1 max-md:justify-self-end"><StatusBadge status={order.status} /></span>
              <span className="text-end font-semibold tabular-nums max-md:col-span-2 max-md:col-start-2 max-md:text-sm">{order.hasUnpricedItems && order.total === 0 ? 'ينتظر السعر' : money(order.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LowStock({ data: { lowStock } }: { data: Overview }) {
  const mayOpen = useCan('catalog.manage');
  const mayCount = useCan('stock.manage');
  const [counted, setCounted] = useState<Overview['lowStock'][number] | null>(null);
  return (
    <section aria-label="أصناف قاربت النفاد" className="panel p-5 md:p-6 xl:col-span-4">
      <h2 className="text-xl">{lowStock.length > 0 ? 'قاربت تخلص' : 'الكميات كافية'}</h2>
      {lowStock.length === 0 && <p className="mt-1 text-ink-2">لا يوجد صنف وصل إلى حد التنبيه.</p>}
      <ul className="mt-3 grid">
        {lowStock.map(({ id, name, stockQty, lowStockAt }) => (
          <li key={id} className="flex items-center gap-3 border-t border-line py-3 first:border-0">
            <span className="min-w-0 flex-1">
              {mayOpen ? <Link href={`/admin/products/${id}`} className="block truncate font-medium hover:underline">{name}</Link> : <span className="block truncate font-medium">{name}</span>}
              <span className="text-sm text-ink-2">حد التنبيه {number(lowStockAt)}</span>
            </span>
            <span className={cx('shrink-0 text-lg font-semibold tabular-nums', stockQty <= 0 ? 'text-bad' : 'text-warn')}>{stockQty <= 0 ? 'خلص' : `باقي ${number(stockQty)}`}</span>
            {mayCount && (
              <IconButton aria-label={`سجّل كمية ${name}`} title="سجّل كمية" onClick={() => setCounted({ id, name, stockQty, lowStockAt })} className="-me-2.5 text-ink-2">
                <PlusMinus size={20} />
              </IconButton>
            )}
          </li>
        ))}
      </ul>
      <StockSheet isOpen={counted !== null} product={counted} onClose={() => setCounted(null)} />
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5">
      <span className="sr-only">نحمّل الأرقام</span>
      <div className="skeleton h-64 rounded-[1.25rem]" />
      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <div className="skeleton h-[28rem] rounded-[1.25rem] xl:col-span-8" />
        <div className="skeleton h-[28rem] rounded-[1.25rem] xl:col-span-4" />
      </div>
    </div>
  );
}
