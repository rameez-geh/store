import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction } from '../src/generated/prisma/client.js';
import {
  createUser,
  PASSWORD,
  resetDatabase,
  Role,
  roleId,
  signIn,
  startApp,
  type TestApp,
} from './helpers.js';

type Entry = { action: string; category: string };

describe('activity log', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(() => resetDatabase(app.prisma));

  const actions = (body: { items: Entry[] }) => body.items.map((i) => i.action).sort();

  it('is readable by every default role and by nobody who is signed out', async () => {
    expect((await app.call('GET', '/audit-logs')).status).toBe(401);
    for (const role of Object.values(Role)) {
      const user = await createUser(app.prisma, role);
      const { token } = await signIn(app, user.email);
      expect((await app.call('GET', '/audit-logs', { token })).status, role).toBe(200);
    }
  });

  it('needs an activity permission from the matrix', async () => {
    const user = await createUser(app.prisma, Role.TECHNICIAN);
    const { token } = await signIn(app, user.email);
    await app.prisma.rolePermission.deleteMany({ where: { role: { key: Role.TECHNICIAN } } });
    expect((await app.call('GET', '/audit-logs', { token })).status).toBe(403);
  });

  it('never records passwords, hashes, or tokens', async () => {
    const admin = await createUser(app.prisma, Role.ADMIN);
    const session = await signIn(app, admin.email);
    const rotated = await app.call('POST', '/auth/refresh', { refresh: session.refresh });
    await app.call('POST', '/auth/login', {
      body: { email: admin.email, password: 'Wrong-pass-77' },
    });
    const created = await app.call('POST', '/users', {
      token: session.token,
      body: {
        email: 'new@store.test',
        name: 'New',
        roleId: await roleId(app.prisma, Role.STOREKEEPER),
        password: 'Initial-pass-88',
      },
    });
    await app.call('POST', `/users/${created.body.id}/reset-password`, {
      token: session.token,
      body: { password: 'Reset-pass-99' },
    });
    await app.call('POST', '/auth/change-password', {
      token: rotated.body.accessToken,
      body: { currentPassword: PASSWORD, newPassword: 'Changed-pass-66' },
    });

    const res = await app.call('GET', '/audit-logs?limit=200', { token: rotated.body.accessToken });
    expect(res.status).toBe(200);
    expect(actions(res.body)).toEqual([
      'LOGIN_FAILED',
      'LOGIN_SUCCEEDED',
      'PASSWORD_CHANGED',
      'PASSWORD_RESET',
      'USER_CREATED',
    ]);
    const dump = JSON.stringify(res.body);
    for (const secret of [
      PASSWORD,
      'Wrong-pass-77',
      'Initial-pass-88',
      'Reset-pass-99',
      'Changed-pass-66',
      session.refresh,
      rotated.refresh!,
      session.token,
      '$argon2',
      'passwordHash',
    ]) {
      expect(dump).not.toContain(secret);
    }
  });

  it('pages newest first and bounds the page size', async () => {
    const user = await createUser(app.prisma, Role.MANAGER);
    for (let i = 0; i < 3; i++) await signIn(app, user.email);
    const { token } = await signIn(app, user.email);

    const page = await app.call('GET', '/audit-logs?limit=2', { token });
    expect(page.body.items).toHaveLength(2);
    expect(page.body.total).toBe(4);
    const [newer, older] = page.body.items.map((i: { createdAt: string }) =>
      Date.parse(i.createdAt),
    );
    expect(newer).toBeGreaterThanOrEqual(older);
    expect(page.body.items[0].actor).toEqual({ id: user.id, email: user.email, name: user.name });

    expect((await app.call('GET', '/audit-logs?limit=201', { token })).status).toBe(400);
    expect((await app.call('GET', '/audit-logs?offset=-1', { token })).status).toBe(400);
  });

  describe('context kept for later investigation', () => {
    it('records who and what at the time, so later renames cannot rewrite history', async () => {
      const admin = await createUser(app.prisma, Role.ADMIN);
      const tech = await createUser(app.prisma, Role.TECHNICIAN, { name: 'Old Name' });
      const { token } = await signIn(app, admin.email);
      const manager = await roleId(app.prisma, Role.MANAGER);

      await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { name: 'New Name', roleId: manager },
      });
      await app.call('PATCH', `/users/${tech.id}/deactivate`, { token });
      // Rename again and rename the admin: the older entries must keep what was true then.
      await app.prisma.user.update({ where: { id: tech.id }, data: { name: 'Third Name' } });
      await app.prisma.user.update({ where: { id: admin.id }, data: { name: 'Renamed Admin' } });

      const { body } = await app.call('GET', '/audit-logs?limit=50&category=users', { token });
      type Item = { action: string; ip: string | null; metadata: Record<string, unknown> };
      const byAction = (a: string) => body.items.find((i: Item) => i.action === a) as Item;

      const updated = byAction('USER_UPDATED');
      expect(updated.metadata).toEqual({
        changes: {
          name: { from: 'Old Name', to: 'New Name' },
          role: { from: 'Technician', to: 'Manager' },
        },
        actor: { name: `${Role.ADMIN} user`, email: admin.email, role: 'Admin' },
        target: { name: 'New Name', email: tech.email, role: 'Manager' },
      });
      expect(updated.ip).toBeTruthy();

      const deactivated = byAction('USER_DEACTIVATED');
      expect(deactivated.metadata).toMatchObject({
        actor: { name: `${Role.ADMIN} user` },
        target: { name: 'New Name', email: tech.email },
      });
    });

    it('records the reason for a failed sign-in and until when a lock lasts', async () => {
      const admin = await createUser(app.prisma, Role.ADMIN);
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      for (let i = 0; i < 5; i++) {
        await app.call('POST', '/auth/login', {
          body: { email: tech.email, password: 'Wrong-pass-1' },
        });
      }
      const { token } = await signIn(app, admin.email);
      const { body } = await app.call('GET', '/audit-logs?limit=50&category=security', { token });
      type Item = { action: string; metadata: Record<string, unknown> };
      const failed = body.items.find((i: Item) => i.action === 'LOGIN_FAILED') as Item;
      expect(failed.metadata).toMatchObject({
        reason: 'bad_password',
        actor: { email: tech.email },
      });
      const locked = body.items.find((i: Item) => i.action === 'ACCOUNT_LOCKED') as Item;
      expect(locked.metadata).toMatchObject({ minutes: 15, target: { email: tech.email } });
      expect(Date.parse(locked.metadata.until as string)).toBeGreaterThan(Date.now());
    });

    it('records role and permission changes with before and after', async () => {
      const boss = await createUser(app.prisma, Role.SUPERADMIN);
      const { token } = await signIn(app, boss.email);
      const id = await roleId(app.prisma, Role.STOREKEEPER);
      await app.call('PATCH', `/roles/${id}`, { token, body: { name: 'Store clerk', rank: 35 } });
      await app.call('PUT', `/roles/${id}/permissions`, {
        token,
        body: { permissions: ['users.read'] },
      });
      const { body } = await app.call('GET', '/audit-logs?limit=50&category=users', { token });
      type Item = { action: string; metadata: Record<string, unknown> };
      const updated = body.items.find((i: Item) => i.action === 'ROLE_UPDATED') as Item;
      expect(updated.metadata).toMatchObject({
        role: 'Store clerk',
        changes: { name: { from: 'Storekeeper', to: 'Store clerk' }, rank: { from: 30, to: 35 } },
      });
      const perms = body.items.find((i: Item) => i.action === 'PERMISSIONS_CHANGED') as Item;
      expect(perms.metadata).toMatchObject({
        role: 'Store clerk',
        added: ['users.read'],
        removed: ['activity.read.security', 'activity.read.users'],
      });
    });
  });
  describe('what each viewer sees (rank and superadmin rules)', () => {
    // One entry per person, so each viewer's slice is easy to read.
    async function seed() {
      const people = {
        superadmin: await createUser(app.prisma, Role.SUPERADMIN),
        admin: await createUser(app.prisma, Role.ADMIN),
        manager: await createUser(app.prisma, Role.MANAGER),
        technician: await createUser(app.prisma, Role.TECHNICIAN),
      };
      const log = (actorId: string | null, targetUserId: string | null, action: AuditAction) =>
        app.prisma.auditLog.create({ data: { actorId, targetUserId, action } });
      await log(people.superadmin.id, null, AuditAction.LOGIN_SUCCEEDED);
      await log(people.admin.id, null, AuditAction.LOGIN_SUCCEEDED);
      await log(people.manager.id, null, AuditAction.LOGIN_SUCCEEDED);
      await log(people.technician.id, null, AuditAction.LOGIN_SUCCEEDED);
      await log(people.superadmin.id, people.admin.id, AuditAction.USER_CREATED);
      await log(people.admin.id, people.technician.id, AuditAction.USER_CREATED);
      await log(null, null, AuditAction.LOGIN_FAILED); // unknown email
      await log(null, people.technician.id, AuditAction.ACCOUNT_LOCKED);
      await log(null, people.superadmin.id, AuditAction.SUPERADMIN_PASSWORD_RESET);
      return people;
    }

    const seen = async (user: { email: string }, query = '') => {
      const { token } = await signIn(app, user.email);
      const res = await app.call('GET', `/audit-logs?limit=200${query}`, { token });
      return res.body as { items: (Entry & { actor: { id: string } | null })[]; total: number };
    };

    it('shows the SUPERADMIN everything', async () => {
      const { superadmin } = await seed();
      const body = await seen(superadmin);
      // 9 seeded entries plus the SUPERADMIN's own sign-in just now.
      expect(body.total).toBe(10);
    });

    it('shows an ADMIN entries by admins and below, never the SUPERADMIN or unattributed ones', async () => {
      const { admin, superadmin } = await seed();
      const body = await seen(admin);
      // The admin's seeded and just-now sign-ins, manager and technician sign-ins, the user the
      // admin created, the technician's lock. Not: superadmin sign-in, "superadmin created admin",
      // unknown-email failure, superadmin password reset.
      expect(body.total).toBe(6);
      expect(JSON.stringify(body)).not.toContain(superadmin.email);
      expect(body.items.some((i) => i.action === 'SUPERADMIN_PASSWORD_RESET')).toBe(false);
    });

    it('shows a MANAGER only entries by managers and below', async () => {
      const { manager, admin } = await seed();
      const body = await seen(manager);
      expect(body.items.every((i) => i.actor?.id !== admin.id)).toBe(true);
      // The manager's seeded and just-now sign-ins, the technician's sign-in and lock.
      expect(body.total).toBe(4);
    });

    it('limits a category to roles that hold its permission', async () => {
      const { admin } = await seed();
      await app.prisma.rolePermission.deleteMany({
        where: { role: { key: Role.ADMIN }, permission: 'activity.read.security' },
      });
      const body = await seen(admin);
      expect(body.items.every((i) => i.category === 'users')).toBe(true);
      expect(body.total).toBe(1);

      const none = await seen(admin, '&category=security');
      expect(none.total).toBe(0);
    });

    it('filters by category and rejects unknown ones', async () => {
      const { superadmin } = await seed();
      const security = await seen(superadmin, '&category=security');
      expect(security.items.every((i) => i.category === 'security')).toBe(true);
      const { token } = await signIn(app, superadmin.email);
      expect((await app.call('GET', '/audit-logs?category=nope', { token })).status).toBe(400);
    });
  });
});
