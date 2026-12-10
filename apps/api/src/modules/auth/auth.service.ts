import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuditAction, User } from '../../generated/prisma/client.js';
import { AuthUser } from '../../common/types/express-request.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { toSessionUser, WITH_PERMISSIONS } from '../users/public-user.js';
import { LOCK_DURATION_MS, MAX_FAILED_SIGN_INS } from './auth.constants.js';
import { hashPassword, verifyPassword } from './password.js';
import { SessionsService } from './sessions.service.js';

// One message for every sign-in failure, so callers cannot tell which check failed.
const invalidCredentials = () => new UnauthorizedException('Invalid email or password');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly audit: AuditService,
  ) {}

  async login(email: string, password: string, ip: string | undefined) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always verify, even for unknown, locked, or inactive accounts, to keep timing uniform.
    const passwordOk = await verifyPassword(user?.passwordHash, password);

    if (!user) {
      await this.audit.record(this.prisma, { action: AuditAction.LOGIN_FAILED, ip });
      throw invalidCredentials();
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.recordFailure(user, ip, 'locked', false);
      throw invalidCredentials();
    }
    if (!user.isActive) {
      await this.recordFailure(user, ip, 'inactive', false);
      throw invalidCredentials();
    }
    if (!passwordOk) {
      await this.recordFailure(user, ip, 'bad_password', true);
      throw invalidCredentials();
    }

    const issued = await this.prisma.$transaction(async (tx) => {
      const fresh = await tx.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null },
        include: WITH_PERMISSIONS,
      });
      await this.audit.record(tx, { action: AuditAction.LOGIN_SUCCEEDED, actorId: user.id, ip });
      return { ...(await this.sessions.start(tx, user.id)), user: fresh };
    });
    return { ...issued, user: toSessionUser(issued.user) };
  }

  private async recordFailure(user: User, ip: string | undefined, reason: string, counts: boolean) {
    await this.prisma.$transaction(async (tx) => {
      await this.audit.record(tx, {
        action: AuditAction.LOGIN_FAILED,
        actorId: user.id,
        ip,
        metadata: { reason },
      });
      if (!counts) {
        return;
      }
      const { failedLoginCount } = await tx.user.update({
        where: { id: user.id },
        data: { failedLoginCount: { increment: 1 } },
      });
      if (failedLoginCount >= MAX_FAILED_SIGN_INS) {
        const lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
        await tx.user.update({
          where: { id: user.id },
          data: { failedLoginCount: 0, lockedUntil },
        });
        await this.audit.record(tx, {
          action: AuditAction.ACCOUNT_LOCKED,
          targetUserId: user.id,
          ip,
          metadata: { until: lockedUntil.toISOString(), minutes: LOCK_DURATION_MS / 60_000 },
        });
      }
    });
  }

  async refresh(refreshToken: string | undefined, ip: string | undefined) {
    if (!refreshToken) {
      throw new UnauthorizedException();
    }
    const { userId, ...issued } = await this.sessions.rotate(refreshToken, ip);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: WITH_PERMISSIONS,
    });
    return { ...issued, user: toSessionUser(user) };
  }

  // Idempotent: an unknown or already-revoked token is not an error.
  async logout(refreshToken: string | undefined, ip: string | undefined): Promise<void> {
    const session = refreshToken
      ? await this.sessions.findActiveByRefreshToken(refreshToken)
      : null;
    if (!session) {
      return;
    }
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.revoke(tx, { id: session.id });
      await this.audit.record(tx, { action: AuditAction.LOGOUT, actorId: session.userId, ip });
    });
  }

  async logoutAll(user: AuthUser, ip: string | undefined): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.revoke(tx, { userId: user.id });
      await this.audit.record(tx, { action: AuditAction.LOGOUT_ALL, actorId: user.id, ip });
    });
  }

  async me(user: AuthUser) {
    return toSessionUser(
      await this.prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        include: WITH_PERMISSIONS,
      }),
    );
  }

  // Keeps the current session and ends every other one.
  async changePassword(user: AuthUser, current: string, next: string, ip: string | undefined) {
    const stored = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await verifyPassword(stored.passwordHash, current))) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (current === next) {
      throw new BadRequestException('New password must differ from the current one');
    }
    const passwordHash = await hashPassword(next);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash, mustChangePassword: false },
      });
      await this.sessions.revoke(tx, { userId: user.id, id: { not: user.sessionId } });
      await this.audit.record(tx, { action: AuditAction.PASSWORD_CHANGED, actorId: user.id, ip });
    });
  }
}
