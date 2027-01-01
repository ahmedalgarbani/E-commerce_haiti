import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { Actor } from '../../common/actor.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor } from '../auth/access.js';
import {
  activityQuery,
  MovementsService,
  orderMovementQuery,
  productMovementQuery,
  stockMovementInput,
  type ActivityQuery,
  type OrderMovementQuery,
  type ProductMovementQuery,
  type StockMovementInput,
} from './movements.service.js';

@Controller('admin/movements')
@Allow('movements.view')
export class MovementsController {
  constructor(private readonly movements: MovementsService) {}

  @Get('products')
  @Allow('movements.view', 'stock.manage')
  ofProducts(@Query(new ZodPipe(productMovementQuery)) query: ProductMovementQuery) {
    return this.movements.ofProducts(query);
  }

  @Post('products')
  @Allow('stock.manage')
  recordStock(@Body(new ZodPipe(stockMovementInput)) body: StockMovementInput, @CurrentActor() actor: Actor) {
    return this.movements.recordStock(body, actor);
  }

  @Get('orders')
  ofOrders(@Query(new ZodPipe(orderMovementQuery)) query: OrderMovementQuery) {
    return this.movements.ofOrders(query);
  }

  @Get('activity')
  activity(@Query(new ZodPipe(activityQuery)) query: ActivityQuery) {
    return this.movements.activity(query);
  }
}
