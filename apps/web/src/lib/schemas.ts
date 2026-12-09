import { z } from 'zod';
import type { MessageKey } from './i18n';

// No eval-based fast path: it would trip the Content-Security-Policy on every page load.
z.config({ jitless: true });

// Messages are translation keys; forms render them with t().
const msg = (key: MessageKey) => ({ message: key });

// Same limits as the API (docs/domain/02-business-rules.md).
export const password = z.string().min(8, msg('passwordLength')).max(64, msg('passwordLength'));
export const email = z
  .string()
  .trim()
  .pipe(z.email(msg('emailInvalid')).max(254, msg('emailInvalid')));
const name = z.string().trim().min(1, msg('required')).max(100, msg('nameLength'));
const roleId = z.string().min(1, msg('required'));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, msg('required')).max(64, msg('passwordLength')),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, msg('required')).max(64, msg('passwordLength')),
    newPassword: password,
    repeatPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.repeatPassword, {
    ...msg('passwordsDontMatch'),
    path: ['repeatPassword'],
  });

export const userSchema = z.object({ name, email, roleId });
export const newUserSchema = userSchema.extend({ password });
const roleName = z.string().trim().min(1, msg('required')).max(50, msg('roleNameLength'));
export const roleSchema = z.object({
  name: roleName,
  nameAr: z.string().trim().max(50, msg('roleNameLength')),
  rank: z
    .number({ error: 'rankInvalid' })
    .int(msg('rankInvalid'))
    .min(1, msg('rankInvalid'))
    .max(1000, msg('rankInvalid')),
});

export const resetPasswordSchema = z.object({ password });
