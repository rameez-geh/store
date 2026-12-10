import { useQuery } from '@tanstack/react-query';
import {
  api,
  queryClient,
  refreshSession,
  SESSION_KEY,
  setSession,
  type Role,
  type SessionUser,
  type User,
} from './api';

// On page load the refresh cookie restores the session; null means signed out.
export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: refreshSession, staleTime: Infinity });
}

// Only inside routes guarded by RequireAuth, where the user is known.
export function useUser(): SessionUser {
  return useSession().data!;
}

export async function signIn(email: string, password: string): Promise<void> {
  const { accessToken, user } = await api<{ accessToken: string; user: SessionUser }>(
    '/auth/login',
    { method: 'POST', body: { email, password } },
  );
  setSession(accessToken, user);
}

export async function signOut(everywhere = false): Promise<void> {
  await api(everywhere ? '/auth/logout-all' : '/auth/logout', { method: 'POST' }).catch(() => {});
  // Set the session first so the screens notice and go to the sign-in page. Then drop everything
  // else cached, so the next person on this computer sees nothing of it. Removing the session
  // query itself would leave the screens watching a query that no longer exists.
  setSession(null, null);
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
}

export async function reloadUser(): Promise<void> {
  queryClient.setQueryData(SESSION_KEY, await api<SessionUser>('/auth/me'));
}

// Decides what to show. The API checks the same permissions again on every request.
export const can = (user: SessionUser, ...permissions: string[]): boolean =>
  permissions.some((p) => user.permissions.includes(p));

export const ACTIVITY_PERMISSIONS = [
  'activity.read.security',
  'activity.read.users',
  'activity.read.system',
] as const;

// A lower rank is more powerful. You may act only on strictly less powerful roles.
export const outranks = (me: SessionUser, target: User | Role): boolean =>
  ('role' in target ? target.role.rank : target.rank) > me.role.rank;

export const assignableRoles = (me: SessionUser, roles: Role[]): Role[] =>
  roles.filter((r) => r.isActive && outranks(me, r));
