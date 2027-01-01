import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SessionsService } from './auth/sessions.service.js';
import { OrdersService } from './orders/orders.service.js';

@Injectable()
export class Housekeeping {
  private readonly logger = new Logger(Housekeeping.name);

  constructor(
    private readonly orders: OrdersService,
    private readonly sessions: SessionsService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async writeOffStaleOrders(): Promise<void> {
    const total = await this.orders.abandonStale();
    if (total > 0) this.logger.log(`${total} unconfirmed orders marked as abandoned`);
  }

  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async removeExpiredSessions(): Promise<void> {
    await this.sessions.removeExpired();
  }
}
