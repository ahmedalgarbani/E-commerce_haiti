import { env } from '../../config/env.js';

/** Where a customer follows an order. The token is the only key to it, so the link is not listed anywhere. */
export const trackingUrl = (token: string): string => `${env.PUBLIC_URL}/order/${token}`;
