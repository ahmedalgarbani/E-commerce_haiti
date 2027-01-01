import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { normalizePhone } from '../../common/phone.js';
import { InjectDb, type Database } from '../../database/database.module.js';
import { users } from '../../database/schema/index.js';
import { SettingsService } from '../settings/settings.service.js';
import { hashPassword, verifyPassword } from './passwords.js';

export type Contact = { email: string } | { phone: string };

@Injectable()
export class AuthService {
  /** Compared against when the account does not exist, so both failures take the same time. */
  private readonly decoyHash = hashPassword('no such account');

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
  ) {}

  async registerCustomer(input: { name: string; contact: string; password: string }) {
    const contact = await this.readContact(input.contact);
    if (!contact) {
      throw new BadRequestException({
        message: 'اكتب رقم جوال صحيحًا أو بريدًا إلكترونيًا',
        fields: { contact: 'اكتب رقم جوال صحيحًا أو بريدًا إلكترونيًا' },
      });
    }
    if (await this.findByContact(contact)) {
      throw new ConflictException('لديك حساب بهذا الرقم أو البريد، سجّل الدخول');
    }
    const [user] = await this.db
      .insert(users)
      .values({ kind: 'customer', name: input.name, passwordHash: await hashPassword(input.password), ...contact })
      .returning();
    return user!;
  }

  async authenticate(typedContact: string, password: string) {
    const contact = await this.readContact(typedContact);
    const user = contact ? await this.findByContact(contact) : undefined;
    const isCorrect = await verifyPassword(password, user?.passwordHash ?? (await this.decoyHash));
    if (!user || !isCorrect) throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    if (!user.isActive) throw new UnauthorizedException('هذا الحساب موقوف، راجع إدارة المطعم');
    return user;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId));
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new BadRequestException({
        message: 'كلمة المرور الحالية غير صحيحة',
        fields: { currentPassword: 'كلمة المرور الحالية غير صحيحة' },
      });
    }
    await this.db.update(users).set({ passwordHash: await hashPassword(newPassword) }).where(eq(users.id, userId));
  }

  /** People type either an address or a number into the same box. */
  async readContact(typed: string): Promise<Contact | null> {
    if (typed.includes('@')) {
      const email = z.email().safeParse(typed.trim().toLowerCase());
      return email.success ? { email: email.data } : null;
    }
    const { countryCode } = await this.settings.get('contact');
    const phone = normalizePhone(typed, countryCode);
    return phone ? { phone } : null;
  }

  private async findByContact(contact: Contact) {
    const condition = 'email' in contact ? eq(users.email, contact.email) : eq(users.phone, contact.phone);
    const [user] = await this.db.select().from(users).where(condition);
    return user;
  }
}
