import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, eq, ilike, lte, notInArray, or, type SQL } from 'drizzle-orm';
import type { Actor } from '../../common/actor.js';
import { slugify, uniqueSlug } from '../../common/arabic.js';
import type { Page } from '../../common/fields.js';
import { InjectDb, type Database, type Executor, type Transaction } from '../../database/database.module.js';
import { lastPlace, saveOrder } from '../../database/ordering.js';
import { categories, optionChoices, optionGroups, products } from '../../database/schema/index.js';
import { Ledger } from '../movements/ledger.js';
import { StorefrontCache } from '../settings/storefront-cache.js';
import type { CategoryInput, NewProductInput, ProductInput, ProductQuery, ProductSwitches } from './catalog.schema.js';

type Product = typeof products.$inferSelect;

export const AVAILABILITY_LABELS: Record<Product['availability'], string> = { available: 'متوفر', sold_out: 'نفد' };
const visibility = (isPublished: boolean) => (isPublished ? 'ظاهر' : 'مخفي');
const lastIn = (categoryId: string) => lastPlace(products, eq(products.categoryId, categoryId));

/** Management side of the menu. Every change worth tracing is written to the item's movements. */
@Injectable()
export class CatalogService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly ledger: Ledger,
    private readonly cache: StorefrontCache,
  ) {}

  // ---- categories

  async listCategories() {
    return this.db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        course: categories.course,
        image: categories.image,
        isHighlighted: categories.isHighlighted,
        isPublished: categories.isPublished,
        sortOrder: categories.sortOrder,
        productCount: count(products.id),
      })
      .from(categories)
      .leftJoin(products, eq(products.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  }

  async createCategory(input: CategoryInput, actor: Actor) {
    const slug = await uniqueSlug(slugify(input.name), (candidate) => this.isCategorySlugTaken(candidate));
    const [category] = await this.db.insert(categories).values({ ...input, slug, sortOrder: lastPlace(categories) }).returning();
    await this.ledger.staffDid('الأقسام', `أضاف قسم «${input.name}»`, actor);
    this.cache.refresh('menu');
    return category!;
  }

  async updateCategory(id: string, input: CategoryInput, actor: Actor) {
    const [category] = await this.db.update(categories).set(input).where(eq(categories.id, id)).returning();
    if (!category) throw new NotFoundException('القسم غير موجود');
    await this.ledger.staffDid('الأقسام', `عدّل قسم «${category.name}»`, actor);
    this.cache.refresh('menu');
    return category;
  }

  async arrangeCategories(ids: string[], actor: Actor): Promise<void> {
    await saveOrder(categories, ids, this.db);
    await this.ledger.staffDid('الأقسام', 'غيّر ترتيب الأقسام', actor);
    this.cache.refresh('menu');
  }

  async removeCategory(id: string, actor: Actor): Promise<void> {
    const [inside] = await this.db.select({ total: count() }).from(products).where(eq(products.categoryId, id));
    if (inside && inside.total > 0) {
      throw new ConflictException(`في هذا القسم ${inside.total} صنفًا. انقلها أو احذفها أولًا`);
    }
    const [category] = await this.db.delete(categories).where(eq(categories.id, id)).returning();
    if (!category) throw new NotFoundException('القسم غير موجود');
    await this.ledger.staffDid('الأقسام', `حذف قسم «${category.name}»`, actor);
    this.cache.refresh('menu');
  }

  // ---- products

  async listProducts(query: ProductQuery): Promise<Page<Product & { categoryName: string }>> {
    const byState: Record<NonNullable<ProductQuery['state']>, SQL | undefined> = {
      available: and(eq(products.isPublished, true), eq(products.availability, 'available')),
      sold_out: eq(products.availability, 'sold_out'),
      hidden: eq(products.isPublished, false),
      low_stock: and(eq(products.trackStock, true), lte(products.stockQty, products.lowStockAt)),
    };
    const where = and(
      query.q ? or(ilike(products.name, `%${query.q}%`), ilike(products.summary, `%${query.q}%`)) : undefined,
      query.categoryId ? eq(products.categoryId, query.categoryId) : undefined,
      query.state ? byState[query.state] : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db
        .select({ product: products, categoryName: categories.name })
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(where)
        .orderBy(asc(categories.sortOrder), asc(products.sortOrder), asc(products.name))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(products).where(where),
    ]);
    return {
      rows: rows.map(({ product, categoryName }) => ({ ...product, categoryName })),
      total: found?.total ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  /** Short list for pickers in the offer and movement forms. */
  productNames() {
    return this.db
      .select({
        id: products.id,
        name: products.name,
        trackStock: products.trackStock,
        stockQty: products.stockQty,
        categoryId: products.categoryId,
      })
      .from(products)
      .orderBy(asc(products.name));
  }

  async getProduct(id: string) {
    const product = await this.db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        optionGroups: {
          orderBy: asc(optionGroups.sortOrder),
          with: { choices: { orderBy: asc(optionChoices.sortOrder) } },
        },
      },
    });
    if (!product) throw new NotFoundException('الصنف غير موجود');
    return product;
  }

  async createProduct({ openingStock, optionGroups: groups, ...input }: NewProductInput, actor: Actor) {
    const slug = await uniqueSlug(slugify(input.name), (candidate) => this.isProductSlugTaken(candidate));
    const product = await this.db.transaction(async (tx) => {
      const [created] = await tx.insert(products).values({ ...input, slug, sortOrder: lastIn(input.categoryId) }).returning();
      await this.saveOptions(tx, created!.id, groups);
      await this.ledger.productChanged({ product: created!, type: 'created', to: String(input.price) }, actor, tx);
      if (input.trackStock && openingStock > 0) {
        await this.ledger.moveStock(
          { productId: created!.id, type: 'stock_in', quantity: openingStock, note: 'كمية افتتاحية' },
          actor,
          tx,
        );
      }
      return created!;
    });
    this.cache.refresh('menu');
    return this.getProduct(product.id);
  }

  async updateProduct(id: string, { optionGroups: groups, ...input }: ProductInput, actor: Actor) {
    await this.db.transaction(async (tx) => {
      const before = await this.lockProduct(tx, id);
      const isMoved = before.categoryId !== input.categoryId;
      const [after] = await tx
        .update(products)
        .set({ ...input, ...(isMoved && { sortOrder: lastIn(input.categoryId) }) })
        .where(eq(products.id, id))
        .returning();
      await this.saveOptions(tx, id, groups);
      await this.recordDifferences(before, after!, actor, tx);
    });
    this.cache.refresh('menu');
    return this.getProduct(id);
  }

  async switchProduct(id: string, patch: ProductSwitches, actor: Actor): Promise<Product> {
    const product = await this.db.transaction(async (tx) => {
      const before = await this.lockProduct(tx, id);
      const [after] = await tx.update(products).set(patch).where(eq(products.id, id)).returning();
      await this.recordDifferences(before, after!, actor, tx);
      return after!;
    });
    this.cache.refresh('menu');
    return product;
  }

  async arrangeProducts(ids: string[], actor: Actor): Promise<void> {
    await saveOrder(products, ids, this.db);
    await this.ledger.staffDid('الأصناف', 'غيّر ترتيب الأصناف', actor);
    this.cache.refresh('menu');
  }

  async removeProduct(id: string, actor: Actor): Promise<void> {
    await this.db.transaction(async (tx) => {
      const product = await this.lockProduct(tx, id);
      await this.ledger.productChanged({ product, type: 'removed' }, actor, tx);
      await tx.delete(products).where(eq(products.id, id));
    });
    this.cache.refresh('menu');
  }

  private async lockProduct(tx: Transaction, id: string): Promise<Product> {
    const [product] = await tx.select().from(products).where(eq(products.id, id)).for('update');
    if (!product) throw new NotFoundException('الصنف غير موجود');
    return product;
  }

  private async recordDifferences(before: Product, after: Product, actor: Actor, tx: Transaction): Promise<void> {
    if (before.price !== after.price) {
      await this.ledger.productChanged({ product: after, type: 'price', from: String(before.price), to: String(after.price) }, actor, tx);
    }
    if (before.availability !== after.availability) {
      await this.ledger.productChanged(
        { product: after, type: 'availability', from: AVAILABILITY_LABELS[before.availability], to: AVAILABILITY_LABELS[after.availability] },
        actor,
        tx,
      );
    }
    if (before.isPublished !== after.isPublished) {
      await this.ledger.productChanged(
        { product: after, type: 'visibility', from: visibility(before.isPublished), to: visibility(after.isPublished) },
        actor,
        tx,
      );
    }
  }

  /** Keeps the ids of options that still exist, because customers' saved trays refer to them. */
  private async saveOptions(tx: Transaction, productId: string, groups: ProductInput['optionGroups']): Promise<void> {
    const existing = await tx.select({ id: optionGroups.id }).from(optionGroups).where(eq(optionGroups.productId, productId));
    const known = new Set(existing.map((group) => group.id));
    const keptGroups = groups.flatMap((group) => (group.id && known.has(group.id) ? [group.id] : []));
    await tx
      .delete(optionGroups)
      .where(and(eq(optionGroups.productId, productId), keptGroups.length > 0 ? notInArray(optionGroups.id, keptGroups) : undefined));

    for (const [groupOrder, { id, choices, ...group }] of groups.entries()) {
      const values = { ...group, productId, sortOrder: groupOrder };
      const isKnown = id !== undefined && known.has(id);
      const [saved] = isKnown
        ? await tx.update(optionGroups).set(values).where(eq(optionGroups.id, id)).returning()
        : await tx.insert(optionGroups).values(values).returning();
      await this.saveChoices(tx, saved!.id, choices);
    }
  }

  private async saveChoices(tx: Transaction, groupId: string, choices: ProductInput['optionGroups'][number]['choices']): Promise<void> {
    const existing = await tx.select({ id: optionChoices.id }).from(optionChoices).where(eq(optionChoices.groupId, groupId));
    const known = new Set(existing.map((choice) => choice.id));
    const kept = choices.flatMap((choice) => (choice.id && known.has(choice.id) ? [choice.id] : []));
    await tx
      .delete(optionChoices)
      .where(and(eq(optionChoices.groupId, groupId), kept.length > 0 ? notInArray(optionChoices.id, kept) : undefined));

    for (const [sortOrder, { id, ...choice }] of choices.entries()) {
      const values = { ...choice, groupId, sortOrder };
      if (id !== undefined && known.has(id)) await tx.update(optionChoices).set(values).where(eq(optionChoices.id, id));
      else await tx.insert(optionChoices).values(values);
    }
  }

  private async isProductSlugTaken(slug: string, executor: Executor = this.db): Promise<boolean> {
    const rows = await executor.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);
    return rows.length > 0;
  }

  private async isCategorySlugTaken(slug: string): Promise<boolean> {
    const rows = await this.db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
    return rows.length > 0;
  }
}
