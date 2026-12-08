import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Role } from '../src/generated/prisma/client.js';
import { createUser, PASSWORD, resetDatabase, signIn, startApp, TestApp } from './helpers.js';

describe('audit log', () => {
  let app: TestApp;
  beforeAll(async () => {
    app = await startApp();
  });
  afterAll(() => app.close());
  beforeEach(() => resetDatabase(app.prisma));

  it('is readable by every signed-in role and by nobody else', async () => {
    expect((await app.call('GET', '/audit-logs')).status).toBe(401);
    for (const role of Object.values(Role)) {
      const user = await createUser(app.prisma, role);
      const { token } = await signIn(app, user.email);
      expect((await app.call('GET', '/audit-logs', { token })).status, role).toBe(200);
    }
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
        role: 'STOREKEEPER',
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
    expect(res.body.items.map((i: { action: string }) => i.action).sort()).toEqual([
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
});
