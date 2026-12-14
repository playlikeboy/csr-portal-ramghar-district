import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {DC_NAV} from '@/lib/nav';

export default function DcLayout({children}: {children: ReactNode}) {
  return (
    <WorkspaceLayout workspace="dc" workspaceLabel="DC Executive Office" nav={DC_NAV}>
      {children}
    </WorkspaceLayout>
  );
}
