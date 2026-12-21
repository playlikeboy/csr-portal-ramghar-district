import type {Metadata} from 'next';
import {CorporateFundsWorkspace} from '@/components/partner-workspace/corporate-funds-workspace';
import {VerificationBanner} from '@/components/partner-workspace/views';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getPartnerFundWorkspace} from '@/server/services/partner-funds';

export const metadata: Metadata = {title: 'CSR Funds Sent & Ledger'};

export default async function CorporateFundsPage() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'fund.submit', next: '/corporate/funds'});
  const data = await getPartnerFundWorkspace(actor);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="CSR Funds Sent & District Passbook"
        description={`Track verified CSR contributions for ${data.org.displayName ?? data.org.legalName}, log new remittances, and monitor Nodal Officer approval status.`}
      />
      <VerificationBanner org={data.org} profileHref="/corporate/profile" documentsHref="/corporate/documents" />
      <CorporateFundsWorkspace data={data} />
    </div>
  );
}
