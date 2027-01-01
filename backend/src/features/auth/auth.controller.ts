import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { z } from 'zod';
import { password, text } from '../../common/fields.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import {
  clearSessionCookie,
  CurrentUser,
  SESSION_COOKIE,
  setSessionCookie,
  SignedIn,
  type SessionRequest,
} from './access.js';
import { AuthService } from './auth.service.js';
import { SessionsService, type SignedInUser } from './sessions.service.js';

const registration = z.object({
  name: text('الاسم', 60, 2),
  contact: text('رقم الجوال أو البريد', 120, 3),
  password,
});

const login = z.object({
  contact: text('رقم الجوال أو البريد', 120),
  password: z.string({ error: 'كلمة المرور مطلوبة' }).min(1, 'كلمة المرور مطلوبة').max(200),
});

const passwordChange = z.object({
  currentPassword: z.string().min(1, 'اكتب كلمة المرور الحالية').max(200),
  newPassword: password,
});

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Get('me')
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  me(@CurrentUser() user: SignedInUser | undefined) {
    return { user: user ?? null };
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(
    @Body(new ZodPipe(registration)) body: z.infer<typeof registration>,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.auth.registerCustomer(body);
    setSessionCookie(response, await this.sessions.open(user));
    return { user: { id: user.id, kind: user.kind, name: user.name } };
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async login(
    @Body(new ZodPipe(login)) body: z.infer<typeof login>,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.auth.authenticate(body.contact, body.password);
    setSessionCookie(response, await this.sessions.open(user));
    return { user: { id: user.id, kind: user.kind, name: user.name } };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: SessionRequest, @Res({ passthrough: true }) response: Response) {
    const token = (request.cookies as Record<string, string>)[SESSION_COOKIE];
    if (token) await this.sessions.close(token);
    clearSessionCookie(response);
  }

  @Post('password')
  @HttpCode(204)
  @SignedIn()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async changePassword(
    @Body(new ZodPipe(passwordChange)) body: z.infer<typeof passwordChange>,
    @CurrentUser() user: SignedInUser,
    @Req() request: SessionRequest,
  ) {
    await this.auth.changePassword(user.id, body.currentPassword, body.newPassword);
    await this.sessions.closeAll(user.id, (request.cookies as Record<string, string>)[SESSION_COOKIE]);
  }
}
