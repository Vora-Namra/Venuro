import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.string().url('DATABASE_URL must be a valid PostgreSQL URL'),
    DIRECT_URL: z.string().url('DIRECT_URL must be a valid PostgreSQL URL').optional(),
    TEST_DATABASE_URL: z.string().url().optional(),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().min(1).default('1d'),
    COOKIE_NAME: z.string().min(1).default('auth_token'),
    CSRF_COOKIE_NAME: z.string().min(1).default('csrf_token'),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
    ADMIN_NAME: z.string().min(1).default('System Administrator'),
    ADMIN_EMAIL: z.string().email().default('admin@venuro.local'),
    ADMIN_PASSWORD: z.string().min(8).default('ChangeMeAdmin123!'),
  })
  .refine((cfg) => cfg.COOKIE_SAME_SITE !== 'none' || cfg.COOKIE_SECURE, {
    message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none',
    path: ['COOKIE_SECURE'],
  });

export type AppConfig = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: Record<string, string | undefined>): AppConfig {
  return envSchema.parse(rawEnv);
}

let cachedConfig: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!cachedConfig) {
    cachedConfig = parseEnv(process.env);
  }
  return cachedConfig;
}

export function resetConfigCache(): void {
  cachedConfig = null;
}
