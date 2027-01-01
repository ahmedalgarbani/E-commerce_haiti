import { existsSync } from 'node:fs';
import { z } from 'zod';

// Development keeps its settings in a file. Containers are given theirs from outside.
if (existsSync('.env')) process.loadEnvFile('.env');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  /** Public address of the storefront, used in tracking links and WhatsApp messages. */
  PUBLIC_URL: z.string().url().default('http://localhost:3000').transform((url) => url.replace(/\/+$/, '')),
  /** Address this service uses to reach the storefront, to refresh its cached pages. */
  WEB_INTERNAL_URL: z.string().url().default('http://localhost:3000'),
  REVALIDATE_SECRET: z.string().min(1).default('local-development-only'),
  UPLOADS_DIR: z.string().default('uploads'),
  ADMIN_EMAIL: z.string().email().default('admin@example.com'),
  /** Left empty on purpose: the first start then creates a random password and prints it once. */
  ADMIN_PASSWORD: z.string().default(''),
  /** Number that receives the orders, with its country code. Read on the first start only. */
  RESTAURANT_WHATSAPP: z
    .string()
    .default('')
    .transform((value) => value.replace(/\D/g, '').replace(/^00/, ''))
    .pipe(z.string().regex(/^([1-9]\d{7,14})?$/, 'the full number with its country code, such as 967771234567')),
  SEED_SAMPLE_MENU: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment variables:\n${details.join('\n')}`);
}

if (parsed.data.NODE_ENV === 'production' && parsed.data.REVALIDATE_SECRET === 'local-development-only') {
  throw new Error('REVALIDATE_SECRET must be set in production');
}

export const env = parsed.data;
