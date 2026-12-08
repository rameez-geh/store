import { Role } from '../../generated/prisma/client.js';

// Who may manage whom. Nobody manages their own role, and nobody manages SUPERADMIN.
const MANAGES: Record<Role, readonly Role[]> = {
  SUPERADMIN: [Role.ADMIN],
  ADMIN: [Role.STOREKEEPER, Role.MANAGER, Role.TECHNICIAN],
  STOREKEEPER: [],
  MANAGER: [],
  TECHNICIAN: [],
};

export const canManage = (actor: Role, target: Role): boolean => MANAGES[actor].includes(target);
