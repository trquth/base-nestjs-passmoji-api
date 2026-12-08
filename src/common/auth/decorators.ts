import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AdminRole } from '../../repositories/admins.repository.js';

export const IS_PUBLIC = 'passmoji:public';
export const ROLES = 'passmoji:roles';

/** The signed-in admin, set by JwtAuthGuard. */
export interface AdminContext {
  id: string;
  role: AdminRole;
  sessionId: string;
}
export type AdminRequest = Request & { admin?: AdminContext };

/** No admin session needed (sign-in routes, health). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Roles allowed on a controller or route. A route's own roles win over its controller's. Default: owner only. */
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES, roles);

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AdminContext =>
    ctx.switchToHttp().getRequest<AdminRequest>().admin!,
);
