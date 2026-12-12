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
import {en, type Dict} from '@/lib/i18n/en';
import {fmt} from '@/lib/i18n/config';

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

/** Section heading for public pages. `eyebrow` is accepted for older call sites but no longer rendered: the heading carries the section on its own. */
export function SectionTitle({title, description, action}: {eyebrow?: string; title: string; description?: string; action?: ReactNode}) {
  const firstSentence = description?.trim().split(/(?<=[.!?])\s+/)[0];
  const shortDescription = firstSentence && firstSentence.length > 132
    ? firstSentence.slice(0, 129).trimEnd() + '…'
    : firstSentence;
  return (
    <div className="section-title">
      <div className="section-title-text">
        <h2>{title}</h2>
        {shortDescription ? <p>{shortDescription}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** `t` is the request dictionary from getT() (server) or useT() (client); defaults to English. */
export function SectorBadge({sector, t = en}: {sector: Sector; t?: Dict}) {
  const m = SECTOR_META[sector];
  return <Badge variant={m.color} label={t.tax.sectors[sector].label} />;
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

export function ProjectCard({p, t = en}: {p: ProjectCardData; t?: Dict}) {
  const stage = stageIndex(p.status);
  const c = t.explore.card;
  const stageLabel = (t.tax.stages as Record<string, string>)[LIFECYCLE_STAGES[stage]] ?? LIFECYCLE_STAGES[stage];
  return (
    <ClickableCard href={`/projects/${p.slug}`} label={fmt(c.open, {title: p.title})} padding={5} height="100%">
      <VStack gap={3} height="100%">
        <HStack gap={1.5} wrap="wrap">
          <SectorBadge sector={p.sector} t={t} />
          <ProjectStatusBadge status={p.status} label={t.tax.status[p.status]} />
        </HStack>
        <VStack gap={1}>
          <Text weight="semibold" size="lg" maxLines={2}>
            {p.title}
          </Text>
          <Text type="supporting" size="sm">
            {[p.village, p.panchayat && p.panchayat !== p.village ? p.panchayat : null, fmt(t.tax.blockSuffix, {name: p.blockName})].filter(Boolean).join(' · ')}
          </Text>
        </VStack>
        <HStack gap={4} wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              {c.estimatedCost}
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatINRCompact(p.estimatedBudget)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              {c.beneficiaries}
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatNumber(p.targetBeneficiaries)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="xsm">
              {c.readiness}
            </Text>
            <Text weight="semibold">{(t.tax.readiness as Record<string, string>)[p.readinessStatus] ?? READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}</Text>
          </VStack>
        </HStack>
        <VStack gap={1}>
          <HStack hAlign="between">
            <Text type="supporting" size="xsm">
              {c.lifecycle}
            </Text>
            <Text type="supporting" size="xsm" weight="semibold">
              {stageLabel} · {stage + 1}/{LIFECYCLE_STAGES.length}
            </Text>
          </HStack>
          <ProgressBar label={fmt(c.lifecycleLabel, {stage: stageLabel})} isLabelHidden value={stage + 1} max={LIFECYCLE_STAGES.length} variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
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
export function Stat({label, value, definition, href, t = en}: {label: string; value: ReactNode; definition: string; href?: string; t?: Dict}) {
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
    <ClickableCard href={href} label={fmt(t.explore.card.viewDetails, {label})} padding={5} height="100%">
      {body}
    </ClickableCard>
  ) : (
    body
  );
}
