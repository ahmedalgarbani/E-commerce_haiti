'use client';

import { useRead } from '../data';
import type { Pulse } from '../types';

const EVERY = 20_000;

/** What is waiting right now. Kept fresh in a hidden tab too, because that is when an alert is needed. */
export const usePulse = () => useRead<Pulse>('/pulse', undefined, { refetchInterval: EVERY, refetchIntervalInBackground: true });
