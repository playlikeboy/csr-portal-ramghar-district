import {NextResponse} from 'next/server';
import {getLiveStamp} from '@/server/live-stamp';

export const dynamic = 'force-dynamic';

/** Tells an open page whether the data it shows is still current. */
export async function GET() {
  return NextResponse.json({stamp: await getLiveStamp()}, {headers: {'Cache-Control': 'no-store'}});
}
