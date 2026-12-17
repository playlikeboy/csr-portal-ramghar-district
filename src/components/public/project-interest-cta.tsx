'use client';

import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {authClient} from '@/lib/auth-client';
import {formatINRCompact} from '@/lib/format';
import {fmt, useT} from '@/lib/i18n/client';
import {PortalPanel} from '@/components/ui/common';

export function ProjectInterestHeaderButton({
  projectId,
  referenceNumber,
  label,
}: {
  projectId: string;
  referenceNumber: string;
  label: string;
}) {
  const {data} = authClient.useSession();
  const role = (data?.user as {role?: string} | undefined)?.role;
  const href =
    role === 'IMPLEMENTING_AGENCY_USER'
      ? `/agency/discover?q=${encodeURIComponent(referenceNumber)}`
      : role === 'CORPORATE_USER'
        ? `/corporate/projects/${projectId}`
        : `/login?next=${encodeURIComponent(`/corporate/projects/${projectId}`)}`;

  return (
    <ButtonLink href={href} variant="primary" size="small">
      {label}
    </ButtonLink>
  );
}

export function ProjectInterestPanel({
  projectId,
  referenceNumber,
  blockName,
  sector,
  sectorName,
  estimatedBudget,
}: {
  projectId: string;
  referenceNumber: string;
  blockName: string;
  sector: string;
  sectorName: string;
  estimatedBudget: number | string;
}) {
  const t = useT();
  const d = t.explore.detail;
  const {data} = authClient.useSession();
  const role = (data?.user as {role?: string} | undefined)?.role;
  const isSignedIn = Boolean(data?.user);
  const interestHref =
    role === 'IMPLEMENTING_AGENCY_USER'
      ? `/agency/discover?q=${encodeURIComponent(referenceNumber)}`
      : role === 'CORPORATE_USER'
        ? `/corporate/projects/${projectId}`
        : `/login?next=${encodeURIComponent(`/corporate/projects/${projectId}`)}`;

  return (
    <PortalPanel tinted title={d.interestTitle}>
      <div className="flex flex-col gap-3">
        <p className="text-body-2-regular text-text-secondary">{d.interestText}</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={isSignedIn ? interestHref : '/contact'} variant="primary" size="small">
            {isSignedIn ? d.expressInterest : t.footer.initiative.contact}
          </ButtonLink>
        </div>
        <div className="border-t border-separator-border pt-2">
          <Link href={`/projects?block=${encodeURIComponent(blockName)}&sector=${sector}`} className="text-body-2-medium text-portal-active hover:underline">
            {fmt(d.more, {sector: sectorName.toLowerCase(), block: blockName})}
          </Link>
          <p className="mt-1 text-caption-1-regular text-text-tertiary">{fmt(d.costLine, {cost: formatINRCompact(estimatedBudget)})}</p>
        </div>
      </div>
    </PortalPanel>
  );
}
