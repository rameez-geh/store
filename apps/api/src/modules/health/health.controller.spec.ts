import { describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';
import { PrismaService } from '../../database/prisma.service.js';

describe('HealthController', () => {
  it('reports liveness without database access', () => {
    const controller = new HealthController({} as PrismaService);
    expect(controller.live()).toEqual({ status: 'ok' });
  });

  it('reports readiness when the database responds', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    } as unknown as PrismaService;
    const controller = new HealthController(prisma);

    await expect(controller.ready()).resolves.toEqual({
      status: 'ok',
      database: 'ok',
    });
  });
});
