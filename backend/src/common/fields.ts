import { z } from 'zod';
import { toLatinDigits } from './arabic.js';

/** Reusable input fields with Arabic messages. */
export const text = (label: string, max: number, min = 1) =>
  z
    .string({ error: `${label} مطلوب` })
    .trim()
    .min(min, min <= 1 ? `${label} مطلوب` : `${label} قصير جدًا`)
    .max(max, `${label} يجب ألا يتجاوز ${max} حرفًا`);

export const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} يجب ألا يتجاوز ${max} حرفًا`).default('');

export const price = (label: string) =>
  z
    .number({ error: `${label} يجب أن يكون رقمًا` })
    .min(0, `${label} لا يكون سالبًا`)
    .max(999_999_999, `${label} كبير جدًا`);

export const whole = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} يجب أن يكون رقمًا` })
    .int(`${label} يجب أن يكون عددًا صحيحًا`)
    .min(min, `${label} يجب ألا يقل عن ${min}`)
    .max(max, `${label} يجب ألا يزيد عن ${max}`);

export const uuid = z.uuid({ error: 'المعرّف غير صحيح' });

export const instant = z.iso.datetime({ offset: true, error: 'التاريخ غير صحيح' }).transform((value) => new Date(value));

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
