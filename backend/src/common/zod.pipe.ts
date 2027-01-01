import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Validates one controller argument and answers with a message per field, ready to show in a form. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      fields[path] ??= issue.message;
    }
    throw new BadRequestException({
      message: Object.values(fields)[0] ?? 'البيانات المرسلة غير صحيحة',
      fields,
    });
  }
}
