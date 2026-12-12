/** Public-site building blocks (server-safe). */
import type {CSSProperties, ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {VStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import type {ProjectStatus, Sector} from '@/server/db/schema';
import {SECTOR_META, formatINRCompact, formatDate, formatNumber} from '@/lib/format';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {en, type Dict} from '@/lib/i18n/en';
import {fmt} from '@/lib/i18n/config';

/** Centred, max-width page band. */
export function Band({
  children,
  variant = 'transparent',
  padding = 8,
  className,
  id,
}: {
  children: ReactNode;
  variant?: 'transparent' | 'muted' | 'section';
  padding?: 4 | 6 | 8 | 10;
  className?: string;
  id?: string;
}) {
  return (
    <Section variant={variant} padding={padding} paddingInline={6} className={className} id={id}>
      <Center axis="horizontal">
        <VStack gap={6} maxWidth={1200} width="100%">
          {children}
        </VStack>
      </Center>
    </Section>
  );
}

/** Section heading for public pages: a top rule, the title, and one plain supporting sentence. */
export function SectionTitle({title, description, action}: {eyebrow?: string; title: string; description?: string; action?: ReactNode}) {
  const text = description?.trim();
  const sentences = text ? text.split(/(?<=[.!?])\s+/) : [];
  let short = sentences.slice(0, 2).join(' ');
  if (short.length > 260) short = (sentences[0] ?? short).slice(0, 257).trimEnd() + '…';
  return (
    <div className="section-head">
      <div className="section-head-text">
        <h2>{title}</h2>
        {short ? <p>{short}</p> : null}
      </div>
      {action ? <div className="section-head-action">{action}</div> : null}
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

/**
 * Departure-board rows: the portal's native way of listing projects.
 * One line per project, readable left to right, linkable end to end.
 */
export function ProjectBoard({
  projects,
  t = en,
  isOnDark = false,
  isPlain = false,
  showHead = true,
  ariaLabel,
}: {
  projects: ProjectCardData[];
  t?: Dict;
  isOnDark?: boolean;
  isPlain?: boolean;
  showHead?: boolean;
  ariaLabel?: string;
}) {
  const c = t.explore.home;
  return (
    <div
      className={`project-board${isOnDark ? ' is-on-dark' : ''}${isPlain ? ' is-plain' : ''}`}
      role="region"
      aria-label={ariaLabel ?? c.boardAria}
    >
      {showHead ? (
        <div className="board-head" aria-hidden="true">
          <span>{c.boardRef}</span>
          <span>{c.boardColProject}</span>
          <span>{c.boardStage}</span>
          <span>{c.boardCost}</span>
          <span />
        </div>
      ) : null}
      <ol className="board-list">
        {projects.map((p) => {
          const stage = stageIndex(p.status);
          const stageLabel = (t.tax.stages as Record<string, string>)[LIFECYCLE_STAGES[stage]] ?? LIFECYCLE_STAGES[stage];
          const place = [p.village, p.panchayat && p.panchayat !== p.village ? p.panchayat : null, fmt(t.tax.blockSuffix, {name: p.blockName})]
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={p.slug} className="board-row">
              <Link className="board-link" href={`/projects/${p.slug}`}>
                <span className="board-ref">{p.referenceNumber}</span>
                <span className="board-project">
                  <span className="board-name">{p.title}</span>
                  <span className="board-place">{place}</span>
                </span>
                <span className="board-stage">
                  <span className="stage-dot" data-tone={STATUS_META[p.status].tone} aria-hidden="true" />
                  <span className="board-stage-label">{stageLabel}</span>
                </span>
                <span className="board-cost">{formatINRCompact(p.estimatedBudget)}</span>
                <span className="board-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * The seven lifecycle stages as stations on one line.
 * `active` is the 0-based current stage; earlier stations fill in.
 */
export function LifecycleLine({
  active,
  t = en,
  dates,
  counts,
  hrefFor,
  onMuted = false,
  ariaLabel,
}: {
  active?: number;
  t?: Dict;
  dates?: Map<string, Date>;
  counts?: Record<string, number>;
  hrefFor?: (stage: (typeof LIFECYCLE_STAGES)[number]) => string;
  onMuted?: boolean;
  ariaLabel?: string;
}) {
  const progress = active === undefined || LIFECYCLE_STAGES.length < 2
    ? 0
    : (Math.max(0, Math.min(active, LIFECYCLE_STAGES.length - 1)) / (LIFECYCLE_STAGES.length - 1)) * 100;
  return (
    <ol
      className={`route-line${onMuted ? ' is-on-muted' : ''}`}
      style={{'--route-progress': `${progress}%`} as CSSProperties}
      aria-label={ariaLabel ?? t.explore.home.stepsAria}
    >
      {LIFECYCLE_STAGES.map((stage, i) => {
        const state = active === undefined ? 'overview' : i < active ? 'done' : i === active ? 'current' : 'next';
        const label = (t.tax.stages as Record<string, string>)[stage] ?? stage;
        const content = (
          <>
            <span className="route-dot" aria-hidden="true" />
            <span className="route-label">{label}</span>
            {dates?.get(stage) ? <span className="route-date">{formatDate(dates.get(stage)!)}</span> : null}
            {counts ? <span className="route-count">{fmt(t.explore.home.routeCount, {n: formatNumber(counts[stage] ?? 0)})}</span> : null}
          </>
        );
        return (
          <li key={stage} className="route-stop" data-state={state}>
            {hrefFor ? (
              <Link className="route-link" href={hrefFor(stage)}>
                {content}
              </Link>
            ) : (
              <span className="route-link">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
