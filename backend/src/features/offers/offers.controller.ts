import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import type { Actor } from '../../common/actor.js';
import { uuid } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor } from '../auth/access.js';
import { offerInput, OffersService, type OfferInput } from './offers.service.js';

const idParam = new ZodPipe(uuid);

@Controller()
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get('offers')
  advertised() {
    return this.offers.advertised();
  }

  @Get('admin/offers')
  @Allow('offers.manage')
  list() {
    return this.offers.list();
  }

  @Post('admin/offers')
  @Allow('offers.manage')
  create(@Body(new ZodPipe(offerInput)) body: OfferInput, @CurrentActor() actor: Actor) {
    return this.offers.create(body, actor);
  }

  @Put('admin/offers/:id')
  @Allow('offers.manage')
  update(@Param('id', idParam) id: string, @Body(new ZodPipe(offerInput)) body: OfferInput, @CurrentActor() actor: Actor) {
    return this.offers.update(id, body, actor);
  }

  @Delete('admin/offers/:id')
  @Allow('offers.manage')
  @HttpCode(204)
  remove(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    return this.offers.remove(id, actor);
  }
}
