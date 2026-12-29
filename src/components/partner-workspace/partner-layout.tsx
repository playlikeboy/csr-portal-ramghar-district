import 'server-only';
import type {ReactNode} from 'react';
import {eq} from 'drizzle-orm';
import {getActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {LiveRefresh} from '@/components/shell/live-refresh';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {AGENCY_NAV, CORPORATE_NAV} from '@/lib/nav';
import {getLiveStamp} from '@/server/live-stamp';

/** Workspace shell for corporate / agency users, labelled with the organization's name. */
export async function PartnerLayout({workspace, children}: {workspace: 'corporate' | 'agency'; children: ReactNode}) {
  const [actor, stamp] = await Promise.all([getActor(), getLiveStamp()]);
  let label = workspace === 'corporate' ? 'Company workspace' : 'Implementing agency workspace';
  if (actor?.organizationId) {
    const [org] = await getDb()
      .select({displayName: schema.organization.displayName, legalName: schema.organization.legalName})
      .from(schema.organization)
      .where(eq(schema.organization.id, actor.organizationId));
    if (org) label = org.displayName ?? org.legalName;
  }
  return (
    <WorkspaceLayout
      workspace={workspace}
      workspaceLabel={label}
      nav={workspace === 'corporate' ? CORPORATE_NAV : AGENCY_NAV}>
      {children}
      <LiveRefresh stamp={stamp} everySeconds={30} />
    </WorkspaceLayout>
  );
}
