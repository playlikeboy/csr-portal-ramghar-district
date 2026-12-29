import Link from 'next/link';
import {ApproveProject} from '@/components/admin/approve-project';
import {FrozenBanner, FrozenChip} from '@/components/admin/frozen';
import {FundAccountActions, FundEntryActions} from '@/components/admin/fund-record-actions';
import {ProjectActions} from '@/components/admin/project-actions';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {formatDate, formatINR, formatINRCompact} from '@/lib/format';
import {ENTRY_TYPE_LABEL} from '@/lib/fund-labels';
import type {ProjectPowers} from '@/server/rbac';
import type {FundDashboard} from '@/server/services/funds';
import type {RecentProject} from '@/server/services/project-admin';

const ROW = 'flex min-w-0 flex-col gap-3 py-3 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between';
const ENTRIES_SHOWN = 6;

/** Latest projects with edit, freeze and delete. Hidden while there are none. */
export function ManageProjects({projects, powers}: {projects: RecentProject[]; powers: ProjectPowers}) {
  if (projects.length === 0) return null;
  return (
    <SurfaceCard
      title="Manage projects"
      action={
        <ButtonLink href="/dc/projects" size="small" variant="ghost">
          All projects
        </ButtonLink>
      }
    >
      <form action="/admin/projects" role="search" className="mb-4 flex min-w-0 gap-2">
        <input
          type="search"
          name="q"
          aria-label="Find a project"
          placeholder="Find a project by name or number"
          className="h-9 min-w-0 flex-1 border border-border-button-default bg-background-primary-default px-3 text-body-2-regular text-text-primary placeholder:text-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        />
        <Button type="submit" variant="secondary">
          Find
        </Button>
      </form>
      <ul className="flex flex-col divide-y divide-separator-border">
        {projects.map((p) => (
          <li key={p.id} className={ROW}>
            <div className="flex min-w-0 flex-col gap-1">
              <Link href={`/admin/projects/${p.id}`} className="break-words text-body-medium text-text-primary hover:text-portal-active hover:underline">
                {p.title}
              </Link>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption-1-regular text-text-secondary">
                <span className="tabular-nums">{p.referenceNumber}</span>
                <span>{p.blockName}</span>
                <span className="tabular-nums">{formatINRCompact(p.approvedBudget ?? p.estimatedBudget)}</span>
                <ProjectStatusBadge status={p.status} />
                {p.isFrozen ? <FrozenChip /> : null}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <ApproveProject id={p.id} name={p.title} status={p.status} isFrozen={p.isFrozen} powers={powers} />
              <ProjectActions id={p.id} name={p.title} isFrozen={p.isFrozen} isDirect={p.isHistorical} powers={powers} />
            </div>
          </li>
        ))}
      </ul>
    </SurfaceCard>
  );
}

/** The bank account and its latest passbook entries, with the same actions. Hidden until an account exists. */
export function ManageFunds({funds}: {funds: FundDashboard}) {
  const {account, accountFreeze} = funds;
  if (!account) return null;
  const isLedgerFrozen = accountFreeze !== null;
  return (
    <SurfaceCard
      title="Manage fund records"
      action={
        <ButtonLink href="/dc/funds" size="small" variant="ghost">
          Full passbook
        </ButtonLink>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {accountFreeze ? <FrozenBanner info={accountFreeze} /> : null}
        <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="break-words text-body-semibold text-text-primary">{account.accountName}</p>
            <p className="break-words text-caption-1-regular text-text-secondary">
              {account.bankName} · Opening balance <span className="tabular-nums">{formatINR(account.openingBalance)}</span> on {formatDate(account.openingBalanceDate)}
            </p>
          </div>
          <FundAccountActions account={account} isFrozen={isLedgerFrozen} />
        </div>
        {funds.entries.length > 0 ? (
          <ul className="flex flex-col divide-y divide-separator-border">
            {funds.entries.slice(0, ENTRIES_SHOWN).map((entry) => (
              <li key={entry.id} className={ROW}>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="break-words text-body-medium text-text-primary">
                    <span className="tabular-nums">
                      {entry.direction === 'DEBIT' ? '−' : '+'}
                      {formatINR(entry.amount)}
                    </span>{' '}
                    · {entry.sourceName ?? entry.organizationName ?? ENTRY_TYPE_LABEL[entry.entryType]}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption-1-regular text-text-secondary">
                    <span>{formatDate(entry.transactionDate)}</span>
                    <span>{ENTRY_TYPE_LABEL[entry.entryType] ?? entry.entryType}</span>
                    <span className="break-words">{entry.narration}</span>
                    {entry.isFrozen ? <FrozenChip /> : null}
                  </div>
                </div>
                <FundEntryActions entry={entry} companies={funds.corporates} isLedgerFrozen={isLedgerFrozen} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
