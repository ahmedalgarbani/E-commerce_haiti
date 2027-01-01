import { z } from 'zod';
import { toLatinDigits } from './arabic.js';

const tooLong = (label: string, max: number) => `${label} أطول من المسموح (${max} حرف)`;

/**
 * Reusable input fields with Arabic messages.
 * The wording never agrees with the label in gender, so any label fits: «اكتب الاسم»، «اكتب الملاحظة».
 */
export const text = (label: string, max: number, min = 1) =>
  z
    .string({ error: `اكتب ${label}` })
    .trim()
    .min(1, `اكتب ${label}`)
    .min(min, `${label} أقصر من اللازم`)
    .max(max, tooLong(label, max));

export const optionalText = (label: string, max: number) => z.string().trim().max(max, tooLong(label, max)).default('');

/** For partial changes: left out means «as it was», which a default would erase. */
export const textChange = (label: string, max: number) => optionalText(label, max).removeDefault().optional();

/** For changes that send only some fields: `.refine(...someChange)` refuses one that sends none. */
export const someChange = [(change: object) => Object.values(change).some((value) => value !== undefined), 'لا يوجد تغيير'] as const;

const inDigits = (label: string) => `اكتب ${label} بالأرقام`;

export const price = (label: string) =>
  z
    .number({ error: inDigits(label) })
    .min(0, `${label}: لا يُقبل رقم سالب`)
    .max(999_999_999, `${label}: الرقم كبير جدًا`);

export const whole = (label: string, min: number, max: number) =>
  z
    .number({ error: inDigits(label) })
    .int(`${label}: اكتب عددًا بلا كسور`)
    .min(min, `${label}: أقل قيمة مقبولة ${min}`)
    .max(max, `${label}: أكبر قيمة مقبولة ${max}`);

export const uuid = z.uuid({ error: 'المعرّف غير صحيح' });

/** A list arranged by hand, sent as the ids in their new order. */
export const arrangement = z.object({ ids: z.array(uuid).min(1).max(500) });
export type Arrangement = z.infer<typeof arrangement>;

export const instant = z.iso.datetime({ offset: true, error: ({ input }) => (input == null ? 'اختر التاريخ والوقت' : 'التاريخ غير صحيح') }).transform((value) => new Date(value));

/** Only pictures stored by this system, so a saved record can never point a visitor elsewhere. */
export const imagePath = z.string().regex(/^\/(uploads|samples)\/[\w./-]+$/, 'رابط الصورة غير صحيح');

export const email = z
  .string({ error: 'البريد مطلوب' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'البريد الإلكتروني غير صحيح' }));

export const password = z
  .string({ error: 'كلمة المرور مطلوبة' })
  .min(8, 'كلمة المرور يجب ألا تقل عن 8 أحرف')
  .max(200, 'كلمة المرور طويلة جدًا');

export const searchTerm = z
  .string()
  .trim()
  .max(80)
  .transform(toLatinDigits)
  .optional();

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
};

export const dateRange = {
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
};

export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}
