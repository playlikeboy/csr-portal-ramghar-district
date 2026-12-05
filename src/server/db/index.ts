import 'server-only';
import {neon, Pool as NeonPool} from '@neondatabase/serverless';
import {drizzle as drizzleHttp} from 'drizzle-orm/neon-http';
import {drizzle as drizzleWs} from 'drizzle-orm/neon-serverless';
import {drizzle as drizzleNodePg} from 'drizzle-orm/node-postgres';
import {Pool as PgPool} from 'pg';
import * as schema from './schema';
import {env, databaseDriver} from '../env';

/*
 * Two database drivers, chosen once per process by `databaseDriver()` in ../env.ts:
 *
 * - "neon" (Cloudflare Workers + Neon): neon-http for queries, a short-lived WebSocket Pool per transaction.
 * - "pg"   (self-hosted Node.js + any PostgreSQL): one shared node-postgres Pool for queries and transactions.
 *
 * The exported `Db` and `Tx` types are the Neon ones. The node-postgres objects expose the same query-builder
 * API and return the same `{rows}` shape from `execute()`, so they are cast to these types and no call site changes.
 */

/** HTTP driver: stateless, one fetch per query. Safe to share across Worker requests. */
let httpDb: ReturnType<typeof drizzleHttp<typeof schema>> | undefined;
export type Db = NonNullable<typeof httpDb>;

type WsDb = ReturnType<typeof drizzleWs<typeof schema>>;
export type Tx = Parameters<Parameters<WsDb['transaction']>[0]>[0];

type NodePgDb = ReturnType<typeof drizzleNodePg<typeof schema>>;
// Kept on globalThis so `next dev` hot reloads do not open a new pool on every edit.
const g = globalThis as unknown as {__csrPgPool?: PgPool; __csrPgDb?: NodePgDb};

function nodePgDb(): NodePgDb {
  if (!g.__csrPgDb) {
    g.__csrPgPool = new PgPool({
      connectionString: env().DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      idleTimeoutMillis: 30_000,
    });
    g.__csrPgPool.on('error', (err) => console.error(JSON.stringify({event: 'db.pool_error', message: err.message})));
    g.__csrPgDb = drizzleNodePg(g.__csrPgPool, {schema});
  }
  return g.__csrPgDb;
}

export function getDb(): Db {
  if (databaseDriver() === 'pg') return nodePgDb() as unknown as Db;
  if (!httpDb) httpDb = drizzleHttp(neon(env().DATABASE_URL), {schema});
  return httpDb;
}

/**
 * Interactive transaction.
 * - pg: uses the shared pool.
 * - neon: a WebSocket Pool that lives only for this call, because Cloudflare Workers cannot share sockets
 *   across requests.
 */
export async function withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (databaseDriver() === 'pg') {
    return nodePgDb().transaction((tx) => fn(tx as unknown as Tx));
  }
  const pool = new NeonPool({connectionString: env().DATABASE_URL});
  try {
    const db = drizzleWs(pool, {schema});
    return await db.transaction(fn);
  } finally {
    await pool.end().catch(() => undefined);
  }
}

export {schema};
