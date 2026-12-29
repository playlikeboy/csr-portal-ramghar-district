import type {Metadata} from 'next';
import {CorporateFundsWorkspace} from '@/components/partner-workspace/corporate-funds-workspace';
import {VerificationBanner} from '@/components/partner-workspace/views';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getPartnerFundWorkspace} from '@/server/services/partner-funds';

export const metadata: Metadata = {title: 'Funds'};

export default async function CorporateFundsPage() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'fund.submit', next: '/corporate/funds'});
  const data = await getPartnerFundWorkspace(actor);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader title="Funds" description="Your CSR deposits with the district." />
      <VerificationBanner org={data.org} profileHref="/corporate/profile" documentsHref="/corporate/documents" />
      <CorporateFundsWorkspace data={data} />
    </div>
  );
}
