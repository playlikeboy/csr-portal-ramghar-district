import {z} from 'zod';

const EnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.string().url().optional(),
  APP_URL: z.string().url().optional(),
  /** Extra comma-separated origins allowed to call the auth API (e.g. a workers.dev preview URL). */
  TRUSTED_ORIGINS: z.string().optional(),
  /** "true" shows the demo-mode banner and labels on illustrative data. */
  DEMO_MODE: z.enum(['true', 'false']).default('true'),
  /** Optional email provider (Resend-compatible HTTP API). Without it, notifications are recorded as NOT_CONFIGURED. */
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;
let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration — ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export const isDemoMode = () => env().DEMO_MODE === 'true';
