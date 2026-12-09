import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequestWithId } from '../../common/types/express-request.js';
import { ALLOW_PENDING_PASSWORD, IS_PUBLIC, PERMISSIONS_KEY } from './decorators.js';
import { Permission } from './permissions.js';
import { SessionsService } from './sessions.service.js';

// Registered globally: authentication is the default, @Public() is the exception.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = <T>(key: string) =>
      this.reflector.getAllAndOverride<T>(key, [context.getHandler(), context.getClass()]);
    if (meta<boolean>(IS_PUBLIC)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithId>();
    const [scheme, token] = request.header('authorization')?.split(' ') ?? [];
    const user = scheme === 'Bearer' && token ? await this.sessions.authenticate(token) : null;
    if (!user) {
      throw new UnauthorizedException();
    }
    request.user = user;

    if (user.mustChangePassword && !meta<boolean>(ALLOW_PENDING_PASSWORD)) {
      throw new ForbiddenException('Password change required');
    }
    const required = meta<Permission[]>(PERMISSIONS_KEY);
    if (required && !required.some((p) => user.permissions.includes(p))) {
      throw new ForbiddenException();
    }
    return true;
  }
}
