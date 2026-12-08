// Business rules (docs/domain/02-business-rules.md). Not configurable on purpose.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const MAX_FAILED_SIGN_INS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export const REFRESH_COOKIE = 'store_refresh_token';
export const REFRESH_COOKIE_PATH = '/api/auth';
