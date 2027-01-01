import { formatMoney, type Currency } from '../../../common/money.js';
import type { ChosenOption, CustomDish } from '../../../database/schema/orders.js';
import { TYPE_LABELS, type OrderStatus, type OrderType } from './order-status.js';

export interface MessageItem {
  name: string;
  quantity: number;
  unitPrice: number | null;
  options: ChosenOption[];
  custom: CustomDish | null;
  note: string;
}

export interface OrderMessage {
  restaurant: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  type: OrderType;
  zoneName: string | null;
  addressDetails: string;
  landmark: string;
  location: { latitude: number; longitude: number } | null;
  tableNumber: string | null;
  scheduledFor: string | null;
  note: string;
  items: MessageItem[];
  subtotal: number;
  discount: number;
  offerTitles: string[];
  deliveryFee: number;
  total: number;
  hasUnpricedItems: boolean;
  currency: Currency;
  intro: string;
  paymentNote: string;
  trackingUrl: string;
}

/** Long links are cut off by some phones and browsers, so very large orders are sent in short form. */
const MAX_LINK_LENGTH = 6000;

export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function orderWhatsappLink(phone: string, order: OrderMessage): string {
  const full = whatsappLink(phone, composeOrderMessage(order, 'full'));
  if (full.length <= MAX_LINK_LENGTH) return full;
  const short = whatsappLink(phone, composeOrderMessage(order, 'short'));
  return short.length <= MAX_LINK_LENGTH ? short : whatsappLink(phone, composeOrderMessage(order, 'minimal'));
}

/**
 * `short` drops options, notes and recipes; `minimal` also drops the list of items.
 * Nothing is lost: the tracking link opens the complete order.
 */
export function composeOrderMessage(order: OrderMessage, detail: 'full' | 'short' | 'minimal' = 'full'): string {
  const money = (amount: number) => formatMoney(amount, order.currency);
  const lines: string[] = [];
  const add = (label: string, value: string | null) => {
    if (value) lines.push(`${label}: ${value}`);
  };

  lines.push(`*طلب جديد رقم ${order.orderNumber}*`);
  if (order.intro) lines.push(order.intro);
  lines.push('');
  add('الاسم', order.customerName);
  add('الهاتف', `+${order.customerPhone}`);
  add('نوع الطلب', TYPE_LABELS[order.type]);
  add('المنطقة', order.zoneName);
  add('العنوان', order.addressDetails);
  add('أقرب معلم', order.landmark);
  if (order.location) {
    add('الموقع', `https://maps.google.com/?q=${order.location.latitude},${order.location.longitude}`);
  }
  add('الطاولة', order.tableNumber);
  add('موعد الطلب', order.scheduledFor);

  lines.push('', '*الأصناف*');
  if (detail === 'minimal') {
    lines.push(`${order.items.length} صنفًا، والتفاصيل كاملة في رابط الطلب`);
  } else {
    for (const item of order.items) lines.push(...describeItem(item, money, detail));
  }
  if (order.note) lines.push('', `*ملاحظات:* ${order.note}`);

  lines.push('');
  if (order.discount > 0 || order.deliveryFee > 0) add('المجموع', money(order.subtotal));
  if (order.discount > 0) {
    const reason = order.offerTitles.length > 0 ? ` (${order.offerTitles.join('، ')})` : '';
    lines.push(`الخصم: ${money(order.discount)}${reason}`);
  }
  if (order.deliveryFee > 0) add('التوصيل', money(order.deliveryFee));
  lines.push(`*الإجمالي: ${money(order.total)}*`);
  if (order.hasUnpricedItems) lines.push('الإجمالي لا يشمل الصنف الخاص، وسعره يُتفق عليه هنا');
  if (order.paymentNote) lines.push(order.paymentNote);

  lines.push('', `متابعة الطلب: ${order.trackingUrl}`);
  return lines.join('\n');
}

/** Prices before any discount, so they add up to the sum written under them. */
function describeItem(item: MessageItem, money: (amount: number) => string, detail: 'full' | 'short'): string[] {
  const price = item.unitPrice === null ? 'السعر يُحدد هنا' : money(item.unitPrice * item.quantity);
  const title = item.custom ? `${item.name} (صنف خاص)` : item.name;
  const lines = [`• ${item.quantity} × ${title}: ${price}`];
  if (detail === 'short') return lines;

  if (item.options.length > 0) {
    lines.push(`   ${item.options.map((option) => `${option.group}: ${option.choice}`).join('، ')}`);
  }
  if (item.custom) {
    const { ingredients, details, servings, budget } = item.custom;
    if (ingredients.length > 0) lines.push(`   المكونات: ${ingredients.join('، ')}`);
    if (details) lines.push(`   التفاصيل: ${details}`);
    lines.push(`   عدد الأشخاص: ${servings}`);
    if (budget !== null) lines.push(`   الميزانية: ${money(budget)}`);
  }
  if (item.note) lines.push(`   ملاحظة: ${item.note}`);
  return lines;
}

/** How staff open a chat with the customer at each step. */
const TO_CUSTOMER: Record<OrderStatus, string> = {
  pending: 'وصلنا طلبك ونريد تأكيده معك.',
  confirmed: 'تم تأكيد طلبك.',
  preparing: 'طلبك الآن قيد التحضير.',
  ready: 'طلبك جاهز.',
  out_for_delivery: 'طلبك في الطريق إليك.',
  completed: 'شكرًا لطلبك، ونتمنى أن يكون أعجبك.',
  cancelled: 'تم إلغاء طلبك.',
  abandoned: 'لاحظنا أن طلبك لم يكتمل، هل ما زلت ترغب به؟',
};

export interface CustomerMessage {
  restaurant: string;
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  total: number;
  hasUnpricedItems: boolean;
  currency: Currency;
  trackingUrl: string;
}

/** The chat staff open: where the order stands, what it comes to after any change, and a link to all of it. */
export function customerWhatsappLink(order: CustomerMessage): string {
  const lines = [`مرحبًا ${order.customerName}، معك مطعم ${order.restaurant}.`, TO_CUSTOMER[order.status], '', `رقم الطلب: ${order.orderNumber}`];
  if (!order.hasUnpricedItems && order.status !== 'cancelled') lines.push(`الإجمالي: ${formatMoney(order.total, order.currency)}`);
  lines.push(`تفاصيل طلبك: ${order.trackingUrl}`);
  return whatsappLink(order.customerPhone, lines.join('\n'));
}
