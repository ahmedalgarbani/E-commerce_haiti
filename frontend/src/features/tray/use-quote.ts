'use client';

import { useEffect, useState } from 'react';
import { api, messageOf } from '@/lib/api/browser';
import type { OrderType, Quote } from '@/lib/api/types';
import { toBasketItems, type TrayLine } from './tray';

interface Options {
  type?: OrderType;
  zoneId?: string | null;
  couponCode?: string | null;
  isActive?: boolean;
}

interface Answer {
  /** The question this answers, so an old answer is never taken for a new one. */
  question: string;
  quote: Quote | null;
  problem: string | null;
}

const PAUSE = 220;

/** Keeps the real price of the tray up to date. The browser only ever guesses; the server decides. */
export function useQuote(lines: TrayLine[], { type = 'pickup', zoneId = null, couponCode = null, isActive = true }: Options = {}) {
  const [answer, setAnswer] = useState<Answer>({ question: '', quote: null, problem: null });
  const question = JSON.stringify({ type, zoneId, couponCode, items: toBasketItems(lines) });
  const isNeeded = isActive && lines.length > 0;

  useEffect(() => {
    if (!isNeeded) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const quote = await api<Quote>('/basket/quote', { method: 'POST', body: JSON.parse(question), signal: controller.signal });
        setAnswer({ question, quote, problem: null });
      } catch (error) {
        if (!controller.signal.aborted) setAnswer((last) => ({ ...last, question, problem: messageOf(error) }));
      }
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [question, isNeeded]);

  // A quote for a tray that has since gained or lost a line would put prices on the wrong lines.
  const fits = answer.quote?.lines.length === lines.length;
  return { quote: fits ? answer.quote : null, problem: answer.problem, isLoading: isNeeded && answer.question !== question };
}
