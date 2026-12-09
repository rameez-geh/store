import { QueryClient } from '@tanstack/react-query';

export type Role = 'SUPERADMIN' | 'ADMIN' | 'STOREKEEPER' | 'MANAGER' | 'TECHNICIAN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lockedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

// The signed-in user, or null. Every screen reads it from here.
export const SESSION_KEY = ['session'] as const;

// Access tokens live only in memory; the refresh token is an HttpOnly cookie.
let accessToken: string | null = null;
let refreshing: Promise<User | null> | null = null;

export function setSession(token: string | null, user: User | null): void {
  accessToken = token;
  queryClient.setQueryData(SESSION_KEY, user);
}

// Refresh tokens rotate and a reused one ends the session, so only one refresh may run at a
// time: one per tab (the shared promise) and one across tabs (the Web Lock).
export function refreshSession(): Promise<User | null> {
  refreshing ??= (async () =>
    await navigator.locks.request('geh-store-refresh', async (): Promise<User | null> => {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!res.ok) {
        accessToken = null;
        return null;
      }
      const body = (await res.json()) as { accessToken: string; user: User };
      accessToken = body.accessToken;
      return body.user;
    }))().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function api<T = void>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const send = () =>
    fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(accessToken && { authorization: `Bearer ${accessToken}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let res = await send();
  // An expired access token is renewed once; if that fails, the session is over.
  if (res.status === 401 && accessToken) {
    const user = await refreshSession();
    if (!user) {
      setSession(null, null);
      throw new ApiError(401, 'Session ended');
    }
    res = await send();
  }

  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : undefined;
  if (!res.ok) {
    const message = (data as { message?: string | string[] } | undefined)?.message;
    throw new ApiError(res.status, [message].flat()[0] ?? res.statusText);
  }
  return data as T;
}
