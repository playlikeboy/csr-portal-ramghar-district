import {z} from 'zod';

/** Treats an empty value (e.g. `STORAGE_DRIVER=` in an env file) as not set. */
const blankAsUnset = (v: unknown) => (v === '' ? undefined : v);

const EnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.string().url().optional(),
  APP_URL: z.string().url().optional(),
  /** Extra comma-separated origins allowed to call the auth API (e.g. a workers.dev preview URL). */
  TRUSTED_ORIGINS: z.string().optional(),
  /** "true" shows demo sign-in presets; "false" enforces production auth & MFA controls. */
  DEMO_MODE: z.enum(['true', 'false']).default('false'),
  /** Optional email provider (Resend-compatible HTTP API). Without it, notifications are recorded as NOT_CONFIGURED. */
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  /**
   * Database driver. "neon" = Neon serverless (HTTP + WebSocket; Cloudflare Workers). "pg" = node-postgres over TCP
   * (self-hosted Node.js with any PostgreSQL). Unset = "neon" when the DATABASE_URL host ends in ".neon.tech",
   * otherwise "pg".
   */
  DATABASE_DRIVER: z.preprocess(blankAsUnset, z.enum(['neon', 'pg']).optional()),
  /** Document storage. "r2" = Cloudflare R2 binding DOCS (default). "local" = files on disk under STORAGE_DIR. */
  STORAGE_DRIVER: z.preprocess(blankAsUnset, z.enum(['r2', 'local']).default('r2')),
  /** Folder for STORAGE_DRIVER=local. Relative paths resolve from the working directory. */
  STORAGE_DIR: z.preprocess(blankAsUnset, z.string().default('./data/uploads')),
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

/** Resolves the database driver: explicit DATABASE_DRIVER wins, otherwise Neon hosts use "neon" and others "pg". */
export function databaseDriver(): 'neon' | 'pg' {
  const e = env();
  if (e.DATABASE_DRIVER) return e.DATABASE_DRIVER;
  return new URL(e.DATABASE_URL).hostname.endsWith('.neon.tech') ? 'neon' : 'pg';
}

export const isDemoMode = () => env().DEMO_MODE === 'true';
