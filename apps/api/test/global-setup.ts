import { execSync } from 'node:child_process';

export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL!;
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error(`Refusing to run tests against a non-test database: ${new URL(url).pathname}`);
  }
  try {
    execSync('npx --no prisma migrate deploy', {
      env: { ...process.env, DATABASE_URL: url },
      stdio: 'pipe',
    });
  } catch (error) {
    const output = (error as { stderr?: Buffer }).stderr?.toString() ?? String(error);
    throw new Error(
      `Could not migrate the test database. Start it with:\n` +
        `  docker compose -f docker-compose.test.yml up -d postgres-test\n\n${output}`,
    );
  }
}
