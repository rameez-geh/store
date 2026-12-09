import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { SUPERADMIN } from './accounts';

// Creates the SUPERADMIN through the real server CLI. It never resets an existing one,
// so the suite only runs on a fresh stack: docker compose down -v && docker compose up --build -d
export default function setup(): void {
  try {
    execSync(
      `docker compose exec -T api node dist/cli/superadmin.js create ${SUPERADMIN.email} "${SUPERADMIN.name}"`,
      {
        cwd: resolve(import.meta.dirname, '../../..'),
        input: `${SUPERADMIN.password}\n${SUPERADMIN.password}\n`,
        stdio: 'pipe',
      },
    );
  } catch (error) {
    const output = String((error as { stderr?: Buffer }).stderr ?? error);
    throw new Error(
      output.includes('already exists')
        ? 'E2E needs a fresh stack: docker compose down -v && docker compose up --build -d'
        : `Could not create the SUPERADMIN. Is the stack running?\n${output}`,
    );
  }
}
