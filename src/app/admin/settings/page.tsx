import type {Metadata} from 'next';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {isDemoMode} from '@/server/env';
import {isEmailConfigured} from '@/server/email';
import {formatDateTime} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';
import {SettingEditor} from '@/components/reports/master-data';

export const metadata: Metadata = {title: 'System settings'};

const EDITABLE: Array<{key: string; label: string; description: string; kind: 'number' | 'text' | 'longtext'; fallback: string | number}> = [
  {key: 'milestone_due_soon_days', label: 'Milestone “due soon” window (days)', description: 'Milestones due within this many days are highlighted and notified.', kind: 'number', fallback: 14},
  {key: 'reporting_reminder_days', label: 'Reporting reminder (days before period end)', description: 'When partners are reminded to submit progress and financial reports.', kind: 'number', fallback: 7},
  {key: 'public_disclaimer', label: 'Public disclaimer', description: 'Shown in the public site footer and on exported reports.', kind: 'longtext', fallback: 'Ramgarh CSR Connect is a proposed district platform. Figures are reported by departments and partners and are verified where marked.'},
  {key: 'support_contact_note', label: 'Support contact note', description: 'Shown on the contact page. Use an official office address, never a personal number.', kind: 'text', fallback: ''},
];

export default async function SettingsPage() {
  await requirePageActor({workspace: 'admin', permission: 'settings.manage', next: '/admin/settings'});
  const rows = await getDb().select().from(schema.systemSetting);
  const map = new Map(rows.map((r) => [r.key, r]));
  const demo = isDemoMode();
  const email = isEmailConfigured();
  return (
    <Layout
      height="auto"
      contentWidth={960}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader title="System settings" description="Operational settings. Every change is recorded in the audit trail. Secrets and API keys are managed in the hosting environment and are never shown here." breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Settings'}]} />
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Environment</Heading>
                <MetadataList>
                  <MetadataListItem label="Demo mode">
                    <HStack gap={2} vAlign="center">
                      {demo ? <Badge label="On" variant="orange" /> : <Badge label="Off" variant="green" />}
                      <Text size="sm" type="supporting">
                        Set by the DEMO_MODE deployment variable. When on, demo accounts work and demo records are labelled everywhere.
                      </Text>
                    </HStack>
                  </MetadataListItem>
                  <MetadataListItem label="Email delivery">
                    <HStack gap={2} vAlign="center">
                      {email ? <Badge label="Configured" variant="green" /> : <Badge label="Not configured" variant="neutral" />}
                      <Text size="sm" type="supporting">
                        {email ? 'Notifications are also sent by email.' : 'Notifications appear in the portal only. Add EMAIL_API_KEY and EMAIL_FROM to enable email.'}
                      </Text>
                    </HStack>
                  </MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>
            <Card>
              <VStack gap={5}>
                <Heading level={2}>Workflow and content</Heading>
                {EDITABLE.map((s) => {
                  const row = map.get(s.key);
                  const raw = row?.value as unknown;
                  const value = typeof raw === 'number' || typeof raw === 'string' ? raw : s.fallback;
                  return (
                    <VStack key={s.key} gap={1}>
                      <SettingEditor settingKey={s.key} label={s.label} description={s.description} kind={s.kind} value={value} />
                      <Text size="sm" type="supporting">
                        {row?.updatedAt ? `Last changed ${formatDateTime(row.updatedAt)}` : 'Using default value'}
                      </Text>
                    </VStack>
                  );
                })}
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
