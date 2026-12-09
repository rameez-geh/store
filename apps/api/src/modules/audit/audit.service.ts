import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '../../generated/prisma/client.js';
import { AuthUser } from '../../common/types/express-request.js';
import { PrismaService } from '../../database/prisma.service.js';
import { actionsIn, ActivityCategory, categoryOf, readableCategories } from './activity.js';

export interface AuditEntry {
  action: AuditAction;
  actorId?: string | null;
  targetUserId?: string | null;
  ip?: string | null;
  // Never put passwords, hashes, tokens, or request bodies here.
  metadata?: Prisma.InputJsonValue;
}

const PERSON = { select: { id: true, email: true, name: true } } as const;

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  // Pass the caller's transaction so the audit row commits or rolls back with the change.
  async record(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
    await tx.auditLog.create({ data: entry });
  }

  // What a viewer may see (ADR 0007): categories their role is allowed to read, and only entries
  // done by their own rank or less powerful. An entry without an actor is ranked by the user it
  // concerns. Entries with neither, and anything involving the SUPERADMIN, are SUPERADMIN-only.
  private visibleTo(viewer: AuthUser, requested?: ActivityCategory): Prisma.AuditLogWhereInput {
    const categories = readableCategories(viewer.permissions).filter(
      (c) => !requested || c === requested,
    );
    const actions = categories.flatMap(actionsIn);
    if (viewer.role.isSystem) {
      return { action: { in: actions } };
    }
    const rank = viewer.role.rank;
    return {
      action: { in: actions },
      AND: [
        { OR: [{ actorId: null }, { actor: { role: { rank: { gte: rank } } } }] },
        { OR: [{ targetUserId: null }, { targetUser: { role: { isSystem: false } } }] },
        { OR: [{ actorId: { not: null } }, { targetUser: { role: { rank: { gte: rank } } } }] },
      ],
    };
  }

  async list(viewer: AuthUser, limit: number, offset: number, category?: ActivityCategory) {
    const where = this.visibleTo(viewer, category);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: { actor: PERSON, targetUser: PERSON },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items: items.map((i) => ({ ...i, category: categoryOf(i.action) })), total };
  }
}
