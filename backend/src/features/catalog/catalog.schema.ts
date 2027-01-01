import { z } from 'zod';
import { imagePath, optionalText, pageQuery, price, searchTerm, text, uuid, whole } from '../../common/fields.js';

export const categoryInput = z.object({
  name: text('اسم القسم', 40, 2),
  description: optionalText('وصف القسم', 200),
  course: z.enum(['main', 'side', 'dessert', 'drink']).default('main'),
  image: imagePath.nullable().default(null),
  isHighlighted: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  sortOrder: whole('الترتيب', 0, 9999).default(0),
});

const choice = z.object({
  id: uuid.optional(),
  name: text('اسم الخيار', 60),
  priceDelta: price('فرق السعر').default(0),
  isDefault: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
});

const optionGroup = z
  .object({
    id: uuid.optional(),
    name: text('اسم مجموعة الخيارات', 60),
    type: z.enum(['single', 'multiple']).default('single'),
    isRequired: z.boolean().default(false),
    choices: z.array(choice).min(1, 'أضف خيارًا واحدًا على الأقل').max(30),
  })
  .refine((group) => group.type === 'multiple' || group.choices.filter((c) => c.isDefault).length <= 1, {
    path: ['choices'],
    message: 'الاختيار الواحد له خيار افتراضي واحد فقط',
  });

export const productInput = z.object({
  categoryId: uuid,
  name: text('اسم الصنف', 80, 2),
  summary: optionalText('الوصف القصير', 160),
  description: optionalText('الوصف الكامل', 2000),
  price: price('السعر'),
  images: z.array(imagePath).max(6, 'ست صور كحد أقصى').default([]),
  ingredients: z.array(text('المكوّن', 40)).max(30).default([]),
  prepMinutes: whole('وقت التحضير', 1, 1440).nullable().default(null),
  leadHours: whole('مدة الحجز المسبق', 0, 720).default(0),
  serves: whole('عدد الأشخاص', 1, 200).default(1),
  spiceLevel: whole('درجة الحرارة', 0, 3).default(0),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  availability: z.enum(['available', 'sold_out']).default('available'),
  trackStock: z.boolean().default(false),
  lowStockAt: whole('حد التنبيه', 0, 100_000).default(5),
  sortOrder: whole('الترتيب', 0, 9999).default(0),
  optionGroups: z.array(optionGroup).max(12).default([]),
});

/** Opening quantity is accepted only when an item is created; afterwards stock moves through the ledger. */
export const newProductInput = productInput.extend({
  openingStock: whole('الكمية الافتتاحية', 0, 1_000_000).default(0),
});

export const productSwitches = z
  .object({
    isPublished: z.boolean().optional(),
    availability: z.enum(['available', 'sold_out']).optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((patch) => Object.values(patch).some((value) => value !== undefined), 'لا يوجد تغيير');

export const productQuery = z.object({
  ...pageQuery,
  q: searchTerm,
  categoryId: uuid.optional(),
  state: z.enum(['available', 'sold_out', 'hidden', 'low_stock']).optional(),
});

export type CategoryInput = z.infer<typeof categoryInput>;
export type ProductInput = z.infer<typeof productInput>;
export type NewProductInput = z.infer<typeof newProductInput>;
export type ProductSwitches = z.infer<typeof productSwitches>;
export type ProductQuery = z.infer<typeof productQuery>;
