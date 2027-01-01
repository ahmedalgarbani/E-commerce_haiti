import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env.js';

export type CacheTag = 'settings' | 'menu' | 'offers' | 'events' | 'reviews';

/** Tells the storefront that something changed, so visitors see it at once instead of after the cache expires. */
@Injectable()
export class StorefrontCache {
  private readonly logger = new Logger(StorefrontCache.name);

  /** Never fails. Wait for it only where the person who made the change looks at the result next. */
  async refresh(...tags: CacheTag[]): Promise<void> {
    try {
      const response = await fetch(new URL('/internal/revalidate', env.WEB_INTERNAL_URL), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': env.REVALIDATE_SECRET },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) this.logger.warn(`Storefront answered ${response.status} to a refresh of ${tags.join(', ')}`);
    } catch (error) {
      this.logger.warn(`Storefront not reachable; ${tags.join(', ')} will refresh by itself: ${String(error)}`);
    }
  }
}
