import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';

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

  async list(limit: number, offset: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: { actor: PERSON, targetUser: PERSON },
      }),
      this.prisma.auditLog.count(),
    ]);
    return { items, total };
  }
}
