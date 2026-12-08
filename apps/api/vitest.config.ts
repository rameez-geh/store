import { defineConfig } from 'vitest/config';

// Integration tests truncate tables, so they only ever run against a *_test database.
// Default: the docker-compose.test.yml Postgres. CI and the test container set their own.
process.env.TEST_DATABASE_URL ??=
  'postgresql://store_test:store_test@127.0.0.1:5433/store_test?schema=public';

export default defineConfig({
  test: {
    globalSetup: ['test/global-setup.ts'],
    // Integration test files share one database.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL,
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      JWT_ACCESS_EXPIRES_IN: '15m',
      WEB_URL: 'http://localhost:5173',
      AUTH_RATE_LIMIT_PER_MINUTE: '10000',
    },
  },
});
