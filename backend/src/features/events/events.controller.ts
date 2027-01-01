import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { uuid } from '../../common/fields.js';
import { LIMITS } from '../../common/limits.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor } from '../auth/access.js';
import { bookingInput, bookingStatusInput, eventInput, EventsService, type BookingInput, type EventInput } from './events.service.js';

const idParam = new ZodPipe(uuid);

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  upcoming() {
    return this.events.upcoming();
  }

  @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.events.bySlug(slug);
  }

  @Post(':slug/bookings')
  @UseGuards(ThrottlerGuard)
  @Throttle(LIMITS.submit)
  book(@Param('slug') slug: string, @Body(new ZodPipe(bookingInput)) body: BookingInput) {
    return this.events.book(slug, body);
  }
}

@Controller('admin')
@Allow('events.manage')
export class EventsAdminController {
  constructor(private readonly events: EventsService) {}

  @Get('events')
  list() {
    return this.events.list();
  }

  @Post('events')
  create(@Body(new ZodPipe(eventInput)) body: EventInput, @CurrentActor() actor: Actor) {
    return this.events.create(body, actor);
  }

  @Put('events/:id')
  update(@Param('id', idParam) id: string, @Body(new ZodPipe(eventInput)) body: EventInput, @CurrentActor() actor: Actor) {
    return this.events.update(id, body, actor);
  }

  @Delete('events/:id')
  @HttpCode(204)
  remove(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    return this.events.remove(id, actor);
  }

  @Get('events/:id/bookings')
  bookings(@Param('id', idParam) id: string) {
    return this.events.bookings(id);
  }

  @Post('bookings/:id/status')
  @HttpCode(200)
  setBookingStatus(
    @Param('id', idParam) id: string,
    @Body(new ZodPipe(bookingStatusInput)) body: z.infer<typeof bookingStatusInput>,
    @CurrentActor() actor: Actor,
  ) {
    return this.events.setBookingStatus(id, body.status, actor);
  }
}
