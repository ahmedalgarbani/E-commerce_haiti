import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { uuid } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor, CurrentUser } from '../auth/access.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { BasketService } from './basket.service.js';
import { CheckoutService } from './checkout.service.js';
import { CustomRequestsService } from './custom-requests.service.js';
import {
  noteInput,
  orderQuery,
  paymentInput,
  placeOrderInput,
  pricingInput,
  quoteInput,
  statusInput,
  toMenuInput,
  type OrderQuery,
  type PaymentInput,
  type PlaceOrderInput,
  type PricingUpdate,
  type QuoteInput,
  type StatusInput,
} from './orders.schema.js';
import { OrdersService } from './orders.service.js';

const idParam = new ZodPipe(uuid);

@Controller()
@UseGuards(ThrottlerGuard)
export class CheckoutController {
  constructor(
    private readonly basket: BasketService,
    private readonly checkout: CheckoutService,
  ) {}

  @Post('basket/quote')
  @HttpCode(200)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  async quote(@Body(new ZodPipe(quoteInput)) body: QuoteInput) {
    const { lines, quote, coupon, leadHours } = await this.basket.price(body);
    return {
      ...quote,
      coupon,
      leadHours,
      lines: lines.map((line, index) => ({
        name: line.name,
        image: line.image,
        unitPrice: line.unitPrice,
        options: line.options,
        problem: line.problem,
        discount: quote.lines[index]!.discount,
        offerTitle: quote.lines[index]!.offerTitle,
      })),
    };
  }

  @Post('orders')
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  place(@Body(new ZodPipe(placeOrderInput)) body: PlaceOrderInput, @CurrentUser() user: SignedInUser | undefined) {
    return this.checkout.place(body, user);
  }

  /** Every tracking page is first read by the web server, so all customers share one address here. */
  @Get('orders/:token')
  @Throttle({ default: { limit: 1200, ttl: 60_000 } })
  track(@Param('token') token: string) {
    return this.checkout.track(token);
  }

  @Post('orders/:token/whatsapp')
  @HttpCode(204)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  whatsappOpened(@Param('token') token: string) {
    return this.checkout.whatsappOpened(token);
  }
}

@Controller('admin')
@Allow('orders.view')
export class OrdersAdminController {
  constructor(
    private readonly orders: OrdersService,
    private readonly customRequests: CustomRequestsService,
  ) {}

  @Get('orders')
  list(@Query(new ZodPipe(orderQuery)) query: OrderQuery) {
    return this.orders.list(query);
  }

  @Get('orders/counts')
  counts() {
    return this.orders.statusCounts();
  }

  @Get('orders/:id')
  get(@Param('id', idParam) id: string) {
    return this.orders.get(id);
  }

  @Post('orders/:id/status')
  @HttpCode(200)
  @Allow('orders.manage')
  changeStatus(@Param('id', idParam) id: string, @Body(new ZodPipe(statusInput)) body: StatusInput, @CurrentActor() actor: Actor) {
    return this.orders.changeStatus(id, body, actor);
  }

  @Patch('orders/:id/pricing')
  @Allow('orders.pricing')
  updatePricing(@Param('id', idParam) id: string, @Body(new ZodPipe(pricingInput)) body: PricingUpdate, @CurrentActor() actor: Actor) {
    return this.orders.updatePricing(id, body, actor);
  }

  /** The bill an agreement would lead to. Nothing is saved. */
  @Post('orders/:id/pricing/preview')
  @HttpCode(200)
  @Allow('orders.pricing')
  previewPricing(@Param('id', idParam) id: string, @Body(new ZodPipe(pricingInput)) body: PricingUpdate) {
    return this.orders.previewPricing(id, body);
  }

  @Post('orders/:id/payment')
  @HttpCode(200)
  @Allow('orders.pricing')
  recordPayment(@Param('id', idParam) id: string, @Body(new ZodPipe(paymentInput)) body: PaymentInput, @CurrentActor() actor: Actor) {
    return this.orders.recordPayment(id, body, actor);
  }

  @Post('orders/:id/notes')
  @HttpCode(200)
  @Allow('orders.manage')
  addNote(@Param('id', idParam) id: string, @Body(new ZodPipe(noteInput)) body: z.infer<typeof noteInput>, @CurrentActor() actor: Actor) {
    return this.orders.addNote(id, body.note, actor);
  }

  @Get('custom-requests')
  listCustomRequests(@Query('unpriced') unpriced?: string) {
    return this.customRequests.list(unpriced === 'true');
  }

  @Post('custom-requests/:itemId/menu-item')
  @Allow('catalog.manage')
  addToMenu(
    @Param('itemId', idParam) itemId: string,
    @Body(new ZodPipe(toMenuInput)) body: z.infer<typeof toMenuInput>,
    @CurrentActor() actor: Actor,
  ) {
    return this.customRequests.addToMenu(itemId, body.categoryId, actor);
  }
}
