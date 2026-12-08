import { User } from '../../generated/prisma/client.js';

export type PublicUser = Omit<User, 'passwordHash' | 'failedLoginCount'>;

// The only shape a user leaves the API in. Never expose the password hash.
export function toPublicUser(user: User): PublicUser {
  const { id, email, name, role, isActive, mustChangePassword, lockedUntil, createdAt, updatedAt } =
    user;
  return { id, email, name, role, isActive, mustChangePassword, lockedUntil, createdAt, updatedAt };
}
