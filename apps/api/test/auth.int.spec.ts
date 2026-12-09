import { JwtService } from '@nestjs/jwt';
import { getOptionsToken } from '@nestjs/throttler';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditAction } from '../src/generated/prisma/client.js';
import { createUser, Role, PASSWORD, resetDatabase, signIn, startApp, TestApp } from './helpers.js';

const DAY = 24 * 60 * 60 * 1000;

describe('authentication', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(() => resetDatabase(app.prisma));

  const audits = (action: AuditAction) => app.prisma.auditLog.findMany({ where: { action } });

  describe('sign-in', () => {
    it('returns an access token and profile, and sets a locked-down refresh cookie', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const res = await app.call('POST', '/auth/login', {
        body: { email: user.email, password: PASSWORD },
      });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: user.id,
        email: user.email,
        role: { key: 'STOREKEEPER', rank: 30 },
        permissions: ['activity.read.security', 'activity.read.users'],
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain(res.refresh);
      const cookie = res.setCookie[0];
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Strict/);
      expect(cookie).toMatch(/Path=\/api\/auth/);
      expect(await audits(AuditAction.LOGIN_SUCCEEDED)).toHaveLength(1);
    });

    it('matches the email case-insensitively', async () => {
      const user = await createUser(app.prisma, Role.TECHNICIAN, { email: 'tech@store.test' });
      const res = await app.call('POST', '/auth/login', {
        body: { email: '  Tech@Store.TEST ', password: PASSWORD },
      });
      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(user.id);
    });

    it('gives the same 401 for unknown, wrong-password, inactive, and locked accounts', async () => {
      const ok = await createUser(app.prisma, Role.MANAGER);
      const inactive = await createUser(app.prisma, Role.MANAGER, { isActive: false });
      const locked = await createUser(app.prisma, Role.MANAGER, {
        lockedUntil: new Date(Date.now() + 60_000),
      });
      const attempts = [
        { email: 'nobody@store.test', password: PASSWORD },
        { email: ok.email, password: 'Wrong-Password-1' },
        { email: inactive.email, password: PASSWORD },
        { email: locked.email, password: PASSWORD },
      ];

      const replies = await Promise.all(
        attempts.map((body) => app.call('POST', '/auth/login', { body })),
      );
      for (const reply of replies) {
        expect(reply.status).toBe(401);
        expect(reply.body.message).toBe('Invalid email or password');
        expect(reply.setCookie).toEqual([]);
      }
    });

    it('locks only that account after five consecutive failures, for 15 minutes', async () => {
      const victim = await createUser(app.prisma, Role.STOREKEEPER);
      const bystander = await createUser(app.prisma, Role.STOREKEEPER);
      for (let i = 0; i < 5; i++) {
        await app.call('POST', '/auth/login', {
          body: { email: victim.email, password: 'Nope-1234' },
        });
      }

      const blocked = await app.call('POST', '/auth/login', {
        body: { email: victim.email, password: PASSWORD },
      });
      expect(blocked.status).toBe(401);
      const stored = await app.prisma.user.findUniqueOrThrow({ where: { id: victim.id } });
      const lockMs = stored.lockedUntil!.getTime() - Date.now();
      expect(lockMs).toBeGreaterThan(14 * 60_000);
      expect(lockMs).toBeLessThanOrEqual(15 * 60_000);
      expect(await audits(AuditAction.ACCOUNT_LOCKED)).toHaveLength(1);

      await expect(signIn(app, bystander.email)).resolves.toBeDefined();

      await app.prisma.user.update({
        where: { id: victim.id },
        data: { lockedUntil: new Date(Date.now() - 1000) },
      });
      await expect(signIn(app, victim.email)).resolves.toBeDefined();
    });

    it('resets the failure count after a successful sign-in', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const fail = () =>
        app.call('POST', '/auth/login', { body: { email: user.email, password: 'Nope-1234' } });
      for (let i = 0; i < 4; i++) await fail();
      await signIn(app, user.email);
      for (let i = 0; i < 4; i++) await fail();
      await expect(signIn(app, user.email)).resolves.toBeDefined();
    });

    it('rejects malformed input with 400', async () => {
      const res = await app.call('POST', '/auth/login', {
        body: { email: 'not-an-email', password: PASSWORD },
      });
      expect(res.status).toBe(400);
    });
  });

  describe('refresh', () => {
    it('rotates the refresh token and issues a working access token', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const first = await signIn(app, user.email);

      const res = await app.call('POST', '/auth/refresh', { refresh: first.refresh });
      expect(res.status).toBe(200);
      expect(res.refresh).toBeDefined();
      expect(res.refresh).not.toBe(first.refresh);
      expect(res.body.user.id).toBe(user.id);
      const me = await app.call('GET', '/auth/me', { token: res.body.accessToken });
      expect(me.status).toBe(200);
    });

    it('revokes the whole session when a used refresh token is presented again', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const first = await signIn(app, user.email);
      const second = await app.call('POST', '/auth/refresh', { refresh: first.refresh });

      const replay = await app.call('POST', '/auth/refresh', { refresh: first.refresh });
      expect(replay.status).toBe(401);

      const afterReuse = await app.call('POST', '/auth/refresh', { refresh: second.refresh });
      expect(afterReuse.status).toBe(401);
      const me = await app.call('GET', '/auth/me', { token: second.body.accessToken });
      expect(me.status).toBe(401);
      expect(await audits(AuditAction.REFRESH_TOKEN_REUSED)).toHaveLength(1);
    });

    it('rejects a missing or unknown refresh token', async () => {
      expect((await app.call('POST', '/auth/refresh')).status).toBe(401);
      expect((await app.call('POST', '/auth/refresh', { refresh: 'forged' })).status).toBe(401);
    });

    it('never extends the 30-day absolute session lifetime', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const first = await signIn(app, user.email);
      const session = await app.prisma.session.findFirstOrThrow({ where: { userId: user.id } });
      const lifetime = session.expiresAt.getTime() - session.createdAt.getTime();
      expect(Math.abs(lifetime - 30 * DAY)).toBeLessThan(5_000);

      const rotated = await app.call('POST', '/auth/refresh', { refresh: first.refresh });
      expect(rotated.setCookie[0]).toContain(`Expires=${session.expiresAt.toUTCString()}`);
      const after = await app.prisma.session.findUniqueOrThrow({ where: { id: session.id } });
      expect(after.expiresAt).toEqual(session.expiresAt);

      await app.prisma.session.update({
        where: { id: session.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      expect((await app.call('POST', '/auth/refresh', { refresh: rotated.refresh })).status).toBe(
        401,
      );
      expect((await app.call('GET', '/auth/me', { token: rotated.body.accessToken })).status).toBe(
        401,
      );
    });
  });

  describe('sign-out', () => {
    it('logout ends the session, clears the cookie, and kills the access token', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const session = await signIn(app, user.email);

      const res = await app.call('POST', '/auth/logout', { refresh: session.refresh });
      expect(res.status).toBe(204);
      expect(res.setCookie[0]).toMatch(/store_refresh_token=;/);
      expect((await app.call('GET', '/auth/me', { token: session.token })).status).toBe(401);
      expect((await app.call('POST', '/auth/refresh', { refresh: session.refresh })).status).toBe(
        401,
      );
      expect(await audits(AuditAction.LOGOUT)).toHaveLength(1);
    });

    it('logout without a cookie still succeeds', async () => {
      expect((await app.call('POST', '/auth/logout')).status).toBe(204);
    });

    it('sign out everywhere ends every session of the user only', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const other = await createUser(app.prisma, Role.STOREKEEPER);
      const laptop = await signIn(app, user.email);
      const phone = await signIn(app, user.email);
      const otherSession = await signIn(app, other.email);

      expect((await app.call('POST', '/auth/logout-all', { token: laptop.token })).status).toBe(
        204,
      );
      for (const s of [laptop, phone]) {
        expect((await app.call('GET', '/auth/me', { token: s.token })).status).toBe(401);
        expect((await app.call('POST', '/auth/refresh', { refresh: s.refresh })).status).toBe(401);
      }
      expect((await app.call('GET', '/auth/me', { token: otherSession.token })).status).toBe(200);
    });
  });

  describe('access tokens', () => {
    it('rejects missing, malformed, and foreign-signed tokens', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const { token } = await signIn(app, user.email);
      const session = await app.prisma.session.findFirstOrThrow({ where: { userId: user.id } });
      const forged = new JwtService({ secret: 'attacker-secret' }).sign(
        { sid: session.id },
        { subject: user.id },
      );

      expect((await app.call('GET', '/auth/me')).status).toBe(401);
      expect((await app.call('GET', '/auth/me', { token: 'garbage' })).status).toBe(401);
      expect((await app.call('GET', '/auth/me', { token: forged })).status).toBe(401);
      expect((await app.call('GET', '/auth/me', { token })).status).toBe(200);
    });

    it('leaves the health checks public', async () => {
      expect((await app.call('GET', '/health/live')).status).toBe(200);
      expect((await app.call('GET', '/health/ready')).status).toBe(200);
    });
  });

  describe('profile and password change', () => {
    it('/auth/me returns the profile including mustChangePassword', async () => {
      const user = await createUser(app.prisma, Role.MANAGER, { mustChangePassword: true });
      const { token } = await signIn(app, user.email);
      const res = await app.call('GET', '/auth/me', { token });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, mustChangePassword: true });
      expect(res.body.passwordHash).toBeUndefined();
    });

    it('blocks everything except me, change-password, and logout until the password is changed', async () => {
      const user = await createUser(app.prisma, Role.MANAGER, { mustChangePassword: true });
      const { token, refresh } = await signIn(app, user.email);

      for (const [method, path] of [
        ['GET', '/users'],
        ['GET', '/audit-logs'],
        ['POST', '/auth/logout-all'],
      ]) {
        const res = await app.call(method, path, { token });
        expect(res.status, `${method} ${path}`).toBe(403);
        expect(res.body.message).toBe('Password change required');
      }
      expect((await app.call('GET', '/auth/me', { token })).status).toBe(200);

      const changed = await app.call('POST', '/auth/change-password', {
        token,
        body: { currentPassword: PASSWORD, newPassword: 'A-brand-new-pass' },
      });
      expect(changed.status).toBe(204);
      expect((await app.call('GET', '/users', { token })).status).toBe(200);
      expect((await app.call('POST', '/auth/logout', { refresh })).status).toBe(204);
    });

    it('validates the change and enforces the 8 to 64 character rule', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const { token } = await signIn(app, user.email);
      const change = (currentPassword: string, newPassword: string) =>
        app.call('POST', '/auth/change-password', {
          token,
          body: { currentPassword, newPassword },
        });

      expect((await change('Wrong-Password', 'Another-pass-1')).status).toBe(400);
      expect((await change(PASSWORD, PASSWORD)).status).toBe(400);
      expect((await change(PASSWORD, 'x'.repeat(7))).status).toBe(400);
      expect((await change(PASSWORD, 'x'.repeat(65))).status).toBe(400);
      expect((await change(PASSWORD, 'x'.repeat(64))).status).toBe(204);
      await expect(signIn(app, user.email, 'x'.repeat(64))).resolves.toBeDefined();
      await expect(signIn(app, user.email)).rejects.toThrow();
    });

    it('keeps the current session and ends the others', async () => {
      const user = await createUser(app.prisma, Role.STOREKEEPER);
      const current = await signIn(app, user.email);
      const other = await signIn(app, user.email);

      await app.call('POST', '/auth/change-password', {
        token: current.token,
        body: { currentPassword: PASSWORD, newPassword: 'A-brand-new-pass' },
      });
      expect((await app.call('GET', '/auth/me', { token: current.token })).status).toBe(200);
      expect((await app.call('GET', '/auth/me', { token: other.token })).status).toBe(401);
      expect((await app.call('POST', '/auth/refresh', { refresh: other.refresh })).status).toBe(
        401,
      );
      expect(await audits(AuditAction.PASSWORD_CHANGED)).toHaveLength(1);
    });
  });
});

describe('sign-in rate limit', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp((builder) =>
      builder.overrideProvider(getOptionsToken()).useValue([{ ttl: 60_000, limit: 3 }]),
    );
  });
  afterAll(() => app.close());

  it('answers 429 once an IP exceeds the per-minute limit', async () => {
    const attempt = () =>
      app.call('POST', '/auth/login', { body: { email: 'x@store.test', password: 'Nope-1234' } });
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await attempt()).status);
    expect(statuses).toEqual([401, 401, 401, 429]);
  });
});
