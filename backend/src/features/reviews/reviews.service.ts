import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, avg, count, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { optionalText, pageQuery, someChange, textChange, uuid, whole, type Page } from '../../common/fields.js';
import { InjectDb, type Database, type Transaction } from '../../database/database.module.js';
import { orderItems, orders, products, reviews, reviewStatus, users } from '../../database/schema/index.js';
import type { SignedInUser } from '../auth/sessions.service.js';
import { Ledger } from '../movements/ledger.js';
import { SettingsService } from '../settings/settings.service.js';
import { StorefrontCache } from '../settings/storefront-cache.js';

export const reviewInput = z.object({
  productId: uuid,
  rating: whole('التقييم', 1, 5),
  comment: optionalText('التعليق', 600),
  /** From the tracking link of a finished order; proves that the writer really bought the item. */
  orderToken: z.string().max(60).nullable().default(null),
});

export const moderationInput = z
  .object({ status: z.enum(reviewStatus.enumValues).optional(), reply: textChange('الرد', 600) })
  .refine(...someChange);

export const reviewQuery = z.object({ ...pageQuery, status: z.enum(reviewStatus.enumValues).optional() });

export type ReviewInput = z.infer<typeof reviewInput>;
export type ModerationInput = z.infer<typeof moderationInput>;
export type ReviewQuery = z.infer<typeof reviewQuery>;

@Injectable()
export class ReviewsService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
    private readonly ledger: Ledger,
    private readonly cache: StorefrontCache,
  ) {}

  async forProduct(productId: string, limit = 30) {
    if (!(await this.areShown())) return [];
    return this.db
      .select(publicColumns)
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(and(eq(reviews.productId, productId), eq(reviews.status, 'published')))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
  }

  /** Recent praise for the home page; each row names the item it is about. */
  async highlights(limit = 6) {
    if (!(await this.areShown())) return [];
    return this.db
      .select({ ...publicColumns, productName: products.name, productSlug: products.slug, productImages: products.images })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .innerJoin(products, and(eq(products.id, reviews.productId), eq(products.isPublished, true)))
      .where(and(eq(reviews.status, 'published'), eq(reviews.rating, 5)))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
  }

  private async areShown(): Promise<boolean> {
    return (await this.settings.get('reviews')).isEnabled;
  }

  async mine(productId: string, userId: string) {
    const [review] = await this.db
      .select({ rating: reviews.rating, comment: reviews.comment, status: reviews.status })
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.userId, userId)));
    return review ?? null;
  }

  async write(input: ReviewInput, user: SignedInUser) {
    const rules = await this.settings.get('reviews');
    if (!rules.isEnabled) throw new ConflictException('التقييمات متوقفة حاليًا');
    const [product] = await this.db.select().from(products).where(and(eq(products.id, input.productId), eq(products.isPublished, true)));
    if (!product) throw new NotFoundException('الصنف غير موجود');

    const isVerified = input.orderToken ? await this.bought(input.orderToken, product.id) : false;
    const status = rules.autoPublish ? ('published' as const) : ('pending' as const);
    const review = await this.db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(reviews)
        .values({ productId: product.id, userId: user.id, rating: input.rating, comment: input.comment, status, isVerified })
        .onConflictDoUpdate({
          target: [reviews.productId, reviews.userId],
          set: { rating: input.rating, comment: input.comment, status, updatedAt: new Date(), ...(isVerified && { isVerified }) },
        })
        .returning();
      await this.refreshRating(product.id, tx);
      return saved!;
    });
    this.cache.refresh('reviews', 'menu');
    return { status: review.status };
  }

  // ---- management

  async list(query: ReviewQuery): Promise<Page<unknown>> {
    const where = query.status ? eq(reviews.status, query.status) : undefined;
    const [rows, [found]] = await Promise.all([
      this.db
        .select({ ...publicColumns, status: reviews.status, productName: products.name, contact: users.phone, email: users.email })
        .from(reviews)
        .innerJoin(users, eq(users.id, reviews.userId))
        .innerJoin(products, eq(products.id, reviews.productId))
        .where(where)
        .orderBy(desc(reviews.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(reviews).where(where),
    ]);
    return { rows, total: found?.total ?? 0, page: query.page, pageSize: query.pageSize };
  }

  async moderate(id: string, input: ModerationInput, actor: Actor) {
    const { review, productName } = await this.db.transaction(async (tx) => {
      const [saved] = await tx.update(reviews).set(input).where(eq(reviews.id, id)).returning();
      if (!saved) throw new NotFoundException('التقييم غير موجود');
      return { review: saved, productName: await this.refreshRating(saved.productId, tx) };
    });
    const action = input.status === 'published' ? 'نشر تقييم' : input.status === 'hidden' ? 'أخفى تقييم' : 'ردّ على تقييم';
    await this.ledger.staffDid('التقييمات', `${action} «${productName}»`, actor);
    this.cache.refresh('reviews', 'menu');
    return review;
  }

  async remove(id: string, actor: Actor): Promise<void> {
    const productName = await this.db.transaction(async (tx) => {
      const [removed] = await tx.delete(reviews).where(eq(reviews.id, id)).returning();
      if (!removed) throw new NotFoundException('التقييم غير موجود');
      return this.refreshRating(removed.productId, tx);
    });
    await this.ledger.staffDid('التقييمات', `حذف تقييم «${productName}»`, actor);
    this.cache.refresh('reviews', 'menu');
  }

  private async bought(orderToken: string, productId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: orders.id })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.trackingToken, orderToken), eq(orders.status, 'completed'), eq(orderItems.productId, productId)))
      .limit(1);
    return rows.length > 0;
  }

  /** Works out the dish's stars again, and gives back its name. */
  private async refreshRating(productId: string, tx: Transaction): Promise<string> {
    const [stats] = await tx
      .select({ average: avg(reviews.rating), total: count() })
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.status, 'published')));
    const [product] = await tx
      .update(products)
      .set({ ratingAvg: Number(stats?.average ?? 0), ratingCount: stats?.total ?? 0 })
      .where(eq(products.id, productId))
      .returning({ name: products.name });
    return product!.name;
  }
}

const publicColumns = {
  id: reviews.id,
  rating: reviews.rating,
  comment: reviews.comment,
  reply: reviews.reply,
  isVerified: reviews.isVerified,
  createdAt: reviews.createdAt,
  author: users.name,
};
