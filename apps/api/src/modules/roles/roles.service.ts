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
import { isPermission, PERMISSIONS, permissionsFor, type Permission } from '../auth/permissions.js';
import { toPublicRole } from '../users/public-user.js';
import { CreateRoleDto, UpdateRoleDto } from './roles.dto.js';

type Ip = string | undefined;

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // Anyone who can pick a role for a user may list roles. The system role is hidden from them.
  async list(viewer: AuthUser) {
    const roles = await this.prisma.role.findMany({
      where: viewer.role.isSystem ? {} : { isSystem: false },
      orderBy: { rank: 'asc' },
      include: { _count: { select: { users: { where: { isActive: true } } } } },
    });
    return roles.map((r) => ({ ...toPublicRole(r), activeUsers: r._count.users }));
  }

  // The whole matrix: every permission, and what each role holds.
  async matrix() {
    const roles = await this.prisma.role.findMany({
      orderBy: { rank: 'asc' },
      include: { permissions: true },
    });
    return {
      permissions: Object.entries(PERMISSIONS).map(([key, { group, locked }]) => ({
        key,
        group,
        locked,
      })),
      roles: roles.map((r) => ({ ...toPublicRole(r), permissions: permissionsFor(r) })),
    };
  }

  async create(actor: AuthUser, dto: CreateRoleDto, ip: Ip) {
    const role = await this.uniqueRole(() =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.role.create({
          data: { name: dto.name, nameAr: dto.nameAr || null, rank: dto.rank },
        });
        await this.record(tx, actor, AuditAction.ROLE_CREATED, created, ip);
        return created;
      }),
    );
    return toPublicRole(role);
  }

  async update(actor: AuthUser, id: string, dto: UpdateRoleDto, ip: Ip) {
    const role = await this.findEditable(id);
    const changes: Record<string, { from: string | number | null; to: string | number | null }> =
      {};
    const next = {
      name: dto.name,
      nameAr: dto.nameAr === undefined ? undefined : dto.nameAr || null,
      rank: dto.rank,
    };
    for (const field of ['name', 'nameAr', 'rank'] as const) {
      if (next[field] !== undefined && next[field] !== role[field]) {
        changes[field] = { from: role[field], to: next[field] };
      }
    }
    if (Object.keys(changes).length === 0) {
      return toPublicRole(role);
    }
    const updated = await this.uniqueRole(() =>
      this.prisma.$transaction(async (tx) => {
        const saved = await tx.role.update({ where: { id }, data: next });
        await this.record(tx, actor, AuditAction.ROLE_UPDATED, saved, ip, { changes });
        return saved;
      }),
    );
    return toPublicRole(updated);
  }

  // Roles are never deleted. A role in use by an active user cannot be switched off.
  async deactivate(actor: AuthUser, id: string, ip: Ip) {
    const role = await this.findEditable(id);
    const updated = await this.prisma.$transaction(async (tx) => {
      if (await tx.user.count({ where: { roleId: id, isActive: true } })) {
        throw new ConflictException('Role still has active users');
      }
      const saved = await tx.role.update({ where: { id }, data: { isActive: false } });
      await this.record(tx, actor, AuditAction.ROLE_DEACTIVATED, role, ip);
      return saved;
    });
    return toPublicRole(updated);
  }

  async reactivate(actor: AuthUser, id: string, ip: Ip) {
    await this.findEditable(id);
    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.role.update({ where: { id }, data: { isActive: true } });
      await this.record(tx, actor, AuditAction.ROLE_REACTIVATED, saved, ip);
      return saved;
    });
    return toPublicRole(updated);
  }

  // Replaces the role's permissions. Takes effect on each user's next request (ADR 0005).
  async setPermissions(actor: AuthUser, id: string, requested: string[], ip: Ip) {
    const role = await this.findEditable(id);
    const wanted = new Set<Permission>();
    for (const key of requested) {
      if (!isPermission(key)) throw new BadRequestException(`Unknown permission: ${key}`);
      if (PERMISSIONS[key].locked) {
        throw new BadRequestException(`Permission cannot be granted to a role: ${key}`);
      }
      wanted.add(key);
    }
    const current = new Set(
      (await this.prisma.rolePermission.findMany({ where: { roleId: id } })).map(
        (p) => p.permission,
      ),
    );
    const added = [...wanted].filter((p) => !current.has(p));
    const removed = [...current].filter((p) => !wanted.has(p as Permission));
    if (added.length || removed.length) {
      await this.prisma.$transaction(async (tx) => {
        await tx.rolePermission.deleteMany({ where: { roleId: id, permission: { in: removed } } });
        await tx.rolePermission.createMany({
          data: added.map((permission) => ({ roleId: id, permission })),
        });
        await this.record(tx, actor, AuditAction.PERMISSIONS_CHANGED, role, ip, {
          added,
          removed,
        });
      });
    }
    return { permissions: [...wanted] };
  }

  private record(
    tx: Prisma.TransactionClient,
    actor: AuthUser,
    action: AuditAction,
    role: Role,
    ip: Ip,
    extra: Record<string, Prisma.InputJsonValue> = {},
  ) {
    return this.audit.record(tx, {
      action,
      actorId: actor.id,
      ip,
      metadata: {
        roleId: role.id,
        role: role.name,
        nameAr: role.nameAr ?? '',
        rank: role.rank,
        ...extra,
      },
    });
  }

  // The SUPERADMIN role is fixed: it cannot be edited, switched off, or given a matrix.
  private async findEditable(id: string): Promise<Role> {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new ForbiddenException('The Super admin role cannot be changed');
    return role;
  }

  private async uniqueRole<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Role name or rank already in use');
      }
      throw error;
    }
  }
}
