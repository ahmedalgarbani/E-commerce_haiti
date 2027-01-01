'use client';

import { useEffect, useState } from 'react';

/** The time, moving on by itself, for anything that says «قبل 5 دقائق». */
export function useNow(every = 30_000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
