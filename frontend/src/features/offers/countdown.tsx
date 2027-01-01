'use client';

import { useEffect, useState } from 'react';
import { timeLeft } from '@/lib/format';

/** Time left on an offer. The first text comes from the server, so a few seconds of difference are expected. */
export function Countdown({ until }: { until: string }) {
  const [text, setText] = useState(() => timeLeft(until));
  useEffect(() => {
    const timer = setInterval(() => setText(timeLeft(until)), 30_000);
    return () => clearInterval(timer);
  }, [until]);
  return <span suppressHydrationWarning>{text ? `باقي ${text}` : 'انتهى العرض'}</span>;
}
