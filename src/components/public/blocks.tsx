/** Public-site building blocks (server-safe). */
import type {ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Divider} from '@astryxdesign/core/Divider';
import {ProgressBar} from '@/components/ui/progress';
import type {ProjectStatus, Sector} from '@/server/db/schema';
import {SECTOR_META, READINESS_LABEL, formatINRCompact, formatNumber} from '@/lib/format';
import {ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';

/** Centred, max-width page band. */
export function Band({children, variant = 'transparent', padding = 8}: {children: ReactNode; variant?: 'transparent' | 'muted' | 'section'; padding?: 4 | 6 | 8 | 10}) {
  return (
    <Section variant={variant} padding={padding} paddingInline={6}>
      <Center axis="horizontal">
        <VStack gap={6} maxWidth={1200} width="100%">
          {children}
        </VStack>
      </Center>
    </Section>
  );
}

export function SectionTitle({eyebrow, title, description, action}: {eyebrow?: string; title: string; description?: string; action?: ReactNode}) {
  return (
    <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
      <VStack gap={1} maxWidth={760}>
        {eyebrow ? (
          <Text type="label" color="accent" weight="semibold">
            {eyebrow}
          </Text>
        ) : null}
        <Heading level={2}>{title}</Heading>
        {description ? (
          <Text type="large" color="secondary" as="p">
            {description}
          </Text>
        ) : null}
      </VStack>
      {action}
    </HStack>
  );
}

export function SectorBadge({sector}: {sector: Sector}) {
  const m = SECTOR_META[sector];
  return <Badge variant={m.color} label={m.label} />;
}

/** Position of a status in the 7-stage public lifecycle, 0-based. */
export function stageIndex(status: ProjectStatus) {
  const i = LIFECYCLE_STAGES.indexOf(STATUS_META[status].stage as (typeof LIFECYCLE_STAGES)[number]);
  return i < 0 ? 0 : i;
}

export interface ProjectCardData {
  slug: string;
  title: string;
  sector: Sector;
  status: ProjectStatus;
  readinessStatus: string;
  blockName: string;
  panchayat: string | null;
  village: string | null;
  estimatedBudget: number;
  targetBeneficiaries: number | null;
  departmentName: string;
  isDemo: boolean;
  referenceNumber: string;
}

export function ProjectCard({p}: {p: ProjectCardData}) {
  const stage = stageIndex(p.status);
  return (
    <ClickableCard href={`/projects/${p.slug}`} label={`Open project: ${p.title}`} padding={5} height="100%">
      <VStack gap={3} height="100%">
        <HStack gap={1.5} wrap="wrap">
          <SectorBadge sector={p.sector} />
          <ProjectStatusBadge status={p.status} />
        </HStack>
        <VStack gap={1}>
          <Text weight="semibold" size="lg" maxLines={2}>
            {p.title}
          </Text>
          <Text type="supporting" size="sm">
            {[p.village, p.panchayat && p.panchayat !== p.village ? p.panchayat : null, `${p.blockName} block`].filter(Boolean).join(' · ')}
          </Text>
        </VStack>
        <HStack gap={4} wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              Estimated cost
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatINRCompact(p.estimatedBudget)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              Target beneficiaries
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatNumber(p.targetBeneficiaries)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              Readiness
            </Text>
            <Text weight="semibold">{READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}</Text>
          </VStack>
        </HStack>
        <VStack gap={1}>
          <HStack hAlign="between">
            <Text type="supporting" size="xsm">
              Lifecycle
            </Text>
            <Text type="supporting" size="xsm" weight="semibold">
              {LIFECYCLE_STAGES[stage]} · {stage + 1}/{LIFECYCLE_STAGES.length}
            </Text>
          </HStack>
          <ProgressBar label={`Lifecycle stage: ${LIFECYCLE_STAGES[stage]}`} isLabelHidden value={stage + 1} max={LIFECYCLE_STAGES.length} variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
        </VStack>
        <Divider />
        <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
          <Text type="supporting" size="xsm">
            {p.referenceNumber} · {p.departmentName}
          </Text>
          <DemoTag isDemo={p.isDemo} compact />
        </HStack>
      </VStack>
    </ClickableCard>
  );
}

/** Stat with a definition line — every public number states what it counts. */
export function Stat({label, value, definition, href}: {label: string; value: ReactNode; definition: string; href?: string}) {
  const body = (
    <VStack gap={1}>
      <Text type="supporting">{label}</Text>
      <Text size="3xl" weight="bold" hasTabularNumbers>
        {value}
      </Text>
      <Text type="supporting" size="xsm" as="p">
        {definition}
      </Text>
    </VStack>
  );
  return href ? (
    <ClickableCard href={href} label={`${label}: view details`} padding={5} height="100%">
      {body}
    </ClickableCard>
  ) : (
    body
  );
}
