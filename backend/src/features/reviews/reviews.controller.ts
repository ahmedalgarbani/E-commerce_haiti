import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Actor } from '../../common/actor.js';
import { uuid } from '../../common/fields.js';
import { LIMITS } from '../../common/limits.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor, CurrentUser, CustomersOnly } from '../auth/access.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { moderationInput, reviewInput, reviewQuery, ReviewsService, type ModerationInput, type ReviewInput, type ReviewQuery } from './reviews.service.js';

const idParam = new ZodPipe(uuid);

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('reviews/highlights')
  highlights() {
    return this.reviews.highlights();
  }

  @Get('products/:id/reviews')
  forProduct(@Param('id', idParam) id: string) {
    return this.reviews.forProduct(id);
  }

  @Get('products/:id/reviews/mine')
  @CustomersOnly()
  async mine(@Param('id', idParam) id: string, @CurrentUser() user: SignedInUser) {
    return { review: await this.reviews.mine(id, user.id) };
  }

  @Post('reviews')
  @CustomersOnly()
  @UseGuards(ThrottlerGuard)
  @Throttle(LIMITS.submit)
  write(@Body(new ZodPipe(reviewInput)) body: ReviewInput, @CurrentUser() user: SignedInUser) {
    return this.reviews.write(body, user);
  }

  @Get('admin/reviews')
  @Allow('reviews.manage')
  list(@Query(new ZodPipe(reviewQuery)) query: ReviewQuery) {
    return this.reviews.list(query);
  }

  @Patch('admin/reviews/:id')
  @Allow('reviews.manage')
  moderate(@Param('id', idParam) id: string, @Body(new ZodPipe(moderationInput)) body: ModerationInput, @CurrentActor() actor: Actor) {
    return this.reviews.moderate(id, body, actor);
  }

  @Delete('admin/reviews/:id')
  @Allow('reviews.manage')
  @HttpCode(204)
  remove(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    return this.reviews.remove(id, actor);
  }
}
