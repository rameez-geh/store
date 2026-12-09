import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction } from '../src/generated/prisma/client.js';
import { createUser, resetDatabase, Role, roleId, startApp, type TestApp } from './helpers.js';

// The last line of defence: these hold even if a service check is missed.
describe('database constraints', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(() => resetDatabase(app.prisma));

  it('allows only one SUPERADMIN', async () => {
    await createUser(app.prisma, Role.SUPERADMIN);
    await expect(createUser(app.prisma, Role.SUPERADMIN)).rejects.toThrow();
  });

  it('never lets the SUPERADMIN be demoted, deactivated, or deleted', async () => {
    const { id } = await createUser(app.prisma, Role.SUPERADMIN);
    const users = app.prisma.user;
    const admin = await roleId(app.prisma, Role.ADMIN);
    await expect(users.update({ where: { id }, data: { roleId: admin } })).rejects.toThrow();
    await expect(users.update({ where: { id }, data: { isActive: false } })).rejects.toThrow();
    await expect(users.delete({ where: { id } })).rejects.toThrow();
    await expect(
      users.findUniqueOrThrow({ where: { id }, include: { role: true } }),
    ).resolves.toMatchObject({ isActive: true, role: { key: Role.SUPERADMIN } });
  });

  it('never promotes anyone to SUPERADMIN', async () => {
    const { id } = await createUser(app.prisma, Role.ADMIN);
    const system = await roleId(app.prisma, Role.SUPERADMIN);
    await expect(
      app.prisma.user.update({ where: { id }, data: { roleId: system } }),
    ).rejects.toThrow();
  });

  it('rejects emails that are not trimmed and lowercase', async () => {
    await expect(
      createUser(app.prisma, Role.TECHNICIAN, { email: 'Mixed@Store.test' }),
    ).rejects.toThrow();
  });

  it('keeps the audit log append-only', async () => {
    const { id } = await app.prisma.auditLog.create({ data: { action: AuditAction.LOGOUT } });
    const audit = app.prisma.auditLog;
    await expect(
      audit.update({ where: { id }, data: { action: AuditAction.LOGIN_SUCCEEDED } }),
    ).rejects.toThrow();
    await expect(audit.delete({ where: { id } })).rejects.toThrow();
  });

  it('protects the system role and keeps ranks and names unique', async () => {
    const roles = app.prisma.role;
    const system = await roleId(app.prisma, Role.SUPERADMIN);
    await expect(roles.update({ where: { id: system }, data: { name: 'Boss' } })).rejects.toThrow();
    await expect(roles.delete({ where: { id: system } })).rejects.toThrow();
    // Only the fixed system role may be isSystem or rank 0.
    await expect(roles.create({ data: { name: 'Fake', rank: 0 } })).rejects.toThrow();
    await expect(
      roles.create({ data: { name: 'Fake', rank: 5, isSystem: true } }),
    ).rejects.toThrow();
    // Rank and name (ignoring case) are unique.
    await expect(roles.create({ data: { name: 'Another', rank: 10 } })).rejects.toThrow();
    await expect(roles.create({ data: { name: 'ADMIN', rank: 11 } })).rejects.toThrow();
  });
});
