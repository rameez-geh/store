import { QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { queryClient, SESSION_KEY, setSession, type SessionUser } from './api';
import { signOut } from './session';

describe('signOut', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('tells a mounted screen the user is gone, so it can go to the sign-in page', async () => {
    setSession('token', { id: 'u1', name: 'Rameez' } as SessionUser);
    queryClient.setQueryData(['users'], [{ id: 'u2' }]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    );

    // What the route guard does: watch the session and re-render when it changes.
    const seen: unknown[] = [];
    const watcher = new QueryObserver(queryClient, {
      queryKey: SESSION_KEY,
      queryFn: () => null,
      staleTime: Infinity,
    });
    const stop = watcher.subscribe((result) => seen.push(result.data));

    await signOut();
    stop();

    expect(seen.at(-1)).toBeNull();
    // Nothing the signed-out person loaded stays cached for the next one.
    expect(queryClient.getQueryData(['users'])).toBeUndefined();
  });
});
