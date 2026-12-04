import 'server-only';
import {neon, Pool} from '@neondatabase/serverless';
import {drizzle as drizzleHttp} from 'drizzle-orm/neon-http';
import {drizzle as drizzleWs} from 'drizzle-orm/neon-serverless';
import * as schema from './schema';
import {env} from '../env';

/**
 * HTTP driver: stateless, one fetch per query. Safe to share across Worker requests.
 * Use for all reads and single-statement writes.
 */
let httpDb: ReturnType<typeof drizzleHttp<typeof schema>> | undefined;
export function getDb() {
  if (!httpDb) httpDb = drizzleHttp(neon(env().DATABASE_URL), {schema});
  return httpDb;
}
export type Db = ReturnType<typeof getDb>;

type WsDb = ReturnType<typeof drizzleWs<typeof schema>>;
export type Tx = Parameters<Parameters<WsDb['transaction']>[0]>[0];

/**
 * Interactive transaction over a WebSocket Pool that lives only for this call.
 * Cloudflare Workers cannot share sockets across requests, so the pool is created and closed here.
 */
export async function withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const pool = new Pool({connectionString: env().DATABASE_URL});
  try {
    const db = drizzleWs(pool, {schema});
    return await db.transaction(fn);
  } finally {
    await pool.end().catch(() => undefined);
  }
}

export {schema};
