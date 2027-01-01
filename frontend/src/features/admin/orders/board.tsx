'use client';

import { useDeferredValue, useState, ViewTransition } from 'react';
import type { OrderStatus } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import { useRead } from '../data';
import type { OrderRow, Page } from '../types';
import { Loaded, Nothing } from '../ui/loaded';
import { Segments } from '../ui/segments';
import { useNow } from '../ui/use-now';
import { STATUS } from './status';
import { Ticket } from './ticket';
import { inTurn, newestFirst } from './urgency';
import { useOrderMoves } from './use-order-moves';

const COLUMNS = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'] as const satisfies OrderStatus[];
type Column = (typeof COLUMNS)[number];

/** Everything still open, hung on the kitchen's rail by the step it has reached. */
export function Board() {
  const query = useRead<Page<OrderRow>>('/orders', { status: 'open', pageSize: 100 }, { refetchInterval: 20_000 });
  return (
    <Loaded query={query} skeleton={<BoardSkeleton />}>
      {(page) => (page.total === 0 ? <div className="panel"><Nothing title="لا توجد طلبات مفتوحة">يرن الجرس ويظهر الطلب هنا لحظة وصوله.</Nothing></div> : <Rail page={page} />)}
    </Loaded>
  );
}

function Rail({ page }: { page: Page<OrderRow> }) {
  const now = useNow();
  const moves = useOrderMoves();
  // Rendered a moment later as a transition, so a ticket slides to its new place instead of jumping.
  const orders = useDeferredValue(page.rows);
  const columns = COLUMNS.map((status) => ({ status, tickets: orders.filter((order) => order.status === status).toSorted(status === 'pending' ? newestFirst : inTurn(now)) }));
  const [chosen, setChosen] = useState<Column>(() => columns.find(({ tickets }) => tickets.length > 0)?.status ?? 'pending');

  return (
    <>
      <Segments
        label="مرحلة الطلب"
        value={chosen}
        onChange={setChosen}
        options={columns.map(({ status, tickets }) => ({ value: status, label: STATUS[status].label, count: tickets.length }))}
        className="mb-5 md:hidden"
      />
      {page.total > page.rows.length && <p className="mb-4 text-ink-2">نعرض أحدث {number(page.rows.length)} طلب من {number(page.total)}. الباقي في السجل.</p>}
      <div className="md:-mx-8 md:overflow-x-auto md:px-8 md:pb-6">
        <div className="grid items-start gap-x-4 md:min-w-[68rem] md:grid-cols-5">
          {columns.map(({ status, tickets }) => (
            <section key={status} aria-label={STATUS[status].label} className={cx('min-w-0', status !== chosen && 'max-md:hidden')}>
              <h2 className="mb-3 flex items-center gap-2 font-sans text-base font-semibold max-md:sr-only">
                {STATUS[status].label}
                {tickets.length > 0 && <span className="text-ink-2 tabular-nums">{number(tickets.length)}</span>}
              </h2>
              <div className="rail z-1" />
              <ol className="-mt-1 grid gap-4">
                {tickets.map((order) => (
                  <ViewTransition key={order.id} name={`ticket-${order.id}`}>
                    <li><Ticket order={order} now={now} moves={moves} /></li>
                  </ViewTransition>
                ))}
              </ol>
              {tickets.length === 0 && <p className="pt-8 text-center text-sm text-ink-3">لا شيء هنا</p>}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

function BoardSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4 md:grid-cols-5">
      <span className="sr-only">نحمّل الطلبات</span>
      {[2, 1, 2, 1, 1].map((count, column) => (
        <div key={column} className={cx('grid content-start gap-4', column > 0 && 'max-md:hidden')}>
          {Array.from({ length: count }, (_, i) => <span key={i} className="skeleton block h-64" />)}
        </div>
      ))}
    </div>
  );
}
