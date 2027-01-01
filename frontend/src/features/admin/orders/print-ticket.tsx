'use client';

import { createPortal } from 'react-dom';
import { ORDER_TYPES } from '@/features/checkout/order-types';
import { PEOPLE, plural } from '@/lib/format';
import { useFormats, useSession } from '../session';
import type { OrderDetail } from '../types';
import { PAYMENT } from './payment';

/** What comes out of a receipt printer. Lives outside the panel, which disappears while printing. */
export function PrintTicket({ order }: { order: OrderDetail }) {
  const { general } = useSession();
  const { money, moment } = useFormats();
  const where = [order.zoneName, order.addressDetails, order.landmark, order.tableNumber && `طاولة ${order.tableNumber}`].filter(Boolean).join('، ');
  const rule = <hr style={{ border: 0, borderTop: '1px dashed #000', margin: '3mm 0' }} />;
  return createPortal(
    <div className="print-ticket hidden" aria-hidden="true">
      <p style={{ textAlign: 'center', fontWeight: 700 }}>{general.name}</p>
      <p style={{ textAlign: 'center', fontSize: '22pt', fontWeight: 700, lineHeight: 1.3 }}>{order.number}</p>
      <p style={{ textAlign: 'center' }}>{ORDER_TYPES[order.type].label}، {moment(order.createdAt)}</p>
      {order.scheduledFor && <p style={{ textAlign: 'center', fontWeight: 700 }}>الموعد: {moment(order.scheduledFor)}</p>}
      {rule}
      <p>{order.customerName}، <span dir="ltr">{order.customerPhone}</span></p>
      {where && <p>{where}</p>}
      {rule}
      {order.items.map((item) => (
        <div key={item.id} style={{ marginBottom: '2mm' }}>
          <p style={{ fontSize: '13pt', fontWeight: 700 }}>{item.quantity}× {item.name}</p>
          {item.options.length > 0 && <p>{item.options.map(({ choice }) => choice).join('، ')}</p>}
          {item.custom && <p>{[item.custom.ingredients.join('، '), item.custom.details, `يكفي ${plural(item.custom.servings, PEOPLE)}`].filter(Boolean).join('. ')}</p>}
          {item.note && <p>* {item.note}</p>}
        </div>
      ))}
      {order.note && <p style={{ fontWeight: 700 }}>* {order.note}</p>}
      {rule}
      <p style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13pt', fontWeight: 700 }}>
        <span>الإجمالي</span>
        <span>{order.hasUnpricedItems ? 'لم يحدد' : money(order.total)}</span>
      </p>
      <p>{PAYMENT[order.paymentStatus].label}{order.paymentMethod && `، ${order.paymentMethod}`}{order.paidAmount > 0 && order.total > order.paidAmount && `، باقي ${money(order.total - order.paidAmount)}`}</p>
    </div>,
    document.body,
  );
}
