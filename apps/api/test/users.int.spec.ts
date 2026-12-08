import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction, Role, User } from '../src/generated/prisma/client.js';
import { createUser, PASSWORD, resetDatabase, signIn, startApp, TestApp } from './helpers.js';

const ROLES = Object.values(Role);
// Written out independently of the code under test (business rules, 2026-12-06).
const MANAGES = new Set([
  'SUPERADMIN>ADMIN',
  'ADMIN>STOREKEEPER',
  'ADMIN>MANAGER',
  'ADMIN>TECHNICIAN',
]);
const CAN_LIST = new Set<Role>([Role.SUPERADMIN, Role.ADMIN, Role.MANAGER]);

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
    it('can act only on the roles it manages, on every endpoint', async () => {
      const superadmin = await createUser(app.prisma, Role.SUPERADMIN);
      const actor =
        actorRole === Role.SUPERADMIN ? superadmin : await createUser(app.prisma, actorRole);
      await createUser(app.prisma, Role.ADMIN); // spare active ADMIN, so the last-ADMIN rule stays out of the way
      const targets: Record<Role, User> = {
        SUPERADMIN: superadmin,
        ADMIN: await createUser(app.prisma, Role.ADMIN),
        STOREKEEPER: await createUser(app.prisma, Role.STOREKEEPER),
        MANAGER: await createUser(app.prisma, Role.MANAGER),
        TECHNICIAN: await createUser(app.prisma, Role.TECHNICIAN),
      };
      const token = await tokenFor(actor);

      const list = await app.call('GET', '/users', { token });
      expect(list.status).toBe(CAN_LIST.has(actorRole) ? 200 : 403);

      for (const targetRole of ROLES) {
        const allowed = MANAGES.has(`${actorRole}>${targetRole}`);
        for (const m of MUTATIONS) {
          const res = await app.call(m.method, `/users/${targets[targetRole].id}${m.path}`, {
            token,
            body: m.body,
          });
          expect(res.status, `${actorRole} ${m.name} ${targetRole}`).toBe(allowed ? m.ok : 403);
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
            role: targetRole,
            password: PASSWORD,
          },
        });
        expect(created.status, `${actorRole} create ${targetRole}`).toBe(allowed ? 201 : 403);
      }
      expect(await app.prisma.user.count({ where: { role: Role.SUPERADMIN } })).toBe(1);
    });
  });

  describe('as ADMIN', () => {
    let admin: User;
    let token: string;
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
          role: 'TECHNICIAN',
          password: PASSWORD,
        },
      });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        email: 'new.tech@store.test',
        name: 'New Tech',
        role: 'TECHNICIAN',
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
        body: { email: 'TAKEN@store.test', name: 'Dup', role: 'STOREKEEPER', password: PASSWORD },
      });
      expect(res.status).toBe(409);
      expect(await app.prisma.auditLog.count({ where: { action: AuditAction.USER_CREATED } })).toBe(
        0,
      );
    });

    it('validates the create payload', async () => {
      const base = { email: 'v@store.test', name: 'V', role: 'STOREKEEPER', password: PASSWORD };
      for (const body of [
        { ...base, password: 'x'.repeat(7) },
        { ...base, password: 'x'.repeat(65) },
        { ...base, email: 'nope' },
        { ...base, role: 'OWNER' },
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
        body: { role: 'MANAGER' },
      });
      expect(res.status).toBe(200);
      expect((await app.call('GET', '/users', { token: session.token })).status).toBe(200);

      const promote = await app.call('PATCH', `/users/${tech.id}`, {
        token,
        body: { role: 'ADMIN' },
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
      expect(audit.metadata).toEqual({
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
