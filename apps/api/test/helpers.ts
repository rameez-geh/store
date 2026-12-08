import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { Role, User } from '../src/generated/prisma/client.js';
import { REFRESH_COOKIE } from '../src/modules/auth/auth.constants.js';
import { hashPassword } from '../src/modules/auth/password.js';

export const PASSWORD = 'Correct-Horse-1';

export interface Reply {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- assertions read arbitrary JSON
  body: any;
  setCookie: string[];
  refresh?: string;
}

interface CallOptions {
  body?: unknown;
  token?: string;
  refresh?: string;
}

export interface TestApp {
  prisma: PrismaService;
  call(method: string, path: string, options?: CallOptions): Promise<Reply>;
  close(): Promise<void>;
}

// Boots the real app (same HTTP setup as main.ts) on a random local port.
export async function startApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<TestApp> {
  const moduleRef = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const base = `${await app.getUrl()}/api`;

  return {
    prisma: app.get(PrismaService),
    close: () => app.close(),
    async call(method, path, { body, token, refresh } = {}) {
      const headers: Record<string, string> = {};
      if (body !== undefined) headers['content-type'] = 'application/json';
      if (token) headers.authorization = `Bearer ${token}`;
      if (refresh) headers.cookie = `${REFRESH_COOKIE}=${refresh}`;
      const res = await fetch(base + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      const setCookie = res.headers.getSetCookie();
      const cookie = setCookie.find((c) => c.startsWith(`${REFRESH_COOKIE}=`));
      const refreshValue = cookie?.split(';')[0].slice(REFRESH_COOKIE.length + 1);
      return {
        status: res.status,
        body: text ? JSON.parse(text) : undefined,
        setCookie,
        refresh: refreshValue || undefined,
      };
    },
  };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "AuditLog", "RefreshToken", "Session", "User" RESTART IDENTITY',
  );
}

let passwordHash: Promise<string> | undefined;

export async function createUser(
  prisma: PrismaService,
  role: Role,
  overrides: Partial<User> = {},
): Promise<User> {
  passwordHash ??= hashPassword(PASSWORD);
  return prisma.user.create({
    data: {
      email: `${role.toLowerCase()}-${randomUUID().slice(0, 8)}@store.test`,
      name: `${role} user`,
      role,
      passwordHash: await passwordHash,
      mustChangePassword: false,
      ...overrides,
    },
  });
}

export async function signIn(app: TestApp, email: string, password = PASSWORD) {
  const res = await app.call('POST', '/auth/login', { body: { email, password } });
  if (res.status !== 200) {
    throw new Error(`Sign-in failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.accessToken as string, refresh: res.refresh!, user: res.body.user };
}
