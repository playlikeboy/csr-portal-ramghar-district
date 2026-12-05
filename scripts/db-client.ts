/**
 * Database connection for command-line scripts (seed, create-admin).
 * Same driver rule as the app (src/server/env.ts → databaseDriver):
 *   DATABASE_DRIVER=pg|neon wins; otherwise a DATABASE_URL host ending in ".neon.tech" uses Neon, anything else uses
 *   node-postgres (plain PostgreSQL over TCP).
 * Uses DATABASE_URL_UNPOOLED when set (Neon direct connection), else DATABASE_URL.
 */
import {Pool as NeonPool, neonConfig} from '@neondatabase/serverless';
import {drizzle as drizzleNeon} from 'drizzle-orm/neon-serverless';
import {drizzle as drizzlePg} from 'drizzle-orm/node-postgres';
import {Pool as PgPool} from 'pg';
import ws from 'ws';
import * as s from '../src/server/db/schema';

export type ScriptDb = ReturnType<typeof drizzleNeon<typeof s>>;

export function connect(): {db: ScriptDb; close: () => Promise<void>; driver: 'neon' | 'pg'} {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const explicit = process.env.DATABASE_DRIVER;
  const driver: 'neon' | 'pg' =
    explicit === 'pg' || explicit === 'neon' ? explicit : new URL(url).hostname.endsWith('.neon.tech') ? 'neon' : 'pg';
  if (driver === 'pg') {
    const pool = new PgPool({connectionString: url});
    // node-postgres and Neon's Pool share the query-builder API and the `{rows}` result shape.
    return {db: drizzlePg(pool, {schema: s}) as unknown as ScriptDb, close: () => pool.end(), driver};
  }
  neonConfig.webSocketConstructor = ws;
  const pool = new NeonPool({connectionString: url});
  return {db: drizzleNeon(pool, {schema: s}), close: () => pool.end(), driver};
}
