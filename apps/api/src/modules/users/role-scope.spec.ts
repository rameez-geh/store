import { describe, expect, it } from 'vitest';
import { Role } from '../../generated/prisma/client.js';
import { canManage } from './role-scope.js';

const ALL = Object.values(Role);
const ALLOWED = new Set([
  'SUPERADMIN>ADMIN',
  'ADMIN>STOREKEEPER',
  'ADMIN>MANAGER',
  'ADMIN>TECHNICIAN',
]);

describe('canManage', () => {
  for (const actor of ALL) {
    for (const target of ALL) {
      const expected = ALLOWED.has(`${actor}>${target}`);
      it(`${actor} ${expected ? 'can' : 'cannot'} manage ${target}`, () => {
        expect(canManage(actor, target)).toBe(expected);
      });
    }
  }
});
