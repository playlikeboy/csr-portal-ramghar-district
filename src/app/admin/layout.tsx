import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';

export default function AdminLayout({children}: {children: ReactNode}) {
  return (
    <WorkspaceLayout workspace="admin">
      <div className="flex w-full min-w-0 max-w-full flex-col overflow-x-hidden">{children}</div>
    </WorkspaceLayout>
  );
}
