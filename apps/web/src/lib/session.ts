import { useQuery } from '@tanstack/react-query';
import {
  api,
  queryClient,
  refreshSession,
  SESSION_KEY,
  setSession,
  type Role,
  type User,
} from './api';

// On page load the refresh cookie restores the session; null means signed out.
export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: refreshSession, staleTime: Infinity });
}

// Only inside routes guarded by RequireAuth, where the user is known.
export function useUser(): User {
  return useSession().data!;
}

export async function signIn(email: string, password: string): Promise<void> {
  const { accessToken, user } = await api<{ accessToken: string; user: User }>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  setSession(accessToken, user);
}

export async function signOut(everywhere = false): Promise<void> {
  await api(everywhere ? '/auth/logout-all' : '/auth/logout', { method: 'POST' }).catch(() => {});
  // Drop cached data so the next person on this computer sees nothing of it.
  queryClient.removeQueries();
  setSession(null, null);
}

export async function reloadUser(): Promise<void> {
  queryClient.setQueryData(SESSION_KEY, await api<User>('/auth/me'));
}

// Mirrors the API's rules to decide what to show. The API still enforces them.
const MANAGES: Record<Role, readonly Role[]> = {
  SUPERADMIN: ['ADMIN'],
  ADMIN: ['STOREKEEPER', 'MANAGER', 'TECHNICIAN'],
  STOREKEEPER: [],
  MANAGER: [],
  TECHNICIAN: [],
};

export const managedRoles = (role: Role): readonly Role[] => MANAGES[role];
export const canManage = (actor: Role, target: Role) => MANAGES[actor].includes(target);
export const canListUsers = (role: Role) =>
  role === 'SUPERADMIN' || role === 'ADMIN' || role === 'MANAGER';
