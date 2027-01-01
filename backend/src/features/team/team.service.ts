import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import type { Actor } from '../../common/actor.js';
import { email, optionalText, password, text, uuid } from '../../common/fields.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { roles, users } from '../../database/schema/index.js';
import { hashPassword } from '../auth/passwords.js';
import { ALL_PERMISSIONS, type Permission } from '../auth/permissions.js';
import { SessionsService, type SignedInUser } from '../auth/sessions.service.js';
import { Ledger } from '../movements/ledger.js';
import { holdsAll, isWithinReach } from './rules.js';

export const newMemberInput = z.object({
  name: text('الاسم', 60, 2),
  email,
  roleId: uuid,
  password,
});

export const memberInput = z.object({
  name: text('الاسم', 60, 2),
  email,
  roleId: uuid,
  isActive: z.boolean(),
  /** Left out to keep the current one. */
  password: password.optional(),
});

export const roleInput = z.object({
  name: text('اسم الدور', 40, 2),
  description: optionalText('وصف الدور', 160),
  permissions: z.array(z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]])).transform((list) => [...new Set(list)]),
});

export type NewMemberInput = z.infer<typeof newMemberInput>;
export type MemberInput = z.infer<typeof memberInput>;
export type RoleInput = z.infer<typeof roleInput>;

/**
 * Staff accounts and their roles. Nobody can hand out a permission they do not hold themselves, or
 * change the account of someone who holds more than they do.
 */
@Injectable()
export class TeamService {
  constructor(
    @InjectDb() private readonly db: Database,
    private readonly sessions: SessionsService,
    private readonly ledger: Ledger,
  ) {}

  members() {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        isActive: users.isActive,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
        roleId: users.roleId,
        roleName: roles.name,
        isOwner: roles.isOwner,
        permissions: roles.permissions,
      })
      .from(users)
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(eq(users.kind, 'staff'))
      .orderBy(desc(roles.isOwner), asc(users.name));
  }

  async addMember(input: NewMemberInput, by: SignedInUser): Promise<{ id: string }> {
    await this.checkCanAssign(input.roleId, by);
    const [member] = await this.db
      .insert(users)
      .values({ kind: 'staff', name: input.name, email: input.email, roleId: input.roleId, passwordHash: await hashPassword(input.password) })
      .returning({ id: users.id });
    await this.ledger.staffDid('المستخدمون', `أضاف المستخدم «${input.name}»`, actorOf(by));
    return member!;
  }

  async updateMember(id: string, input: MemberInput, by: SignedInUser): Promise<void> {
    const current = await this.findMember(id);
    checkWithinReach(current.role, by);
    if (id === by.id && (!input.isActive || input.roleId !== current.user.roleId)) {
      throw new ConflictException('لا يمكنك إيقاف حسابك أو تغيير دورك بنفسك');
    }
    if (input.roleId !== current.user.roleId) await this.checkCanAssign(input.roleId, by);
    if (current.role.isOwner && (!input.isActive || input.roleId !== current.user.roleId)) await this.checkAnotherOwnerExists(id);

    const { password: newPassword, ...profile } = input;
    await this.db
      .update(users)
      .set({ ...profile, ...(newPassword && { passwordHash: await hashPassword(newPassword) }) })
      .where(eq(users.id, id));
    if (!input.isActive || (newPassword && id !== by.id)) await this.sessions.closeAll(id);
    await this.ledger.staffDid('المستخدمون', `عدّل المستخدم «${input.name}»`, actorOf(by));
  }

  async removeMember(id: string, by: SignedInUser): Promise<void> {
    if (id === by.id) throw new ConflictException('لا يمكنك حذف حسابك');
    const { user, role } = await this.findMember(id);
    checkWithinReach(role, by);
    if (role.isOwner) await this.checkAnotherOwnerExists(id);
    await this.db.delete(users).where(eq(users.id, id));
    await this.ledger.staffDid('المستخدمون', `حذف المستخدم «${user.name}»`, actorOf(by));
  }

  roles() {
    return this.db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        permissions: roles.permissions,
        isOwner: roles.isOwner,
        memberCount: count(users.id),
      })
      .from(roles)
      .leftJoin(users, eq(users.roleId, roles.id))
      .groupBy(roles.id)
      .orderBy(desc(roles.isOwner), asc(roles.createdAt));
  }

  async addRole(input: RoleInput, by: SignedInUser) {
    checkHoldsAll(input.permissions, by);
    const [role] = await this.db.insert(roles).values(input).returning();
    await this.ledger.staffDid('الصلاحيات', `أضاف دور «${input.name}»`, actorOf(by));
    return role!;
  }

  async updateRole(id: string, input: RoleInput, by: SignedInUser) {
    const role = await this.findRole(id);
    if (role.isOwner) throw new ConflictException('دور المالك يملك كل الصلاحيات ولا يُعدّل');
    const changed = ALL_PERMISSIONS.filter((p) => input.permissions.includes(p) !== role.permissions.includes(p));
    checkHoldsAll(changed, by);
    const [saved] = await this.db.update(roles).set(input).where(eq(roles.id, id)).returning();
    await this.ledger.staffDid('الصلاحيات', `عدّل دور «${input.name}»`, actorOf(by));
    return saved!;
  }

  async removeRole(id: string, by: SignedInUser): Promise<void> {
    const role = await this.findRole(id);
    if (role.isOwner) throw new ConflictException('دور المالك لا يُحذف');
    const [holders] = await this.db.select({ total: count() }).from(users).where(eq(users.roleId, id));
    if (holders && holders.total > 0) throw new ConflictException(`هذا الدور مسند إلى ${holders.total} مستخدم. انقلهم إلى دور آخر أولًا`);
    await this.db.delete(roles).where(eq(roles.id, id));
    await this.ledger.staffDid('الصلاحيات', `حذف دور «${role.name}»`, actorOf(by));
  }

  private async findMember(id: string) {
    const [row] = await this.db
      .select({ user: users, role: roles })
      .from(users)
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(and(eq(users.id, id), eq(users.kind, 'staff')));
    if (!row) throw new NotFoundException('المستخدم غير موجود');
    return row;
  }

  private async findRole(id: string) {
    const [role] = await this.db.select().from(roles).where(eq(roles.id, id));
    if (!role) throw new NotFoundException('الدور غير موجود');
    return role;
  }

  private async checkCanAssign(roleId: string, by: SignedInUser): Promise<void> {
    const role = await this.findRole(roleId);
    if (!isWithinReach(role, by)) throw new ForbiddenException('لا يمكنك منح صلاحية لا تملكها');
  }

  private async checkAnotherOwnerExists(exceptId: string): Promise<void> {
    const [others] = await this.db
      .select({ total: count() })
      .from(users)
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(and(eq(roles.isOwner, true), eq(users.isActive, true), ne(users.id, exceptId)));
    if (!others || others.total === 0) throw new ConflictException('يجب أن يبقى مالك واحد نشط على الأقل');
  }
}

const actorOf = (user: SignedInUser): Actor => ({ kind: 'staff', id: user.id, name: user.name });

function checkHoldsAll(permissions: Permission[], by: SignedInUser): void {
  if (!holdsAll(permissions, by)) throw new ForbiddenException('لا يمكنك منح صلاحية لا تملكها');
}

function checkWithinReach(role: typeof roles.$inferSelect, by: SignedInUser): void {
  if (!isWithinReach(role, by)) throw new ForbiddenException('صلاحيات هذا المستخدم أوسع من صلاحياتك، فلا يعدّل حسابه غير المالك أو من يملكها');
}
