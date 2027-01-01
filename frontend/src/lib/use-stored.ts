'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** The `persist` side of a saved store. The server has no storage, so there it is missing. */
type Saved =
  | {
      getOptions: () => { name?: string };
      hasHydrated: () => boolean;
      onFinishHydration: (notify: () => void) => () => void;
      rehydrate: () => Promise<void> | void;
    }
  | undefined;

const never = () => false;
const ignore = () => () => {};

/**
 * Reads a saved store after the page appears, and again when another tab changes it.
 * Answers false until the first read, while the page must still look the way the server sent it.
 */
export function useStored(saved: Saved): boolean {
  useEffect(() => {
    if (!saved) return;
    if (!saved.hasHydrated()) void saved.rehydrate();
    const follow = (event: StorageEvent) => {
      if (event.key === saved.getOptions().name) void saved.rehydrate();
    };
    addEventListener('storage', follow);
    return () => removeEventListener('storage', follow);
  }, [saved]);
  return useSyncExternalStore(saved?.onFinishHydration ?? ignore, saved?.hasHydrated ?? never, never);
}
