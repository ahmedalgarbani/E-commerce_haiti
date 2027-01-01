import { describe, expect, it } from 'vitest';
import { composeOrderMessage, customerWhatsappLink, orderWhatsappLink, type CustomerMessage, type OrderMessage } from './whatsapp-message.js';

const order: OrderMessage = {
  restaurant: 'قمرية',
  orderNumber: '1001',
  customerName: 'أحمد',
  customerPhone: '967771234567',
  type: 'delivery',
  zoneName: 'حدة',
  addressDetails: 'شارع الخمسين',
  landmark: 'جوار الجامع',
  location: { latitude: 15.3, longitude: 44.2 },
  tableNumber: null,
  scheduledFor: null,
  note: '',
  items: [
    { name: 'سلتة', quantity: 2, unitPrice: 3000, options: [{ group: 'الحجم', choice: 'كبير', priceDelta: 0 }], custom: null, note: 'بدون حلبة' },
    { name: 'كبسة ربيان', quantity: 1, unitPrice: null, options: [], custom: { ingredients: ['ربيان', 'أرز'], details: 'حار قليلًا', servings: 4, budget: 12000, image: null }, note: '' },
  ],
  subtotal: 6000,
  discount: 600,
  offerTitles: ['خصم الافتتاح'],
  deliveryFee: 1000,
  total: 6400,
  hasUnpricedItems: true,
  currency: { code: 'YER', symbol: 'ر.ي', decimals: 0 },
  intro: '',
  paymentNote: 'الدفع نتفق عليه هنا',
  trackingUrl: 'https://example.com/order/abc',
};

describe('order message', () => {
  it('carries everything the kitchen and the driver need', () => {
    const message = composeOrderMessage(order);
    for (const part of ['1001', 'أحمد', '+967771234567', 'حدة', 'جوار الجامع', '15.3,44.2', 'الحجم: كبير', 'بدون حلبة', 'ربيان، أرز', 'حار قليلًا', '12,000 ر.ي', 'خصم الافتتاح', '*الإجمالي: 6,400 ر.ي*', 'https://example.com/order/abc']) {
      expect(message).toContain(part);
    }
  });

  it('lists prices that add up to the sum, and takes the discount off after it', () => {
    const message = composeOrderMessage(order);
    expect(message).toContain('2 × سلتة: 6,000 ر.ي');
    expect(message).toContain('المجموع: 6,000 ر.ي\nالخصم: 600 ر.ي (خصم الافتتاح)');
  });

  it('says that an unpriced dish is not in the total', () => {
    expect(composeOrderMessage(order)).toContain('السعر يُحدد هنا');
    expect(composeOrderMessage({ ...order, hasUnpricedItems: false })).not.toContain('لا يشمل الصنف الخاص');
  });

  it('shortens a huge order but always keeps the tracking link', () => {
    const items = Array.from({ length: 60 }, () => ({ ...order.items[0]!, note: 'ملاحظة طويلة جدًا على هذا الصنف تحديدًا' }));
    const link = orderWhatsappLink('967700000000', { ...order, items });
    expect(link.length).toBeLessThanOrEqual(6000);
    expect(decodeURIComponent(link)).toContain(order.trackingUrl);
  });
});

describe('message to the customer', () => {
  const message: CustomerMessage = {
    restaurant: 'قمرية', orderNumber: 1001, customerName: 'أحمد', customerPhone: '967771234567', status: 'pending', total: 6400,
    hasUnpricedItems: false, currency: order.currency, trackingUrl: order.trackingUrl,
  };
  const textOf = (patch: Partial<CustomerMessage>) => decodeURIComponent(customerWhatsappLink({ ...message, ...patch }));

  it('tells the total and links to the whole order', () => {
    for (const part of ['wa.me/967771234567', 'أحمد', '1001', 'الإجمالي: 6,400 ر.ي', order.trackingUrl]) expect(textOf({})).toContain(part);
  });

  it('never names a total that is not final or no longer matters', () => {
    expect(textOf({ hasUnpricedItems: true })).not.toContain('الإجمالي');
    expect(textOf({ status: 'cancelled' })).not.toContain('الإجمالي');
  });
});
