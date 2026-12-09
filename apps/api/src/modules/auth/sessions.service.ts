import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomBytes } from 'node:crypto';
import { AuditAction, Prisma } from '../../generated/prisma/client.js';
import { AuthUser } from '../../common/types/express-request.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { SESSION_LIFETIME_MS } from './auth.constants.js';
import { permissionsFor } from './permissions.js';

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
}

interface AccessPayload {
  sub: string;
  sid: string;
}

@Injectable()
export class SessionsService {
  private readonly refreshKey: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    config: ConfigService,
  ) {
    this.refreshKey = config.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  // Refresh tokens are 256-bit random values; only an HMAC of them is stored.
  private hash(token: string): string {
    return createHmac('sha256', this.refreshKey).update(token).digest('hex');
  }

  private async issueRefreshToken(tx: Prisma.TransactionClient, sessionId: string) {
    const refreshToken = randomBytes(32).toString('base64url');
    await tx.refreshToken.create({ data: { sessionId, tokenHash: this.hash(refreshToken) } });
    return refreshToken;
  }

  private signAccess(userId: string, sessionId: string): Promise<string> {
    return this.jwt.signAsync({ sid: sessionId }, { subject: userId });
  }

  async start(tx: Prisma.TransactionClient, userId: string): Promise<IssuedSession> {
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
    const session = await tx.session.create({ data: { userId, expiresAt } });
    return {
      accessToken: await this.signAccess(userId, session.id),
      refreshToken: await this.issueRefreshToken(tx, session.id),
      expiresAt,
    };
  }

  // Rotates a refresh token. Presenting an already-used token revokes the whole session.
  async rotate(
    refreshToken: string,
    ip: string | undefined,
  ): Promise<IssuedSession & { userId: string }> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(refreshToken) },
      include: { session: { include: { user: true } } },
    });
    const session = stored?.session;
    if (
      !stored ||
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      throw new UnauthorizedException();
    }

    const rotated = await this.prisma.$transaction(async (tx) => {
      // Conditional update: of two concurrent uses, only one can win.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: stored.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (claimed.count === 0) {
        await this.revoke(tx, { id: session.id });
        await this.audit.record(tx, {
          action: AuditAction.REFRESH_TOKEN_REUSED,
          actorId: session.userId,
          ip,
        });
        return null;
      }
      return {
        refreshToken: await this.issueRefreshToken(tx, session.id),
        accessToken: await this.signAccess(session.userId, session.id),
      };
    });
    if (!rotated) {
      throw new UnauthorizedException();
    }
    return { ...rotated, expiresAt: session.expiresAt, userId: session.userId };
  }

  // Returns the session a refresh token belongs to, if it is still active.
  async findActiveByRefreshToken(refreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(refreshToken) },
      include: { session: true },
    });
    const session = stored?.session;
    return session && !session.revokedAt && session.expiresAt > new Date() ? session : null;
  }

  async revoke(tx: Prisma.TransactionClient, where: Prisma.SessionWhereInput): Promise<void> {
    await tx.session.updateMany({
      where: { ...where, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // ADR 0005: every request re-checks the session and the user, so revocation is instant.
  async authenticate(accessToken: string): Promise<AuthUser | null> {
    let payload: AccessPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessPayload>(accessToken);
    } catch {
      return null;
    }
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: { include: { role: { include: { permissions: true } } } } },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      return null;
    }
    const { id, email, name, role, mustChangePassword } = session.user;
    return {
      id,
      email,
      name,
      role: {
        id: role.id,
        key: role.key,
        name: role.name,
        rank: role.rank,
        isSystem: role.isSystem,
      },
      permissions: permissionsFor(role),
      mustChangePassword,
      sessionId: session.id,
    };
  }
}
