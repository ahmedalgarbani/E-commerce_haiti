import { z } from 'zod';
import { dateRange, imagePath, instant, optionalText, pageQuery, price, searchTerm, text, textChange, uuid, whole } from '../../common/fields.js';
import { orderStatus, orderType, paymentStatus } from '../../database/schema/orders.js';

const productItem = z.object({
  kind: z.literal('product'),
  productId: uuid,
  quantity: whole('الكمية', 1, 99),
  choiceIds: z.array(uuid).max(60).default([]),
  note: optionalText('ملاحظة الصنف', 200),
});

const customItem = z.object({
  kind: z.literal('custom'),
  title: text('اسم الطبق', 80, 2),
  ingredients: z.array(text('المكوّن', 40)).max(25, '25 مكوّنًا كحد أقصى').default([]),
  details: optionalText('تفاصيل الطبق', 800),
  servings: whole('عدد الأشخاص', 1, 500).default(1),
  budget: price('الميزانية').nullable().default(null),
  image: imagePath.nullable().default(null),
  quantity: whole('الكمية', 1, 99).default(1),
});

const basketItem = z
  .discriminatedUnion('kind', [productItem, customItem])
  .refine((item) => item.kind === 'product' || item.ingredients.length > 0 || item.details.length >= 10, {
    path: ['details'],
    message: 'اكتب المكونات أو صف الطبق حتى نعرف كيف نطبخه',
  });

const basketItems = z.array(basketItem).min(1, 'سفرتك فارغة').max(60, 'عدد الأصناف كبير جدًا، قسّمها على طلبين');
const couponCode = z.string().trim().max(30).nullable().default(null);

export const quoteInput = z.object({
  type: z.enum(orderType.enumValues).default('delivery'),
  zoneId: uuid.nullable().default(null),
  couponCode,
  items: basketItems,
});

export const placeOrderInput = z
  .object({
    requestKey: uuid,
    type: z.enum(orderType.enumValues),
    name: text('الاسم', 60, 2),
    phone: text('رقم الجوال', 25, 6),
    zoneId: uuid.nullable().default(null),
    addressDetails: optionalText('العنوان', 300),
    landmark: optionalText('أقرب معلم', 150),
    location: z
      .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
      .nullable()
      .default(null),
    tableNumber: optionalText('رقم الطاولة', 12),
    scheduledFor: instant.nullable().default(null),
    note: optionalText('الملاحظات', 500),
    couponCode,
    items: basketItems,
  })
  .superRefine((order, context) => {
    if (order.type === 'delivery' && order.addressDetails.length < 4 && !order.location) {
      context.addIssue({ code: 'custom', path: ['addressDetails'], message: 'اكتب العنوان أو شارك موقعك' });
    }
  });

export const orderQuery = z.object({
  ...pageQuery,
  ...dateRange,
  q: searchTerm,
  /** `open` is everything still waiting for someone to act. */
  status: z.enum([...orderStatus.enumValues, 'open']).optional(),
  type: z.enum(orderType.enumValues).optional(),
  payment: z.enum(paymentStatus.enumValues).optional(),
});

export const statusInput = z.object({
  status: z.enum(orderStatus.enumValues),
  note: optionalText('الملاحظة', 300),
});

/** Anything left out stays as it was agreed before. */
export const pricingInput = z.object({
  deliveryFee: price('رسوم التوصيل').optional(),
  adjustment: z.number().min(-99_999_999).max(99_999_999).optional(),
  adjustmentNote: textChange('سبب التعديل', 200),
  customPrices: z.array(z.object({ itemId: uuid, unitPrice: price('سعر الصنف الخاص').nullable() })).max(60).default([]),
  /** Zero takes the item off the order. */
  quantities: z.array(z.object({ itemId: uuid, quantity: whole('الكمية', 0, 99) })).max(60).default([]),
});

export const paymentInput = z.object({
  status: z.enum(paymentStatus.enumValues),
  method: optionalText('طريقة الدفع', 60),
  paidAmount: price('المبلغ المدفوع').default(0),
  note: optionalText('الملاحظة', 300),
});

export const noteInput = z.object({ note: text('الملاحظة', 500) });

export const toMenuInput = z.object({ categoryId: uuid });

export type BasketItem = z.infer<typeof basketItem>;
export type QuoteInput = z.infer<typeof quoteInput>;
export type PlaceOrderInput = z.infer<typeof placeOrderInput>;
export type OrderQuery = z.infer<typeof orderQuery>;
export type StatusInput = z.infer<typeof statusInput>;
export type PricingUpdate = z.infer<typeof pricingInput>;
export type PaymentInput = z.infer<typeof paymentInput>;
