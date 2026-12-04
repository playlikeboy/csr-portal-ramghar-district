import 'server-only';
import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {nextCookies} from 'better-auth/next-js';
import {eq} from 'drizzle-orm';
import {getDb, schema} from './db';
import {env} from './env';
import {hashPassword, verifyPassword} from './password';
import {sendEmail} from './email';

function createAuth() {
  const e = env();
  return betterAuth({
    appName: 'Ramgarh CSR Connect',
    secret: e.BETTER_AUTH_SECRET,
    baseURL: e.BETTER_AUTH_URL ?? e.APP_URL,
    trustedOrigins: [
      ...(e.APP_URL ? [e.APP_URL] : []),
      ...(e.TRUSTED_ORIGINS?.split(',').map((o) => o.trim()).filter(Boolean) ?? []),
      ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000', 'http://localhost:3100', 'http://127.0.0.1:3000'] : []),
    ],
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      transaction: false,
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    advanced: {
      database: {generateId: 'uuid'},
    },
    emailAndPassword: {
      enabled: true,
      // Accounts are created only by server-side registration / admin flows (src/server/services/accounts.ts),
      // never through the open sign-up endpoint, so a role can never be self-assigned.
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      password: {hash: hashPassword, verify: verifyPassword},
      resetPasswordTokenExpiresIn: 60 * 30,
      sendResetPassword: async ({user, url}) => {
        await sendEmail({
          to: user.email,
          subject: 'Reset your Ramgarh CSR Connect password',
          text: `A password reset was requested for your account.\n\nOpen this link within 30 minutes to choose a new password:\n${url}\n\nIf you did not request this, ignore this message.`,
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 8, // 8 hours
      updateAge: 60 * 30,
    },
    user: {
      additionalFields: {
        role: {type: 'string', input: false, defaultValue: 'CORPORATE_USER'},
        isActive: {type: 'boolean', input: false, defaultValue: true},
        departmentId: {type: 'string', input: false, required: false},
        organizationId: {type: 'string', input: false, required: false},
        designation: {type: 'string', input: false, required: false},
        hasSeenGuide: {type: 'boolean', input: false, defaultValue: false},
      },
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: 60,
      max: 100,
      customRules: {
        // Per IP. Kept high enough for a room of people behind one office network trying the demo roles.
        '/sign-in/email': {window: 60, max: 20},
        '/request-password-reset': {window: 300, max: 3},
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (s) => {
            // Deactivated accounts cannot open new sessions.
            const [u] = await getDb()
              .select({isActive: schema.user.isActive})
              .from(schema.user)
              .where(eq(schema.user.id, s.userId));
            if (!u?.isActive) return false;
            await getDb().update(schema.user).set({lastLoginAt: new Date()}).where(eq(schema.user.id, s.userId));
            return {data: s};
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;
export function getAuth(): Auth {
  if (!instance) instance = createAuth();
  return instance;
}
