import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {requirePageActor} from '@/server/authz';
import {getFundDashboard} from '@/server/services/funds';
import {PageHeader,DemoTag} from '@/components/ui/common';
import {isDemoMode} from '@/server/env';
import {FundWorkspace} from '@/components/admin/fund-workspace';

export const metadata:Metadata={title:'District fund ledger'};
export default async function DistrictFundsPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const actor=await requirePageActor({workspace:'admin',permission:'fund.view',next:'/admin/funds'});
  const sp=await searchParams;
  const data=await getFundDashboard(sp.account);
  return <VStack gap={5} padding={6}>
    <PageHeader title="District CSR fund ledger"
      description="District-wide bank balance, company receipts, interest credits, project allocations, instalment releases and bank-statement reconciliation."
      breadcrumbs={[{label:'Command centre',href:'/admin/dashboard'},{label:'District fund ledger'}]}
      eyebrow={isDemoMode()?<DemoTag/>:undefined}/>
    <FundWorkspace data={data} canManage={actor.role==='DISTRICT_CSR_NODAL_OFFICER'}/>
  </VStack>;
}
