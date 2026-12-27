import type {Metadata} from 'next';
import {SettingEditor} from '@/components/reports/master-data';
import {MetadataGrid, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {isEmailConfigured} from '@/server/email';
import {isDemoMode} from '@/server/env';

export const metadata: Metadata = {title: 'System settings'};

const EDITABLE: Array<{key: string; label: string; description: string; kind: 'number' | 'text' | 'longtext'; fallback: string | number}> = [
  {
    key: 'milestone_due_soon_days',
    label: 'Milestone “due soon” window (days)',
    description: 'Milestones due within this many days are highlighted and notified.',
    kind: 'number',
    fallback: 14,
  },
  {
    key: 'reporting_reminder_days',
    label: 'Reporting reminder (days before period end)',
    description: 'When partners are reminded to submit progress and financial reports.',
    kind: 'number',
    fallback: 7,
  },
  {
    key: 'public_disclaimer',
    label: 'Portal notice',
    description: 'Optional public portal notice recorded in system settings.',
    kind: 'longtext',
    fallback: '',
  },
  {
    key: 'support_contact_note',
    label: 'Support contact note',
    description: 'Shown on the contact page. Use an official office address, never a personal number.',
    kind: 'text',
    fallback: '',
  },
];

export default async function SettingsPage() {
  await requirePageActor({workspace: 'admin', permission: 'settings.manage', next: '/admin/settings'});
  const rows = await getDb().select().from(schema.systemSetting);
  const map = new Map(rows.map((r) => [r.key, r]));
  const demo = isDemoMode();
  const email = isEmailConfigured();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-5">
      <PageHeader
        title="System settings"
        description="Operational settings. Every change is recorded in the audit trail. Secrets and API keys are managed in the hosting environment and are never shown here."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Settings'}]}
      />
      <SurfaceCard title="Environment" className="w-full min-w-0">
        <MetadataGrid
          className="!grid-cols-1 w-full min-w-0 [&_dd]:break-words [&_span]:break-words"
          items={[
            {
              label: 'Preview presets',
              value: (
                <div className="flex flex-wrap items-center gap-2">
                  <ToneChip tone={demo ? 'orange' : 'green'} label={demo ? 'On' : 'Off'} />
                  <span className="text-body-2-regular text-text-secondary">
                    Controlled by the DEMO_MODE environment variable.
                  </span>
                </div>
              ),
            },
            {
              label: 'Email delivery',
              value: (
                <div className="flex flex-wrap items-center gap-2">
                  <ToneChip tone={email ? 'green' : 'neutral'} label={email ? 'Configured' : 'Not configured'} />
                  <span className="text-body-2-regular text-text-secondary">
                    {email
                      ? 'Notifications are also sent by email.'
                      : 'Notifications appear in the portal only. Add EMAIL_API_KEY and EMAIL_FROM to enable email.'}
                  </span>
                </div>
              ),
            },
          ]}
        />
      </SurfaceCard>
      <SurfaceCard title="Workflow and content" className="w-full min-w-0">
        <div className="flex w-full min-w-0 flex-col gap-5 [&_.max-w-xs]:max-w-none [&_input]:w-full [&_textarea]:w-full">
          {EDITABLE.map((s) => {
            const row = map.get(s.key);
            const raw = row?.value as unknown;
            const value = typeof raw === 'number' || typeof raw === 'string' ? raw : s.fallback;
            return (
              <div key={s.key} className="flex w-full min-w-0 flex-col gap-1 border-b border-separator-border pb-4 last:border-b-0 last:pb-0">
                <SettingEditor settingKey={s.key} label={s.label} description={s.description} kind={s.kind} value={value} />
                <span className="text-caption-1-regular text-text-secondary">
                  {row?.updatedAt ? `Last changed ${formatDateTime(row.updatedAt)}` : 'Using default value'}
                </span>
              </div>
            );
          })}
        </div>
      </SurfaceCard>
    </div>
  );
}
