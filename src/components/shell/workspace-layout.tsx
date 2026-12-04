import 'server-only';
import type {ReactNode} from 'react';
import {and, count, eq, isNull} from 'drizzle-orm';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can, ROLE_LABELS, type WORKSPACE_ROLES} from '@/server/rbac';
import {isDemoMode} from '@/server/env';
import type {NavSection} from '@/lib/nav';
import {WorkspaceShell} from './workspace-shell';
import {GuideHost} from '@/components/guide/guide-host';

/**
 * Server layout wrapper for a signed-in workspace: enforces the workspace role gate,
 * filters navigation by permission, and loads the unread notification count.
 */
export async function WorkspaceLayout({
  workspace,
  workspaceLabel,
  nav,
  profileHref,
  children,
}: {
  workspace: keyof typeof WORKSPACE_ROLES;
  workspaceLabel: string;
  nav: NavSection[];
  profileHref?: string;
  children: ReactNode;
}) {
  const actor = await requirePageActor({workspace});
  const sections = nav
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => (!i.permission || can(actor.role, i.permission)) && (!i.roles || i.roles.includes(actor.role))),
    }))
    .filter((s) => s.items.length > 0);
  const [unread] = await getDb()
    .select({n: count()})
    .from(schema.notification)
    .where(and(eq(schema.notification.userId, actor.id), isNull(schema.notification.readAt)));

  return (
    <WorkspaceShell
      workspaceLabel={workspaceLabel}
      sections={sections}
      userName={actor.name}
      roleLabel={ROLE_LABELS[actor.role].label}
      unreadCount={unread?.n ?? 0}
      isDemo={isDemoMode()}
      profileHref={profileHref}>
      {children}
      <GuideHost role={actor.role} autoOpen={!actor.hasSeenGuide} />
    </WorkspaceShell>
  );
}
