import { Body, Controller, Get, HttpCode, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { pageQuery, password, searchTerm, uuid } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { orders, reviews, users } from '../../database/schema/index.js';
import { Allow, CurrentActor } from '../auth/access.js';
import { hashPassword } from '../auth/passwords.js';
import { SessionsService } from '../auth/sessions.service.js';
import { Ledger } from '../movements/ledger.js';

const accountQuery = z.object({ ...pageQuery, q: searchTerm });
const customerQuery = accountQuery.extend({ sort: z.enum(['recent', 'orders', 'spent']).default('recent') });
const accountPatch = z
  .object({ isActive: z.boolean().optional(), password: password.optional() })
  .refine((patch) => patch.isActive !== undefined || patch.password !== undefined, 'لا يوجد تغيير');

type AccountQuery = z.infer<typeof accountQuery>;
type CustomerQuery = z.infer<typeof customerQuery>;

/** Customers are mostly guests, so this list is built from the phone numbers on their orders. */
@Controller('admin')
@Allow('customers.view')
export class CustomersController {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly sessions: SessionsService,
    private readonly ledger: Ledger,
  ) {}

  @Get('customers')
  async list(@Query(new ZodPipe(customerQuery)) query: CustomerQuery) {
    const digits = query.q?.replace(/\D/g, '') ?? '';
    const where = query.q
      ? or(ilike(orders.customerName, `%${query.q}%`), digits.length >= 3 ? ilike(orders.customerPhone, `%${digits}%`) : undefined)
      : undefined;
    const completed = sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`;
    const spent = sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'completed'), 0)::float8`;
    const lastOrderAt = sql<string>`max(${orders.createdAt})`;
    const first = { recent: lastOrderAt, orders: completed, spent }[query.sort];
    const [rows, [found]] = await Promise.all([
      this.db
        .select({
          phone: orders.customerPhone,
          name: sql<string>`(array_agg(${orders.customerName} order by ${orders.createdAt} desc))[1]`,
          zoneName: sql<string | null>`(array_agg(${orders.zoneName} order by ${orders.createdAt} desc) filter (where ${orders.zoneName} is not null))[1]`,
          orderCount: sql<number>`count(*)::int`,
          completedCount: completed,
          abandonedCount: sql<number>`count(*) filter (where ${orders.status} = 'abandoned')::int`,
          spent,
          lastOrderAt,
        })
        .from(orders)
        .where(where)
        .groupBy(orders.customerPhone)
        .orderBy(desc(first), desc(lastOrderAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: sql<number>`count(distinct ${orders.customerPhone})::int` }).from(orders).where(where),
    ]);
    return { rows, total: found?.total ?? 0, page: query.page, pageSize: query.pageSize };
  }

  @Get('accounts')
  async accounts(@Query(new ZodPipe(accountQuery)) query: AccountQuery) {
    const where = and(
      eq(users.kind, 'customer'),
      query.q ? or(ilike(users.name, `%${query.q}%`), ilike(users.email, `%${query.q}%`), ilike(users.phone, `%${query.q}%`)) : undefined,
    );
    const [rows, [found]] = await Promise.all([
      this.db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          isActive: users.isActive,
          createdAt: users.createdAt,
          lastLoginAt: users.lastLoginAt,
          reviewCount: count(reviews.id),
        })
        .from(users)
        .leftJoin(reviews, eq(reviews.userId, users.id))
        .where(where)
        .groupBy(users.id)
        .orderBy(desc(users.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(users).where(where),
    ]);
    return { rows, total: found?.total ?? 0, page: query.page, pageSize: query.pageSize };
  }

  /** There is no e-mail service, so a customer who forgot the password asks staff for a new one. */
  @Patch('accounts/:id')
  @Allow('team.manage')
  @HttpCode(204)
  async updateAccount(
    @Param('id', new ZodPipe(uuid)) id: string,
    @Body(new ZodPipe(accountPatch)) body: z.infer<typeof accountPatch>,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    const [account] = await this.db
      .update(users)
      .set({ isActive: body.isActive, ...(body.password && { passwordHash: await hashPassword(body.password) }) })
      .where(and(eq(users.id, id), eq(users.kind, 'customer')))
      .returning();
    if (!account) throw new NotFoundException('الحساب غير موجود');
    if (body.password || body.isActive === false) await this.sessions.closeAll(id);
    const action = body.password ? 'غيّر كلمة مرور' : body.isActive ? 'فعّل حساب' : 'أوقف حساب';
    await this.ledger.staffDid('العملاء', `${action} العميل «${account.name}»`, actor);
  }
}
