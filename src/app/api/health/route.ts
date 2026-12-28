import {NextResponse} from 'next/server';
import {sql} from 'drizzle-orm';
import {getDb} from '@/server/db';

export const dynamic = 'force-dynamic';

const NO_STORE = {'Cache-Control': 'no-store'};

/** For uptime monitors: 200 when the site can reach its database, 503 when it cannot. Reveals nothing else. */
export async function GET(): Promise<NextResponse> {
  const startedAt = Date.now();
  try {
    await getDb().execute(sql`select 1`);
    return NextResponse.json({status: 'ok', database: 'ok', responseMs: Date.now() - startedAt}, {headers: NO_STORE});
  } catch (err) {
    console.error(JSON.stringify({event: 'health.database_failed', message: err instanceof Error ? err.message : String(err)}));
    return NextResponse.json({status: 'error', database: 'unreachable'}, {status: 503, headers: NO_STORE});
  }
}
