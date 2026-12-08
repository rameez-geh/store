import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction, Role } from '../src/generated/prisma/client.js';
import { createUser, resetDatabase, startApp, TestApp } from './helpers.js';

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
    await expect(users.update({ where: { id }, data: { role: Role.ADMIN } })).rejects.toThrow();
    await expect(users.update({ where: { id }, data: { isActive: false } })).rejects.toThrow();
    await expect(users.delete({ where: { id } })).rejects.toThrow();
    await expect(users.findUniqueOrThrow({ where: { id } })).resolves.toMatchObject({
      role: Role.SUPERADMIN,
      isActive: true,
    });
  });

  it('never promotes anyone to SUPERADMIN', async () => {
    const { id } = await createUser(app.prisma, Role.ADMIN);
    await expect(
      app.prisma.user.update({ where: { id }, data: { role: Role.SUPERADMIN } }),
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
});
