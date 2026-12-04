import type {ReactNode} from 'react';
import {eq} from 'drizzle-orm';
import {PublicShell} from '@/components/public/public-shell';
import {PublicFooter} from '@/components/public/public-footer';
import {GuideHost} from '@/components/guide/guide-host';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {isDemoMode} from '@/server/env';
import {getDb, schema} from '@/server/db';

const DEFAULT_DISCLAIMER =
  'Ramgarh CSR Connect is a proposed platform under discussion with the Office of the Deputy Commissioner, Ramgarh. It is not an official Government of Jharkhand system and implies no endorsement, approval, or funding commitment.';

export default async function PublicLayout({children}: {children: ReactNode}) {
  const [actor, setting] = await Promise.all([
    getActor(),
    getDb()
      .select({value: schema.systemSetting.value})
      .from(schema.systemSetting)
      .where(eq(schema.systemSetting.key, 'public_disclaimer'))
      .then((r) => r[0]?.value)
      .catch(() => undefined),
  ]);
  const disclaimer = typeof setting === 'string' ? setting : DEFAULT_DISCLAIMER;
  return (
    <PublicShell isDemo={isDemoMode()} signedInHref={actor ? homeForRole(actor.role) : null} footer={<PublicFooter disclaimer={disclaimer} />}>
      {children}
      <GuideHost role="PUBLIC" autoOpen={false} />
    </PublicShell>
  );
}
