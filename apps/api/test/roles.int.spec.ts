import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction } from '../src/generated/prisma/client.js';
import {
  createUser,
  resetDatabase,
  Role,
  roleId,
  signIn,
  startApp,
  type RoleKey,
  type TestApp,
} from './helpers.js';

const ROLE_ENDPOINTS = (id: string) => [
  { method: 'GET', path: '/roles/matrix', ok: 200 },
  { method: 'POST', path: '/roles', body: { name: 'Auditor', rank: 25 }, ok: 201 },
  { method: 'PATCH', path: `/roles/${id}`, body: { name: 'Renamed' }, ok: 200 },
  { method: 'PUT', path: `/roles/${id}/permissions`, body: { permissions: [] }, ok: 200 },
  { method: 'PATCH', path: `/roles/${id}/deactivate`, ok: 200 },
  { method: 'PATCH', path: `/roles/${id}/reactivate`, ok: 200 },
];

describe('roles and the permission matrix', () => {
  let app: TestApp;
  let token: string;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(async () => {
    await resetDatabase(app.prisma);
    token = (await signIn(app, (await createUser(app.prisma, Role.SUPERADMIN)).email)).token;
  });

  const createRole = (body: object) => app.call('POST', '/roles', { token, body });

  it('only the SUPERADMIN can manage roles and the matrix', async () => {
    const target = await roleId(app.prisma, Role.TECHNICIAN);
    for (const key of Object.values(Role)) {
      await resetDatabase(app.prisma); // fresh state per actor: the endpoints are destructive
      const actor = await createUser(app.prisma, key as RoleKey);
      const session = await signIn(app, actor.email);
      for (const e of ROLE_ENDPOINTS(target)) {
        const res = await app.call(e.method, e.path, { token: session.token, body: e.body });
        expect(res.status, `${key} ${e.method} ${e.path}`).toBe(
          key === Role.SUPERADMIN ? e.ok : 403,
        );
      }
    }
  });

  it('seeds the built-in roles with ranks, Arabic names, and the default matrix', async () => {
    const { body } = await app.call('GET', '/roles/matrix', { token });
    const byKey = Object.fromEntries(body.roles.map((r: { key: string }) => [r.key, r]));
    expect(body.roles.map((r: { rank: number }) => r.rank)).toEqual([0, 10, 20, 30, 40]);
    expect(byKey.ADMIN.nameAr).toBe('مسؤول');
    expect(byKey.SUPERADMIN.permissions).toHaveLength(body.permissions.length);
    expect(byKey.MANAGER.permissions).toEqual(
      expect.arrayContaining(['users.read', 'activity.read.users']),
    );
    expect(byKey.MANAGER.permissions).not.toContain('users.create');
    expect(byKey.TECHNICIAN.permissions).not.toContain('roles.read');
  });

  describe('creating and editing roles', () => {
    it('creates a role with a unique rank, and the Arabic name stays empty until set', async () => {
      const res = await createRole({ name: ' Auditor ', rank: 25 });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Auditor', nameAr: null, rank: 25, isSystem: false });

      const named = await app.call('PATCH', `/roles/${res.body.id}`, {
        token,
        body: { nameAr: 'مدقق' },
      });
      expect(named.body.nameAr).toBe('مدقق');
      const cleared = await app.call('PATCH', `/roles/${res.body.id}`, {
        token,
        body: { nameAr: '' },
      });
      expect(cleared.body.nameAr).toBeNull();
    });

    it('starts with no permissions', async () => {
      const { body: role } = await createRole({ name: 'Auditor', rank: 25 });
      const { body } = await app.call('GET', '/roles/matrix', { token });
      expect(body.roles.find((r: { id: string }) => r.id === role.id).permissions).toEqual([]);
    });

    it('rejects a duplicate rank or name (ignoring case) with 409', async () => {
      await createRole({ name: 'Auditor', rank: 25 });
      expect((await createRole({ name: 'Other', rank: 25 })).status).toBe(409);
      expect((await createRole({ name: 'AUDITOR', rank: 26 })).status).toBe(409);
      expect((await createRole({ name: 'Admin', rank: 27 })).status).toBe(409);
    });

    it('validates the payload: rank 1 to 1000, name 1 to 50 characters', async () => {
      for (const body of [
        { name: 'X', rank: 0 },
        { name: 'X', rank: 1001 },
        { name: 'X', rank: 1.5 },
        { name: '   ', rank: 50 },
        { name: 'x'.repeat(51), rank: 50 },
        { name: 'X', rank: 50, isSystem: true },
      ]) {
        expect((await createRole(body)).status, JSON.stringify(body)).toBe(400);
      }
    });

    it('edits a built-in role, and records what changed', async () => {
      const id = await roleId(app.prisma, Role.STOREKEEPER);
      const res = await app.call('PATCH', `/roles/${id}`, { token, body: { rank: 35 } });
      expect(res.body.rank).toBe(35);
      const audit = await app.prisma.auditLog.findFirstOrThrow({
        where: { action: AuditAction.ROLE_UPDATED },
      });
      expect(audit.metadata).toMatchObject({ changes: { rank: { from: 30, to: 35 } } });
    });

    it('never changes the SUPERADMIN role', async () => {
      const id = await roleId(app.prisma, Role.SUPERADMIN);
      for (const e of ROLE_ENDPOINTS(id).slice(2)) {
        const res = await app.call(e.method, e.path, { token, body: e.body });
        expect(res.status, `${e.method} ${e.path}`).toBe(403);
      }
    });

    it('answers 404 for an unknown role and 400 for a malformed id', async () => {
      const unknown = '00000000-0000-4000-8000-0000000000ff';
      expect((await app.call('PATCH', `/roles/${unknown}`, { token, body: {} })).status).toBe(404);
      expect((await app.call('PATCH', '/roles/nope', { token, body: {} })).status).toBe(400);
    });
  });

  describe('deactivating roles', () => {
    it('is refused while an active user holds the role, and allowed once none does', async () => {
      const id = await roleId(app.prisma, Role.TECHNICIAN);
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const refused = await app.call('PATCH', `/roles/${id}/deactivate`, { token });
      expect(refused.status).toBe(409);

      await app.prisma.user.update({ where: { id: tech.id }, data: { isActive: false } });
      const done = await app.call('PATCH', `/roles/${id}/deactivate`, { token });
      expect(done.body.isActive).toBe(false);
    });

    it('cannot be assigned while off, and blocks reactivating its users', async () => {
      const { body: role } = await createRole({ name: 'Auditor', rank: 25 });
      const admin = await createUser(app.prisma, Role.ADMIN);
      const adminToken = (await signIn(app, admin.email)).token;
      await app.call('PATCH', `/roles/${role.id}/deactivate`, { token });

      const create = await app.call('POST', '/users', {
        token: adminToken,
        body: { email: 'a@store.test', name: 'A', roleId: role.id, password: 'Password-1234' },
      });
      expect(create.status).toBe(400);

      const holder = await createUser(app.prisma, Role.TECHNICIAN, { isActive: false });
      await app.prisma.user.update({ where: { id: holder.id }, data: { roleId: role.id } });
      const reactivate = await app.call('PATCH', `/users/${holder.id}/reactivate`, {
        token: adminToken,
      });
      expect(reactivate.status).toBe(409);
    });
  });

  describe('the permission matrix', () => {
    it('applies a change on the very next request', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const session = await signIn(app, tech.email);
      const id = await roleId(app.prisma, Role.TECHNICIAN);
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(403);

      const grant = await app.call('PUT', `/roles/${id}/permissions`, {
        token,
        body: { permissions: ['users.read', 'activity.read.users'] },
      });
      expect(grant.status).toBe(200);
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(200);
      expect(
        (await app.call('GET', '/auth/me', { token: session.token })).body.permissions,
      ).toEqual(expect.arrayContaining(['users.read']));

      await app.call('PUT', `/roles/${id}/permissions`, { token, body: { permissions: [] } });
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(403);
    });

    it('lets a custom role manage users only below its own rank', async () => {
      const { body: lead } = await createRole({ name: 'Team lead', rank: 25 });
      await app.call('PUT', `/roles/${lead.id}/permissions`, {
        token,
        body: { permissions: ['users.read', 'users.create', 'users.update', 'roles.read'] },
      });
      const leader = await createUser(app.prisma, Role.TECHNICIAN);
      await app.prisma.user.update({ where: { id: leader.id }, data: { roleId: lead.id } });
      const leadToken = (await signIn(app, leader.email)).token;

      const manager = await createUser(app.prisma, Role.MANAGER); // rank 20: above the lead
      const storekeeper = await createUser(app.prisma, Role.STOREKEEPER); // rank 30: below
      const rename = (id: string) =>
        app.call('PATCH', `/users/${id}`, { token: leadToken, body: { name: 'New name' } });
      expect((await rename(manager.id)).status).toBe(403);
      expect((await rename(storekeeper.id)).status).toBe(200);
      // No deactivate permission was granted.
      const deactivate = await app.call('PATCH', `/users/${storekeeper.id}/deactivate`, {
        token: leadToken,
      });
      expect(deactivate.status).toBe(403);
    });

    it('rejects unknown and locked permissions', async () => {
      const id = await roleId(app.prisma, Role.MANAGER);
      for (const permissions of [['users.fly'], ['roles.manage'], [42 as unknown as string]]) {
        const res = await app.call('PUT', `/roles/${id}/permissions`, {
          token,
          body: { permissions },
        });
        expect(res.status, JSON.stringify(permissions)).toBe(400);
      }
      const { body } = await app.call('GET', '/roles/matrix', { token });
      expect(body.permissions.find((p: { key: string }) => p.key === 'roles.manage').locked).toBe(
        true,
      );
    });

    it('records what was added and removed, and ignores a repeated save', async () => {
      const id = await roleId(app.prisma, Role.MANAGER);
      const body = { permissions: ['users.read', 'roles.read', 'users.create'] };
      await app.call('PUT', `/roles/${id}/permissions`, { token, body });
      await app.call('PUT', `/roles/${id}/permissions`, { token, body });

      const audits = await app.prisma.auditLog.findMany({
        where: { action: AuditAction.PERMISSIONS_CHANGED },
      });
      expect(audits).toHaveLength(1);
      expect(audits[0].metadata).toMatchObject({
        added: ['users.create'],
        removed: ['activity.read.security', 'activity.read.users'],
      });
    });
  });
});
