import { Injectable } from '@nestjs/common';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { InjectDb, type Database } from '../../database/database.module.js';
import { roles, sessions, users } from '../../database/schema/index.js';
import { ALL_PERMISSIONS, type Permission } from './permissions.js';

export interface SignedInUser {
  id: string;
  kind: 'staff' | 'customer';
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  isOwner: boolean;
  permissions: Permission[];
}

const DAY = 24 * 60 * 60 * 1000;
export const SESSION_LENGTH = { staff: 7 * DAY, customer: 90 * DAY };

/**
 * Sessions live in the database rather than in signed tokens, so disabling a user or changing
 * their role takes effect on their very next click.
 */
@Injectable()
export class SessionsService {
  constructor(@InjectDb() private readonly db: Database) {}

  async open(user: { id: string; kind: 'staff' | 'customer' }): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_LENGTH[user.kind]);
    await this.db.insert(sessions).values({ tokenHash: hashToken(token), userId: user.id, expiresAt });
    await this.db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
    return { token, expiresAt };
  }

  async find(token: string): Promise<SignedInUser | null> {
    const [row] = await this.db
      .select({ user: users, role: roles })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .leftJoin(roles, eq(roles.id, users.roleId))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date()), eq(users.isActive, true)));
    if (!row) return null;

    const { user, role } = row;
    return {
      id: user.id,
      kind: user.kind,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: role?.name ?? null,
      isOwner: role?.isOwner ?? false,
      permissions: role?.isOwner ? ALL_PERMISSIONS : ((role?.permissions ?? []) as Permission[]),
    };
  }

  async close(token: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }

  /** Signs the user out everywhere, except on the device that is asking when its token is given. */
  async closeAll(userId: string, exceptToken?: string): Promise<void> {
    await this.db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), exceptToken ? ne(sessions.tokenHash, hashToken(exceptToken)) : undefined));
  }

  async removeExpired(): Promise<void> {
    await this.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
