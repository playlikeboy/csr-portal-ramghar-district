/**
 * Shared building blocks composed from Astryx components. Server-component safe (no hooks, no function props).
 */
import type {ReactNode} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import type {ProjectStatus} from '@/server/db/schema';
import {STATUS_META} from '@/server/workflow';
import {DEMO_LABEL} from '@/lib/format';

const TONE_TO_BADGE = {neutral: 'neutral', info: 'info', warning: 'warning', success: 'success', danger: 'error', accent: 'teal'} as const;
const TONE_TO_DOT = {neutral: 'neutral', info: 'accent', warning: 'warning', success: 'success', danger: 'error', accent: 'accent'} as const;

/** `label` overrides the English status text (public pages pass the translated label). */
export function ProjectStatusBadge({status, label}: {status: ProjectStatus; label?: string}) {
  const m = STATUS_META[status];
  return <Badge variant={TONE_TO_BADGE[m.tone]} label={label ?? m.label} />;
}

export function ProjectStatusDot({status}: {status: ProjectStatus}) {
  const m = STATUS_META[status];
  return (
    <HStack gap={1} vAlign="center">
      <StatusDot variant={TONE_TO_DOT[m.tone]} label={m.label} />
      <Text type="supporting">{m.label}</Text>
    </HStack>
  );
}

/** Mandatory label on every unverified/illustrative record. */
export function DemoTag({isDemo = true, compact}: {isDemo?: boolean; compact?: boolean}) {
  if (!isDemo) return null;
  return <Badge variant="orange" label={compact ? 'Illustrative demo data' : DEMO_LABEL} />;
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Array<{label: string; href?: string}>;
  eyebrow?: ReactNode;
}) {
  return (
    <VStack gap={2}>
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <Breadcrumbs>
          {breadcrumbs.map((b) => (
            <BreadcrumbItem key={b.label} href={b.href}>
              {b.label}
            </BreadcrumbItem>
          ))}
        </Breadcrumbs>
      ) : null}
      <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
        <VStack gap={1}>
          {eyebrow}
          <Heading level={1}>{title}</Heading>
          {description ? (
            <Text type="supporting" as="p" maxLines={2}>
              {typeof description === 'string' ? (() => {
                const first = description.trim().split(/(?<=[.!?])\s+/)[0] ?? description;
                return first.length > 132 ? first.slice(0, 129).trimEnd() + '…' : first;
              })() : description}
            </Text>
          ) : null}
        </VStack>
        {actions ? (
          <HStack gap={2} wrap="wrap">
            {actions}
          </HStack>
        ) : null}
      </HStack>
    </VStack>
  );
}

/** KPI tile with a definition line, so every number states what it counts. */
export function KpiTile({label, value, definition, tone}: {label: string; value: ReactNode; definition?: string; tone?: 'default' | 'muted'}) {
  return (
    <Card variant={tone === 'muted' ? 'muted' : 'default'}>
      <VStack gap={1}>
        <Text type="supporting">{label}</Text>
        <Text size="3xl" weight="semibold" hasTabularNumbers>
          {value}
        </Text>
        {definition ? <Text type="supporting" size="xsm" maxLines={1}>{definition}</Text> : null}
      </VStack>
    </Card>
  );
}
