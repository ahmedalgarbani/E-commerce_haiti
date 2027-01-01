import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

interface ErrorBody {
  message: string;
  fields?: Record<string, string>;
}

const FALLBACK: Record<number, string> = {
  [HttpStatus.UNAUTHORIZED]: 'سجّل الدخول أولًا',
  [HttpStatus.FORBIDDEN]: 'ليست لديك صلاحية لهذا الإجراء',
  [HttpStatus.NOT_FOUND]: 'العنصر المطلوب غير موجود',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'حجم الملف أكبر من المسموح',
  [HttpStatus.TOO_MANY_REQUESTS]: 'محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة',
};

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Every failure leaves as `{ message, fields? }` in Arabic; unexpected ones are logged and kept vague. */
@Catch()
export class HttpErrorsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.describe(error);
    if (status >= 500) this.logger.error(error instanceof Error ? error.stack : error);
    if (!response.headersSent) response.status(status).json(body);
  }

  private describe(error: unknown): { status: number; body: ErrorBody } {
    if (error instanceof HttpException) {
      const status = error.getStatus();
      const payload = error.getResponse();
      const message = typeof payload === 'string' ? payload : (payload as { message?: unknown }).message;
      const fields = typeof payload === 'object' ? (payload as ErrorBody).fields : undefined;
      const isArabic = typeof message === 'string' && /[\u0600-\u06FF]/.test(message);
      return {
        status,
        body: { message: isArabic ? message : (FALLBACK[status] ?? 'تعذّر تنفيذ الطلب'), ...(fields && { fields }) },
      };
    }

    const code = databaseErrorCode(error);
    if (code === UNIQUE_VIOLATION) {
      return { status: HttpStatus.CONFLICT, body: { message: 'هذه القيمة مستخدمة من قبل' } };
    }
    if (code === FOREIGN_KEY_VIOLATION) {
      return { status: HttpStatus.CONFLICT, body: { message: 'لا يمكن الحذف لأن العنصر مرتبط ببيانات أخرى' } };
    }
    return { status: HttpStatus.INTERNAL_SERVER_ERROR, body: { message: 'حدث خطأ غير متوقع، حاول مرة أخرى' } };
  }
}

function databaseErrorCode(error: unknown): string | undefined {
  for (let current = error; current instanceof Error; current = current.cause) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  return undefined;
}
