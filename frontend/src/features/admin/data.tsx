'use client';

import { keepPreviousData, MutationCache, QueryCache, QueryClient, QueryClientProvider, useMutation, useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { toast } from '@/components/ui/toaster';
import { api, ApiError, messageOf } from '@/lib/api/browser';

export type Params = Record<string, string | number | boolean | null | undefined>;

/** Empty filters are left out, so «no filter» is always the same address. */
function search(params: Params = {}): string {
  const entries = Object.entries(params).flatMap(([name, value]) => (value === undefined || value === null || value === '' ? [] : [[name, String(value)]]));
  return entries.length > 0 ? `?${new URLSearchParams(entries)}` : '';
}

/** Reads from the staff side of the API. The address doubles as the name its answer is remembered by. */
export function useRead<T>(path: string, params?: Params, options?: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>) {
  const query = search(params);
  return useQuery<T>({
    queryKey: [path, query],
    queryFn: ({ signal }) => api<T>(`/admin${path}${query}`, { signal }),
    placeholderData: keepPreviousData,
    ...options,
  });
}

interface SendOptions<Input, Output> {
  /** What to tell the person once it worked. */
  done?: string | ((output: Output, input: Input) => string);
  onDone?: (output: Output, input: Input) => void;
}

/**
 * Makes a change. Failures are shown by the client below. Every open list is read again before the
 * change counts as done, so nothing on the screen falls back to its old value for a moment.
 */
export function useSend<Input = void, Output = unknown>(send: (input: Input) => Promise<Output>, { done, onDone }: SendOptions<Input, Output> = {}) {
  return useMutation<Output, Error, Input>({
    mutationFn: send,
    onSuccess: (output, input) => {
      if (done) toast.done(typeof done === 'function' ? done(output, input) : done);
      onDone?.(output, input);
    },
  });
}

const isRefusal = (error: unknown) => error instanceof ApiError && error.status >= 400 && error.status < 500;

/** A colleague changed or removed it a moment ago, so the screen no longer tells the truth. */
const isOutdated = (error: unknown) => error instanceof ApiError && (error.status === 404 || error.status === 409);

/** The same address answers a signed-out person with the sign-in form, then carries on from where they were. */
function askToSignIn(error: unknown): void {
  if (error instanceof ApiError && error.status === 401) location.reload();
}

function makeClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 10_000, retry: (failures, error) => !isRefusal(error) && failures < 2 } },
    queryCache: new QueryCache({ onError: askToSignIn }),
    mutationCache: new MutationCache({
      onError: (error) => {
        askToSignIn(error);
        toast.problem(messageOf(error));
        if (isOutdated(error)) void client.invalidateQueries();
      },
      onSuccess: () => client.invalidateQueries(),
    }),
  });
  return client;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
