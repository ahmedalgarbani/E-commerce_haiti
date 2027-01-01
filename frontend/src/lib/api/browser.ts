/** What went wrong, in words that can be shown to a person. `fields` points at the inputs to fix. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** Lets the request finish after the visitor has left the page. */
  keepalive?: boolean;
}

export async function api<T = void>(path: string, { method = 'GET', body, signal, keepalive }: Options = {}): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      keepalive,
      headers: body === undefined || isForm ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('تعذّر الاتصال. تأكد من الإنترنت وحاول مرة أخرى', 0);
  }

  const text = await response.text();
  const data = text ? parse(text) : undefined;
  if (!response.ok) {
    const problem = data as { message?: string; fields?: Record<string, string> } | undefined;
    throw new ApiError(problem?.message ?? 'حدث خطأ غير متوقع، حاول مرة أخرى', response.status, problem?.fields);
  }
  return data as T;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'حدث خطأ غير متوقع، حاول مرة أخرى');
