import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AdminRole,
  AdminsRepository,
  Inactivity,
} from '../../repositories/admins.repository.js';
import { SessionRepository } from '../../repositories/session.repository.js';
import { ErrorCode, err } from '../http/error-code.js';
import { type AdminRequest, IS_PUBLIC, ROLES } from './decorators.js';
import { TokenService } from './token.service.js';

const MIN = 60_000;
export const INACTIVITY_MS: Record<Inactivity, number | null> = {
  '15m': 15 * MIN,
  '30m': 30 * MIN,
  '1h': 60 * MIN,
  never: null,
};

/**
 * Global guard: every route needs a valid admin session unless it is @Public().
 * The session must still exist, its admin must still exist, it must not be idle longer than that
 * admin's inactivity setting, and the admin's role must be allowed by @Roles (owner only by default).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly sessions: SessionRepository,
    private readonly admins: AdminsRepository,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<AdminRequest>();
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const sid = token ? await this.tokens.verify(token) : null;
    const session = sid ? await this.sessions.find(sid) : null;
    const admin = session ? await this.admins.findById(session.adminId) : null;
    if (!sid || !session || !admin)
      throw err(401, ErrorCode.UNAUTHORIZED, 'Sign in as an admin to continue.');

    const now = Date.now();
    const idleLimit = INACTIVITY_MS[admin.inactivity];
    if (idleLimit !== null && now - session.lastSeenAt > idleLimit) {
      await this.sessions.delete(sid);
      throw err(
        401,
        ErrorCode.UNAUTHORIZED,
        'You were signed out after being away. Sign in again.',
      );
    }
    await this.sessions.touch(sid, now);
    req.admin = { id: admin.id, role: admin.role, sessionId: sid };

    const allowed =
      this.reflector.getAllAndOverride<AdminRole[]>(ROLES, targets) ?? ['owner'];
    if (!allowed.includes(admin.role))
      throw err(
        403,
        ErrorCode.ADMIN_ROLE_REQUIRED,
        'Only the owner can open this part of Passmoji Admin.',
      );
    return true;
  }
}
