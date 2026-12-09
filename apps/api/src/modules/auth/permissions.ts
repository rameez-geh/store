// Every permission the system knows. The matrix (RolePermission table) grants them to roles.
// A new feature adds its permissions here and to DEFAULT_ROLE_PERMISSIONS: no schema change.
// `locked` permissions can never be given to a role: only the SUPERADMIN holds them.
const def = (group: string, locked = false) => ({ group, locked });

export const PERMISSIONS = {
  'users.read': def('users'),
  'users.create': def('users'),
  'users.update': def('users'),
  'users.deactivate': def('users'),
  'users.reset_password': def('users'),
  'users.revoke_sessions': def('users'),
  'roles.read': def('roles'),
  'roles.manage': def('roles', true),
  'activity.read.security': def('activity'),
  'activity.read.users': def('activity'),
  'activity.read.system': def('activity'),
};

export type Permission = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const isPermission = (value: string): value is Permission =>
  Object.hasOwn(PERMISSIONS, value);

// The SUPERADMIN (system role) always holds everything. Other roles hold their matrix rows.
export function permissionsFor(role: {
  isSystem: boolean;
  permissions: { permission: string }[];
}): Permission[] {
  return role.isSystem
    ? [...ALL_PERMISSIONS]
    : role.permissions.map((p) => p.permission).filter(isPermission);
}

// Fixed identity of the one system role (see the roles migration).
export const SYSTEM_ROLE_ID = '00000000-0000-4000-8000-000000000001';
// The built-in role protected by "the last active ADMIN cannot be deactivated".
export const ADMIN_ROLE_KEY = 'ADMIN';

// The matrix the migration seeds, kept here so tests can restore it.
export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: [
    'users.read',
    'users.create',
    'users.update',
    'users.deactivate',
    'users.reset_password',
    'users.revoke_sessions',
    'roles.read',
    'activity.read.security',
    'activity.read.users',
    'activity.read.system',
  ],
  MANAGER: ['users.read', 'roles.read', 'activity.read.security', 'activity.read.users'],
  STOREKEEPER: ['activity.read.security', 'activity.read.users'],
  TECHNICIAN: ['activity.read.security', 'activity.read.users'],
};
