import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {ADMIN_NAV} from '@/lib/nav';

export default function AdminLayout({children}: {children: ReactNode}) {
  return (
    <WorkspaceLayout workspace="admin" workspaceLabel="District CSR Cell" nav={ADMIN_NAV}>
      <div className="flex w-full min-w-0 max-w-full flex-col overflow-x-hidden">{children}</div>
    </WorkspaceLayout>
  );
}
