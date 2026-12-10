import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction, User } from '../src/generated/prisma/client.js';
import {
  createUser,
  PASSWORD,
  RANK,
  resetDatabase,
  Role,
  roleId,
  type RoleKey,
  signIn,
  startApp,
  type TestApp,
} from './helpers.js';

const ROLES = Object.values(Role);
// Written out independently of the code under test (business rules, ADR 0007).
// Seeded matrix: only SUPERADMIN and ADMIN hold the user-management permissions.
const CAN_MANAGE_USERS = new Set<RoleKey>([Role.SUPERADMIN, Role.ADMIN]);
const CAN_LIST = new Set<RoleKey>([Role.SUPERADMIN, Role.ADMIN, Role.MANAGER]);
const CAN_LIST_ROLES = CAN_LIST;
const MUTATIONS = [
  { name: 'update', method: 'PATCH', path: '', body: { name: 'Renamed' }, ok: 200 },
  { name: 'deactivate', method: 'PATCH', path: '/deactivate', ok: 200 },
  { name: 'reactivate', method: 'PATCH', path: '/reactivate', ok: 200 },
  { name: 'unlock', method: 'POST', path: '/unlock', ok: 200 },
  {
    name: 'reset-password',
    method: 'POST',
    path: '/reset-password',
    body: { password: 'Reset-pass-1' },
    ok: 204,
  },
  { name: 'revoke-sessions', method: 'POST', path: '/revoke-sessions', ok: 204 },
];

