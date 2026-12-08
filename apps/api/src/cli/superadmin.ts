import { NestFactory } from '@nestjs/core';
import { isEmail } from 'class-validator';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { AppModule } from '../app.module.js';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../modules/auth/auth.constants.js';
import { UsersService } from '../modules/users/users.service.js';

// The only way to create the SUPERADMIN or reset its password. Run on the server:
//   node dist/cli/superadmin.js create <email> <name...>
//   node dist/cli/superadmin.js reset-password
const USAGE = 'Usage: superadmin create <email> <name> | superadmin reset-password';

async function readPassword(): Promise<string> {
  const fromEnv = process.env.SUPERADMIN_PASSWORD;
  if (fromEnv && process.env.NODE_ENV !== 'production') {
    return fromEnv;
  }

  // One readline for both prompts; typed characters are not echoed.
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  // The iterator buffers lines, so piped input is not lost between prompts.
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question: string) => {
    process.stdout.write(question);
    muted = true;
    const { value, done } = await lines.next();
    muted = false;
    process.stdout.write('\n');
    if (done) {
      throw new Error('No password entered');
    }
    return value;
  };
  try {
    const password = await ask('New SUPERADMIN password: ');
    if ((await ask('Repeat password: ')) !== password) {
      throw new Error('Passwords do not match');
    }
    return password;
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const [command, email, ...nameParts] = process.argv.slice(2);
  const name = nameParts.join(' ').trim();
  if (!(command === 'reset-password' || (command === 'create' && email && name))) {
    throw new Error(USAGE);
  }
  if (command === 'create' && !isEmail(email.trim())) {
    throw new Error(`Not a valid email: ${email}`);
  }

  const password = await readPassword();
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    throw new Error(`Password must be ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters`);
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const users = app.get(UsersService);
    const user =
      command === 'create'
        ? await users.createSuperadmin(email.trim().toLowerCase(), name, password)
        : await users.resetSuperadminPassword(password);
    console.log(`Done: ${user.email}. A password change is required at next sign-in.`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
