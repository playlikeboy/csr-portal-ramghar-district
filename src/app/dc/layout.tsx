import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {LiveRefresh} from '@/components/shell/live-refresh';
import {getLiveStamp} from '@/server/live-stamp';

export default async function DcLayout({children}: {children: ReactNode}) {
  const stamp = await getLiveStamp();
  return (
    <WorkspaceLayout workspace="dc">
      {children}
      <LiveRefresh stamp={stamp} everySeconds={20} />
    </WorkspaceLayout>
  );
}
