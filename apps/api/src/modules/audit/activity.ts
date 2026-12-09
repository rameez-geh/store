import { AuditAction } from '../../generated/prisma/client.js';
import { Permission } from '../auth/permissions.js';

export const ACTIVITY_CATEGORIES = ['security', 'users', 'system'] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

// Typed over every AuditAction: adding an action without a category fails the build.
const CATEGORY_OF: Record<AuditAction, ActivityCategory> = {
  LOGIN_SUCCEEDED: 'security',
  LOGIN_FAILED: 'security',
  ACCOUNT_LOCKED: 'security',
  LOGOUT: 'security',
  LOGOUT_ALL: 'security',
  REFRESH_TOKEN_REUSED: 'security',
  PASSWORD_CHANGED: 'security',
  USER_CREATED: 'users',
  USER_UPDATED: 'users',
  USER_DEACTIVATED: 'users',
  USER_REACTIVATED: 'users',
  PASSWORD_RESET: 'users',
  USER_UNLOCKED: 'users',
  SESSIONS_REVOKED: 'users',
  ROLE_CREATED: 'users',
  ROLE_UPDATED: 'users',
  ROLE_DEACTIVATED: 'users',
  ROLE_REACTIVATED: 'users',
  PERMISSIONS_CHANGED: 'users',
  SUPERADMIN_CREATED: 'system',
  SUPERADMIN_PASSWORD_RESET: 'system',
};

export const ACTIVITY_PERMISSION: Record<ActivityCategory, Permission> = {
  security: 'activity.read.security',
  users: 'activity.read.users',
  system: 'activity.read.system',
};

export const categoryOf = (action: AuditAction): ActivityCategory => CATEGORY_OF[action];

export const actionsIn = (category: ActivityCategory): AuditAction[] =>
  (Object.keys(CATEGORY_OF) as AuditAction[]).filter((a) => CATEGORY_OF[a] === category);

export const readableCategories = (permissions: string[]): ActivityCategory[] =>
  ACTIVITY_CATEGORIES.filter((c) => permissions.includes(ACTIVITY_PERMISSION[c]));
