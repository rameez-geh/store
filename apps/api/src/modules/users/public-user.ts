import { Prisma, Role } from '../../generated/prisma/client.js';
import { permissionsFor } from '../auth/permissions.js';

// Include this wherever a user is returned: every response carries the user's role.
export const WITH_ROLE = { role: true } satisfies Prisma.UserInclude;
// Sign-in, refresh, and /auth/me also return the permissions the web app shows or hides by.
export const WITH_PERMISSIONS = {
  role: { include: { permissions: true } },
} satisfies Prisma.UserInclude;

type UserWithRole = Prisma.UserGetPayload<{ include: typeof WITH_ROLE }>;
type UserWithPermissions = Prisma.UserGetPayload<{ include: typeof WITH_PERMISSIONS }>;

export const toPublicRole = ({ id, key, name, nameAr, rank, isSystem, isActive }: Role) => ({
  id,
  key,
  name,
  nameAr,
  rank,
  isSystem,
  isActive,
});

// The only shape a user leaves the API in. Never expose the password hash.
export function toPublicUser(user: UserWithRole) {
  const { id, email, name, role, isActive, mustChangePassword, lockedUntil, createdAt, updatedAt } =
    user;
  return {
    id,
    email,
    name,
    role: toPublicRole(role),
    isActive,
    mustChangePassword,
    lockedUntil,
    createdAt,
    updatedAt,
  };
}

export const toSessionUser = (user: UserWithPermissions) => ({
  ...toPublicUser(user),
  permissions: permissionsFor(user.role),
});
