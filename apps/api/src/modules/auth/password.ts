import { hash, verify } from '@node-rs/argon2';

// @node-rs/argon2 defaults to Argon2id with OWASP's recommended cost (19 MiB, t=2, p=1).
export const hashPassword = (password: string): Promise<string> => hash(password);

const dummyHash = hash('not-a-real-password-only-used-for-timing');

// Unknown accounts are checked against a dummy hash so response time does not reveal
// which emails exist.
export async function verifyPassword(
  passwordHash: string | undefined,
  password: string,
): Promise<boolean> {
  if (!passwordHash) {
    await verify(await dummyHash, password);
    return false;
  }
  return verify(passwordHash, password);
}