describe('user management', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(() => resetDatabase(app.prisma));

  const tokenFor = async (user: User) => (await signIn(app, user.email)).token;

  describe.each(ROLES)('as %s', (actorRole) => {
    it('can act only on less powerful roles, on every endpoint', async () => {
      const superadmin = await createUser(app.prisma, Role.SUPERADMIN);
      const actor =
        actorRole === Role.SUPERADMIN ? superadmin : await createUser(app.prisma, actorRole);
      await createUser(app.prisma, Role.ADMIN); // spare active ADMIN, so the last-ADMIN rule stays out of the way
      const targets: Record<RoleKey, User> = {
        SUPERADMIN: superadmin,
        ADMIN: await createUser(app.prisma, Role.ADMIN),
        STOREKEEPER: await createUser(app.prisma, Role.STOREKEEPER),
        MANAGER: await createUser(app.prisma, Role.MANAGER),
        TECHNICIAN: await createUser(app.prisma, Role.TECHNICIAN),
      };
      const token = await tokenFor(actor);
      const mayManage = CAN_MANAGE_USERS.has(actorRole);

      const list = await app.call('GET', '/users', { token });
      expect(list.status).toBe(CAN_LIST.has(actorRole) ? 200 : 403);
      if (list.status === 200) {
        // The SUPERADMIN is invisible to everyone else.
        const listsSuperadmin = list.body.some((u: User) => u.id === superadmin.id);
        expect(listsSuperadmin).toBe(actorRole === Role.SUPERADMIN);
      }
      const roles = await app.call('GET', '/roles', { token });
      expect(roles.status).toBe(CAN_LIST_ROLES.has(actorRole) ? 200 : 403);
      if (roles.status === 200) {
        const hasSystemRole = roles.body.some((r: { isSystem: boolean }) => r.isSystem);
        expect(hasSystemRole).toBe(actorRole === Role.SUPERADMIN);
      }

      for (const targetRole of ROLES) {
        const lower = RANK[targetRole] > RANK[actorRole];
        const allowed = mayManage && lower;
        // No permission is 403 first. With permission, the SUPERADMIN does not exist for others.
        const denied = !mayManage
          ? 403
          : targetRole === Role.SUPERADMIN && actorRole !== Role.SUPERADMIN
            ? 404
            : 403;
        for (const m of MUTATIONS) {
          const res = await app.call(m.method, `/users/${targets[targetRole].id}${m.path}`, {
            token,
            body: m.body,
          });
          expect(res.status, `${actorRole} ${m.name} ${targetRole}`).toBe(allowed ? m.ok : denied);
        }
        if (!allowed && targets[targetRole].id !== actor.id) {
          const untouched = await app.prisma.user.findUniqueOrThrow({
            where: { id: targets[targetRole].id },
          });
          expect(untouched).toMatchObject({ name: targets[targetRole].name, isActive: true });
          expect(untouched.passwordHash).toBe(targets[targetRole].passwordHash);
        }

        const created = await app.call('POST', '/users', {
          token,
          body: {
            email: `new-${targetRole}@store.test`,
            name: 'New',
            roleId: await roleId(app.prisma, targetRole),
            password: PASSWORD,
          },
        });
        expect(created.status, `${actorRole} create ${targetRole}`).toBe(allowed ? 201 : 403);
      }
      expect(await app.prisma.user.count({ where: { role: { isSystem: true } } })).toBe(1);
    });
  });
  describe('as ADMIN', () => {
    let admin: User;
    let token: string;
    const id = (key: RoleKey) => roleId(app.prisma, key);
    beforeEach(async () => {
      admin = await createUser(app.prisma, Role.ADMIN);
      token = await tokenFor(admin);
    });

    it('creates a user who must change the password at first sign-in', async () => {
      const res = await app.call('POST', '/users', {
        token,
        body: {
          email: ' New.Tech@Store.TEST ',
          name: ' New Tech ',
          roleId: await id(Role.TECHNICIAN),
          password: PASSWORD,
        },
      });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        email: 'new.tech@store.test',
        name: 'New Tech',
        role: { key: 'TECHNICIAN' },
        mustChangePassword: true,
        isActive: true,
      });
      expect(res.body.passwordHash).toBeUndefined();

      const tech = await signIn(app, 'new.tech@store.test');
      const blocked = await app.call('GET', '/audit-logs', { token: tech.token });
      expect(blocked.body.message).toBe('Password change required');

      const audit = await app.prisma.auditLog.findFirstOrThrow({
        where: { action: AuditAction.USER_CREATED },
      });
      expect(audit).toMatchObject({ actorId: admin.id, targetUserId: res.body.id });
    });

    it('rejects a duplicate email regardless of case, without writing an audit row', async () => {
      await createUser(app.prisma, Role.STOREKEEPER, { email: 'taken@store.test' });
      const res = await app.call('POST', '/users', {
        token,
        body: {
          email: 'TAKEN@store.test',
          name: 'Dup',
          roleId: await id(Role.STOREKEEPER),
          password: PASSWORD,
        },
      });
      expect(res.status).toBe(409);
      expect(await app.prisma.auditLog.count({ where: { action: AuditAction.USER_CREATED } })).toBe(
        0,
      );
    });

    it('validates the create payload', async () => {
      const base = {
        email: 'v@store.test',
        name: 'V',
        roleId: await id(Role.STOREKEEPER),
        password: PASSWORD,
      };
      for (const body of [
        { ...base, password: 'x'.repeat(7) },
        { ...base, password: 'x'.repeat(65) },
        { ...base, email: 'nope' },
        { ...base, roleId: 'OWNER' },
        { ...base, roleId: '00000000-0000-4000-8000-0000000000ff' }, // well-formed but unknown
        { ...base, name: '   ' },
        { ...base, isActive: false },
      ]) {
        expect(
          (await app.call('POST', '/users', { token, body })).status,
          JSON.stringify(body),
        ).toBe(400);
      }
      const max = await app.call('POST', '/users', {
        token,
        body: { ...base, password: 'x'.repeat(64) },
      });
      expect(max.status).toBe(201);
    });

    it('deactivation cuts off access immediately, and reactivation restores sign-in', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const session = await signIn(app, tech.email);

      const res = await app.call('PATCH', `/users/${tech.id}/deactivate`, { token });
      expect(res.status).toBe(200);
      expect(res.body.isActive).toBe(false);
      expect((await app.call('GET', '/auth/me', { token: session.token })).status).toBe(401);
      expect((await app.call('POST', '/auth/refresh', { refresh: session.refresh })).status).toBe(
        401,
      );
      await expect(signIn(app, tech.email)).rejects.toThrow('401');

      expect((await app.call('PATCH', `/users/${tech.id}/reactivate`, { token })).status).toBe(200);
      await expect(signIn(app, tech.email)).resolves.toBeDefined();
    });

    it('password reset ends sessions, clears the lock, and forces a change', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const session = await signIn(app, tech.email);
      await app.prisma.user.update({
        where: { id: tech.id },
        data: { lockedUntil: new Date(Date.now() + 60_000), failedLoginCount: 3 },
      });

      const res = await app.call('POST', `/users/${tech.id}/reset-password`, {
        token,
        body: { password: 'Temporary-pass-9' },
      });
      expect(res.status).toBe(204);
      expect((await app.call('GET', '/auth/me', { token: session.token })).status).toBe(401);
      await expect(signIn(app, tech.email)).rejects.toThrow('401');
      const fresh = await signIn(app, tech.email, 'Temporary-pass-9');
      expect(fresh.user.mustChangePassword).toBe(true);
    });

    it('unlock lets a locked user sign in again', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN, {
        lockedUntil: new Date(Date.now() + 10 * 60_000),
      });
      await expect(signIn(app, tech.email)).rejects.toThrow('401');
      const res = await app.call('POST', `/users/${tech.id}/unlock`, { token });
      expect(res.status).toBe(200);
      expect(res.body.lockedUntil).toBeNull();
      await expect(signIn(app, tech.email)).resolves.toBeDefined();
    });

    it('revoking sessions signs the user out everywhere', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const a = await signIn(app, tech.email);
      const b = await signIn(app, tech.email);
      expect((await app.call('POST', `/users/${tech.id}/revoke-sessions`, { token })).status).toBe(
        204,
      );
      for (const s of [a, b]) {
        expect((await app.call('GET', '/auth/me', { token: s.token })).status).toBe(401);
      }
    });

    it('a role change applies to the existing access token on the next request', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      const session = await signIn(app, tech.email);
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(403);

      const res = await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { roleId: await id(Role.MANAGER) },
      });
      expect(res.status).toBe(200);
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(200);

      const promote = await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { roleId: await id(Role.ADMIN) },
      });
      expect(promote.status).toBe(403);
    });

    it('changes the email, keeping it normalized and unique', async () => {
      const tech = await createUser(app.prisma, Role.TECHNICIAN);
      await createUser(app.prisma, Role.TECHNICIAN, { email: 'taken@store.test' });

      const clash = await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { email: 'Taken@Store.test' },
      });
      expect(clash.status).toBe(409);

      const res = await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { email: ' Renamed@Store.TEST' },
      });
      expect(res.body.email).toBe('renamed@store.test');
      await expect(signIn(app, 'renamed@store.test')).resolves.toBeDefined();
      const audit = await app.prisma.auditLog.findFirstOrThrow({
        where: { action: AuditAction.USER_UPDATED },
      });
      expect(audit.metadata).toMatchObject({
        changes: { email: { from: tech.email, to: 'renamed@store.test' } },
      });
    });

    it('answers 404 for an unknown user and 400 for a malformed id', async () => {
      const unknown = await app.call(
        'PATCH',
        '/users/00000000-0000-4000-8000-000000000000/deactivate',
        {
          token,
        },
      );
      expect(unknown.status).toBe(404);
      expect((await app.call('PATCH', '/users/not-a-uuid/deactivate', { token })).status).toBe(400);
    });

    it('the user list never exposes password hashes', async () => {
      const res = await app.call('GET', '/users', { token });
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|argon2/);
    });
  });

  describe('as SUPERADMIN', () => {
    it('cannot deactivate the last active ADMIN', async () => {
      const superadmin = await createUser(app.prisma, Role.SUPERADMIN);
      const onlyAdmin = await createUser(app.prisma, Role.ADMIN);
      const token = await tokenFor(superadmin);

      const res = await app.call('PATCH', `/users/${onlyAdmin.id}/deactivate`, { token });
      expect(res.status).toBe(409);
      expect(res.body.message).toBe('The last active ADMIN cannot be deactivated');

      await createUser(app.prisma, Role.ADMIN);
      expect((await app.call('PATCH', `/users/${onlyAdmin.id}/deactivate`, { token })).status).toBe(
        200,
      );
    });
  });
});
