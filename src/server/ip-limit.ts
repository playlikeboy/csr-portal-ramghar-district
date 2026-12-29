import 'server-only';
import {headers} from 'next/headers';
import {sql} from 'drizzle-orm';
import {UserFacingError} from './action';
import {getDb, schema} from './db';

const HOUR_MS = 60 * 60 * 1000;

/** The visitor's address. Cloudflare sets the first header itself, so a visitor cannot forge it. */
async function visitorIp(): Promise<string | null> {
  const h = await headers();
  return (h.get('cf-connecting-ip') ?? h.get('x-forwarded-for') ?? '').split(',')[0].trim() || null;
}

/**
 * Counts one use of a public form and refuses it past `max` per network per hour.
 * One statement does the count, so requests sent at the same moment cannot slip through.
 */
export async function limitPerHour(scope: string, max: number, message: string): Promise<void> {
  const ip = await visitorIp();
  if (!ip) return;
  const now = Date.now();
  const {rateLimit} = schema;
  const isSameHour = sql`${now}::numeric - ${rateLimit.lastRequest} < ${HOUR_MS}`;
  const [row] = await getDb()
    .insert(rateLimit)
    .values({key: `${scope}:${ip}`, count: 1, lastRequest: now})
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${isSameHour} then ${rateLimit.count} + 1 else 1 end`,
        lastRequest: sql`case when ${isSameHour} then ${rateLimit.lastRequest} else ${now}::numeric end`,
      },
    })
    .returning({count: rateLimit.count});
  if (row.count > max) throw new UserFacingError(message);
}
