import {
  applyDecorators,
  createParamDecorator,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { CookieOptions, Request, Response } from 'express';
import type { Actor } from '../../common/actor.js';
import { env } from '../../config/env.js';
import type { Permission } from './permissions.js';
import { SessionsService, type SignedInUser } from './sessions.service.js';

export const SESSION_COOKIE = 'sid';

interface AccessRule {
  who: 'staff' | 'customer' | 'anyone-signed-in';
  /** Holding any one of these is enough. Empty means every staff member. */
  permissions: Permission[];
}

const ACCESS_RULE = 'access-rule';

export interface SessionRequest extends Request {
  user?: SignedInUser;
}

/** Only staff whose role includes at least one of the given permissions. */
export const Allow = (...permissions: Permission[]) =>
  applyDecorators(SetMetadata(ACCESS_RULE, { who: 'staff', permissions } satisfies AccessRule));

export const CustomersOnly = () => SetMetadata(ACCESS_RULE, { who: 'customer', permissions: [] } satisfies AccessRule);

export const SignedIn = () => SetMetadata(ACCESS_RULE, { who: 'anyone-signed-in', permissions: [] } satisfies AccessRule);

/** The signed-in user, or undefined on public routes opened by a guest. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<SessionRequest>().user,
);

/** The signed-in staff member in the form movement records need. */
export const CurrentActor = createParamDecorator((_: unknown, context: ExecutionContext): Actor => {
  const user = context.switchToHttp().getRequest<SessionRequest>().user!;
  return { kind: user.kind, id: user.id, name: user.name };
});

/** Runs on every request. Routes without a rule are public; anything under /admin must declare one. */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const token = (request.cookies as Record<string, string> | undefined)?.[SESSION_COOKIE];
    if (token) request.user = (await this.sessions.find(token)) ?? undefined;

    const rule = this.reflector.getAllAndOverride<AccessRule | undefined>(ACCESS_RULE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!rule) {
      if (request.path.startsWith('/api/admin')) throw new ForbiddenException();
      return true;
    }

    const { user } = request;
    if (!user) throw new UnauthorizedException();
    if (rule.who !== 'anyone-signed-in' && user.kind !== rule.who) throw new ForbiddenException();
    if (rule.permissions.length > 0 && !rule.permissions.some((p) => user.permissions.includes(p))) {
      throw new ForbiddenException();
    }
    return true;
  }
}

const cookieOptions: CookieOptions = {
  httpOnly: true,
  // Lax keeps the cookie off cross-site form posts, which is what protects these routes from forgery.
  sameSite: 'lax',
  secure: env.PUBLIC_URL.startsWith('https://'),
  path: '/',
};

export function setSessionCookie(response: Response, session: { token: string; expiresAt: Date }): void {
  response.cookie(SESSION_COOKIE, session.token, { ...cookieOptions, expires: session.expiresAt });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE, cookieOptions);
}
