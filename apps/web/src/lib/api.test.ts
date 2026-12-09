import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, queryClient, SESSION_KEY, setSession, type SessionUser } from './api';

const user = { id: 'u1', name: 'Rameez' } as SessionUser;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('api', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renews an expired access token once, even for concurrent requests', async () => {
    setSession('expired', user);
    let refreshes = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        if (url === '/api/auth/refresh') {
          refreshes++;
          return json(200, { accessToken: 'fresh', user });
        }
        const auth = (init.headers as Record<string, string>).authorization;
        return auth === 'Bearer fresh' ? json(200, { ok: true }) : json(401, {});
      }),
    );

    const results = await Promise.all([api('/a'), api('/b'), api('/c')]);
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshes).toBe(1);
  });

  it('ends the session when the refresh fails', async () => {
    setSession('expired', user);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json(401, { message: 'Unauthorized' })),
    );

    await expect(api('/a')).rejects.toMatchObject({ status: 401 });
    expect(queryClient.getQueryData(SESSION_KEY)).toBeNull();
  });

  it('surfaces the first API error message', async () => {
    setSession(null, null);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json(409, { message: ['Email already in use'] })),
    );
    await expect(api('/users', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 409,
      message: 'Email already in use',
    });
  });
});
