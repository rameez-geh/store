import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, Prisma, Role } from '../../generated/prisma/client.js';
import { AuthUser } from '../../common/types/express-request.js';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { hashPassword } from '../auth/password.js';
import { ADMIN_ROLE_KEY, SYSTEM_ROLE_ID } from '../auth/permissions.js';
import { SessionsService } from '../auth/sessions.service.js';
import { toPublicUser, WITH_ROLE } from './public-user.js';
import { outranks } from './rank.js';
import { CreateUserDto, UpdateUserDto } from './users.dto.js';

type Ip = string | undefined;
type UserWithRole = Prisma.UserGetPayload<{ include: typeof WITH_ROLE }>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly audit: AuditService,
  ) {}

  // The SUPERADMIN is invisible to every other role.
  async list(actor: AuthUser) {
    const users = await this.prisma.user.findMany({
      where: actor.role.isSystem ? {} : { role: { isSystem: false } },
      orderBy: [{ name: 'asc' }, { email: 'asc' }],
      include: WITH_ROLE,
    });
    return users.map(toPublicUser);
  }

  async create(actor: AuthUser, dto: CreateUserDto, ip: Ip) {
    const role = await this.assignableRole(actor, dto.roleId);
    const passwordHash = await hashPassword(dto.password);
    const user = await this.uniqueEmail(() =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: { email: dto.email, name: dto.name, roleId: role.id, passwordHash },
          include: WITH_ROLE,
        });
        await this.audit.record(tx, {
          action: AuditAction.USER_CREATED,
          actorId: actor.id,
          targetUserId: created.id,
          ip,
          metadata: { role: role.name },
        });
        return created;
      }),
    );
    return toPublicUser(user);
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto, ip: Ip) {
    const target = await this.findManageable(actor, id);
    const changes: Record<string, { from: string; to: string }> = {};
    for (const field of ['email', 'name'] as const) {
      const to = dto[field];
      if (to !== undefined && to !== target[field]) {
        changes[field] = { from: target[field], to };
      }
    }
    let newRole: Role | undefined;
    if (dto.roleId && dto.roleId !== target.roleId) {
      newRole = await this.assignableRole(actor, dto.roleId);
      changes.role = { from: target.role.name, to: newRole.name };
    }
    if (Object.keys(changes).length === 0) {
      return toPublicUser(target);
    }
    const user = await this.uniqueEmail(() =>
      this.prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
          where: { id },
          data: { email: dto.email, name: dto.name, roleId: newRole?.id },
          include: WITH_ROLE,
        });
        await this.audit.record(tx, {
          action: AuditAction.USER_UPDATED,
          actorId: actor.id,
          targetUserId: id,
          ip,
          metadata: { changes },
        });
        return updated;
      }),
    );
    return toPublicUser(user);
  }

  async deactivate(actor: AuthUser, id: string, ip: Ip) {
    const target = await this.findManageable(actor, id);
    const user = await this.prisma.$transaction(async (tx) => {
      if (target.role.key === ADMIN_ROLE_KEY && target.isActive) {
        const activeAdmins = await tx.user.count({
          where: { isActive: true, role: { key: ADMIN_ROLE_KEY } },
        });
        if (activeAdmins <= 1) {
          throw new ConflictException('The last active ADMIN cannot be deactivated');
        }
      }
      const updated = await tx.user.update({
        where: { id },
        data: { isActive: false },
        include: WITH_ROLE,
      });
      await this.sessions.revoke(tx, { userId: id });
      await this.audit.record(tx, {
        action: AuditAction.USER_DEACTIVATED,
        actorId: actor.id,
        targetUserId: id,
        ip,
      });
      return updated;
    });
    return toPublicUser(user);
  }

  async reactivate(actor: AuthUser, id: string, ip: Ip) {
    const target = await this.findManageable(actor, id);
    if (!target.role.isActive) {
      throw new ConflictException('The role of this user is deactivated');
    }
    return this.change(actor, id, { isActive: true }, AuditAction.USER_REACTIVATED, ip);
  }

  async unlock(actor: AuthUser, id: string, ip: Ip) {
    await this.findManageable(actor, id);
    return this.change(
      actor,
      id,
      { failedLoginCount: 0, lockedUntil: null },
      AuditAction.USER_UNLOCKED,
      ip,
    );
  }

  // The user must choose a new password at next sign-in; every existing session ends.
  async resetPassword(actor: AuthUser, id: string, password: string, ip: Ip): Promise<void> {
    await this.findManageable(actor, id);
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { passwordHash, mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
      });
      await this.sessions.revoke(tx, { userId: id });
      await this.audit.record(tx, {
        action: AuditAction.PASSWORD_RESET,
        actorId: actor.id,
        targetUserId: id,
        ip,
      });
    });
  }

  async revokeSessions(actor: AuthUser, id: string, ip: Ip): Promise<void> {
    await this.findManageable(actor, id);
    await this.prisma.$transaction(async (tx) => {
      await this.sessions.revoke(tx, { userId: id });
      await this.audit.record(tx, {
        action: AuditAction.SESSIONS_REVOKED,
        actorId: actor.id,
        targetUserId: id,
        ip,
      });
    });
  }

  // Server-side bootstrap only (src/cli/superadmin.ts). Never reachable over HTTP.
  async createSuperadmin(email: string, name: string, password: string) {
    if (await this.prisma.user.findFirst({ where: { roleId: SYSTEM_ROLE_ID } })) {
      throw new ConflictException('A SUPERADMIN already exists');
    }
    const passwordHash = await hashPassword(password);
    return this.uniqueEmail(() =>
      this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, name, roleId: SYSTEM_ROLE_ID, passwordHash },
          include: WITH_ROLE,
        });
        await this.audit.record(tx, {
          action: AuditAction.SUPERADMIN_CREATED,
          targetUserId: user.id,
        });
        return toPublicUser(user);
      }),
    );
  }

  async resetSuperadminPassword(password: string) {
    const superadmin = await this.prisma.user.findFirst({
      where: { roleId: SYSTEM_ROLE_ID },
      include: WITH_ROLE,
    });
    if (!superadmin) {
      throw new NotFoundException('No SUPERADMIN exists yet');
    }
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: superadmin.id },
        data: { passwordHash, mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
      });
      await this.sessions.revoke(tx, { userId: superadmin.id });
      await this.audit.record(tx, {
        action: AuditAction.SUPERADMIN_PASSWORD_RESET,
        targetUserId: superadmin.id,
      });
    });
    return toPublicUser(superadmin);
  }

  private async change(
    actor: AuthUser,
    id: string,
    data: Prisma.UserUpdateInput,
    action: AuditAction,
    ip: Ip,
  ) {
    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id }, data, include: WITH_ROLE });
      await this.audit.record(tx, { action, actorId: actor.id, targetUserId: id, ip });
      return updated;
    });
    return toPublicUser(user);
  }

  // A role the actor may hand out: it must exist, be active, and rank below the actor.
  private async assignableRole(actor: AuthUser, roleId: string): Promise<Role> {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role || !role.isActive) {
      throw new BadRequestException('Unknown role');
    }
    if (!outranks(actor.role.rank, role.rank)) {
      throw new ForbiddenException();
    }
    return role;
  }

  // The SUPERADMIN does not exist for anyone else (404); anyone at or above the actor's rank is 403.
  private async findManageable(actor: AuthUser, id: string): Promise<UserWithRole> {
    const user = await this.prisma.user.findUnique({ where: { id }, include: WITH_ROLE });
    if (!user || (user.role.isSystem && !actor.role.isSystem)) {
      throw new NotFoundException('User not found');
    }
    if (!outranks(actor.role.rank, user.role.rank)) {
      throw new ForbiddenException();
    }
    return user;
  }

  private async uniqueEmail<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email already in use');
      }
      throw error;
    }
  }
}
