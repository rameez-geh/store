import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './env.validation.js';

const base = {
  DATABASE_URL: 'postgresql://store:store@localhost:5432/store',
  JWT_ACCESS_SECRET: 'development',
  JWT_REFRESH_SECRET: 'development',
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '30d',
  WEB_URL: 'http://localhost:5173',
};

describe('validateEnvironment', () => {
  it('rejects weak JWT secrets in production', () => {
    expect(() =>
      validateEnvironment({
        ...base,
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'short',
        JWT_REFRESH_SECRET: 'also-short',
      }),
    ).toThrow('must contain at least 32 characters');
  });

  it('allows development JWT placeholders', () => {
    expect(validateEnvironment({ ...base, NODE_ENV: 'development' })).toBeDefined();
  });

  it('rejects missing required variables', () => {
    const withoutDb: Record<string, unknown> = { ...base };
    delete withoutDb.DATABASE_URL;
    expect(() => validateEnvironment(withoutDb)).toThrow('"DATABASE_URL" is required');
  });

  it('applies defaults and coerces types', () => {
    const result = validateEnvironment({ ...base, PORT: '4000' });
    expect(result.PORT).toBe(4000);
    expect(result.NODE_ENV).toBe('development');
    expect(result.LOG_LEVEL).toBe('debug');
  });
});
