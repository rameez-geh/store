import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string().required(),
  JWT_ACCESS_SECRET: Joi.string().required(),
  // HMAC key for stored refresh-token hashes (refresh tokens are opaque, not JWTs).
  JWT_REFRESH_SECRET: Joi.string().required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string()
    .pattern(/^\d+[smh]$/)
    .required(),
  WEB_URL: Joi.string().uri().required(),
  LOG_LEVEL: Joi.string().valid('debug', 'info', 'warn', 'error').default('debug'),
  TRUST_PROXY_HOPS: Joi.number().integer().min(0).default(0),
  // Per IP, per route, for sign-in and refresh. Offices behind one NAT share an IP.
  AUTH_RATE_LIMIT_PER_MINUTE: Joi.number().integer().min(1).default(60),
});

// @nestjs/config ignores `validationSchema` when `validate` is set, so the
// schema must run here.
export function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  const { error, value } = envValidationSchema.validate(config, {
    allowUnknown: true,
    abortEarly: false,
  });
  if (error) {
    throw new Error(`Config validation error: ${error.message}`);
  }

  if (value.NODE_ENV === 'production') {
    for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
      if (value[key].length < 32) {
        throw new Error(`${key} must contain at least 32 characters in production`);
      }
    }
  }

  return value;
}
