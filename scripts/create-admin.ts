/**
 * Creates the first System Administrator on a fresh (non-demo) database and loads the role/permission registry.
 * Safe to re-run: the registry insert skips existing rows, and an existing email is left unchanged.
 *
 * Usage:
 *   ADMIN_EMAIL=it.cell@example.gov.in ADMIN_NAME='IT Cell' ADMIN_PASSWORD='a-long-password' npm run db:create-admin
 */
import 'dotenv/config';
import {eq} from 'drizzle-orm';
import * as s from '../src/server/db/schema';
import {hashPassword} from '../src/server/password';
import {ROLE_PERMISSIONS, PERMISSIONS, ROLE_LABELS} from '../src/server/rbac';
import {connect} from './db-client';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.ADMIN_NAME?.trim() || 'System Administrator';
const password = process.env.ADMIN_PASSWORD ?? '';
if (!email || !email.includes('@')) throw new Error('Set ADMIN_EMAIL to the administrator email address.');
if (password.length < 10 || password.length > 128) throw new Error('Set ADMIN_PASSWORD (10 to 128 characters).');

const {db, close} = connect();

async function main() {
  await db
    .insert(s.role)
    .values(s.ROLES.map((k) => ({key: k, label: ROLE_LABELS[k].label, description: ROLE_LABELS[k].description})))
    .onConflictDoNothing();
  await db
    .insert(s.permission)
    .values(Object.entries(PERMISSIONS).map(([key, description]) => ({key, description})))
    .onConflictDoNothing();
  await db
    .insert(s.rolePermission)
    .values(s.ROLES.flatMap((r) => ROLE_PERMISSIONS[r].map((p) => ({role: r, permission: p}))))
    .onConflictDoNothing();

  const [existing] = await db.select({id: s.user.id}).from(s.user).where(eq(s.user.email, email!));
  if (existing) {
    console.log(`An account for ${email} already exists. Nothing changed.`);
    return;
  }
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(s.user).values({id, name, email: email!, emailVerified: true, role: 'SYSTEM_ADMIN', designation: 'System Administrator'});
    await tx.insert(s.account).values({id: crypto.randomUUID(), accountId: id, providerId: 'credential', userId: id, password: await hashPassword(password)});
  });
  console.log(`Created System Administrator ${email}. Sign in at /login and create the other accounts from Admin > Users.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => close());
