import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {DEPARTMENT_NAV} from '@/lib/nav';
import {getActor} from '@/server/authz';
import {getDepartment} from '@/server/services/department';

export default async function DepartmentLayout({children}: {children: ReactNode}) {
  const actor = await getActor();
  const dept = actor?.departmentId ? await getDepartment(actor.departmentId) : null;
  return (
    <WorkspaceLayout workspace="department" workspaceLabel={dept?.shortName ? `${dept.shortName} department` : 'Department workspace'} nav={DEPARTMENT_NAV} profileHref="/department/profile">
      {children}
    </WorkspaceLayout>
  );
}
