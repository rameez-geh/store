import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { AuthUser, RequestWithId } from '../../common/types/express-request.js';
import { Permission } from './permissions.js';

export const IS_PUBLIC = 'auth:public';
export const PERMISSIONS_KEY = 'auth:permissions';
export const ALLOW_PENDING_PASSWORD = 'auth:allowPendingPassword';

// Every route requires a signed-in user unless marked @Public().
export const Public = () => SetMetadata(IS_PUBLIC, true);
// The caller needs at least one of these permissions.
export const RequirePermission = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
// Reachable while the user still has to change an admin-set password.
export const AllowPendingPasswordChange = () => SetMetadata(ALLOW_PENDING_PASSWORD, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<RequestWithId>().user!,
);

export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export const NormalizeEmail = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));
