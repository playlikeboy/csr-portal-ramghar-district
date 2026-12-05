import type {ReactNode} from 'react';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {DEPARTMENT_NAV} from '@/lib/nav';
import {getActor} from '@/server/authz';
import {getDepartment} from '@/server/services/department';
import {fmt, getT} from '@/lib/i18n/server';

export default async function DepartmentLayout({children}: {children: ReactNode}) {
  const actor = await getActor();
  const [dept, t] = await Promise.all([actor?.departmentId ? getDepartment(actor.departmentId) : null, getT()]);
  return (
    <WorkspaceLayout workspace="department" workspaceLabel={dept?.shortName ? fmt(t.workspace.departmentLabel, {name: dept.shortName}) : 'Department workspace'} nav={DEPARTMENT_NAV} profileHref="/department/profile">
      {children}
    </WorkspaceLayout>
  );
}
