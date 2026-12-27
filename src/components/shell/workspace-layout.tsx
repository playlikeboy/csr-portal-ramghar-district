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
import {getT} from '@/lib/i18n/server';
import {lookup} from '@/lib/i18n/dictionaries';
import {homeForRole} from '@/lib/role-home';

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
  const t = await getT();
  // Labels in src/lib/nav.ts are English; translate them here so the client shell gets ready-to-show text.
  const sections = nav
    .map((s) => ({
      ...s,
      title: lookup(t.workspace.sections, s.title),
      items: s.items
        .filter((i) => (!i.permission || can(actor.role, i.permission)) && (!i.roles || i.roles.includes(actor.role)))
        .map((i) => ({...i, label: lookup(t.workspace.items, i.label)})),
    }))
    .filter((s) => s.items.length > 0);
  let unreadCount = 0;
  try {
    const [unread] = await getDb()
      .select({n: count()})
      .from(schema.notification)
      .where(and(eq(schema.notification.userId, actor.id), isNull(schema.notification.readAt)));
    unreadCount = unread?.n ?? 0;
  } catch {
    unreadCount = 0;
  }

  const resolvedWorkspaceLabel =
    workspace === 'admin' && actor.role === 'SYSTEM_ADMIN'
      ? 'IT Administrator'
      : workspace === 'admin' && actor.role === 'DISTRICT_CSR_NODAL_OFFICER'
        ? 'CSR Nodal Control'
        : lookup(t.workspace.labels, workspaceLabel);

  return (
    <WorkspaceShell
      workspaceLabel={resolvedWorkspaceLabel}
      sections={sections}
      userName={actor.name}
      roleLabel={t.workspace.roles[actor.role] ?? ROLE_LABELS[actor.role].label}
      unreadCount={unreadCount}
      isDemo={isDemoMode()}
      profileHref={profileHref}>
      {children}
      <GuideHost role={actor.role} autoOpen={!actor.hasSeenGuide} homeHref={homeForRole(actor.role)} />
    </WorkspaceShell>
  );
}
