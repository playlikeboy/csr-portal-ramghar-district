/** Public-site building blocks built purely with BoardUI tokens & components (server-safe). */
import type {ReactNode} from 'react';
import Link from 'next/link';
import {RiArrowRightLine, RiArrowRightUpLine} from '@remixicon/react';
import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {StatusDot} from '@/components/base/badges/status-dot';
import type {ProjectStatus, Sector} from '@/server/db/schema';
import {SECTOR_META, formatINRCompact, formatDate, formatNumber} from '@/lib/format';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {en, type Dict} from '@/lib/i18n/en';
import {fmt} from '@/lib/i18n/config';
import {coverSrc} from '@/lib/cover-art';
import {cx} from '@/utils/cx';

const SECTOR_CHIP_COLOR: Record<string, ChipColor> = {
  blue: 'blue',
  cyan: 'cyan',
  green: 'lime',
  orange: 'orange',
  pink: 'rose',
  purple: 'purple',
  red: 'rose',
  teal: 'cyan',
  yellow: 'yellow',
};

const TONE_DOT: Record<'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent', 'green' | 'yellow' | 'indigo'> = {
  neutral: 'indigo',
  info: 'indigo',
  warning: 'yellow',
  success: 'green',
  danger: 'yellow',
  accent: 'indigo',
};

/** Centered max-width page band using BoardUI semantic surfaces. */
export function Band({
  children,
  variant = 'transparent',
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
    <section
      id={id}
      className={cx(
        'px-4 py-8 sm:px-6 sm:py-10',
        variant === 'muted' && 'border-y border-separator-border bg-background-secondary-default',
        variant === 'section' && 'bg-background-primary-default',
        className,
      )}
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">{children}</div>
    </section>
  );
}

/** Section heading for public pages. */
export function SectionTitle({title, description, action}: {eyebrow?: string; title: string; description?: string; action?: ReactNode}) {
  const text = description?.trim();
  const sentences = text ? text.split(/(?<=[.!?])\s+/) : [];
  let short = sentences.slice(0, 2).join(' ');
  if (short.length > 260) short = `${(sentences[0] ?? short).slice(0, 257).trimEnd()}…`;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-t border-separator-border pt-4">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 className="text-title-2-semibold text-text-primary">{title}</h2>
        {short ? <p className="text-body-regular text-text-secondary">{short}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SectorBadge({sector, t = en}: {sector: Sector; t?: Dict}) {
  const m = SECTOR_META[sector];
  return (
    <Chip variant="caption" color={SECTOR_CHIP_COLOR[m.color] ?? 'neutral'}>
      {t.tax.sectors[sector].label}
    </Chip>
  );
}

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
  needStatement: string;
  departmentName: string;
  coverImageUrl?: string | null;
  isDemo: boolean;
  referenceNumber: string;
}

/**
 * Dense project list rows built with BoardUI surfaces & semantic tokens.
 */
export function ProjectBoard({
  projects,
  t = en,
  isOnDark = false,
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
      role="region"
      aria-label={ariaLabel ?? c.boardAria}
      className={cx(
        'overflow-hidden rounded-none border',
        isOnDark
          ? 'border-white/15 bg-neutral-950 text-white'
          : 'border-border-button-default bg-background-primary-default text-text-primary',
      )}
    >
      {showHead ? (
        <div
          aria-hidden="true"
          className={cx(
            'hidden grid-cols-[120px_minmax(0,1fr)_160px_120px_28px] items-center gap-4 border-b px-5 py-2.5 text-caption-1-semibold uppercase tracking-wide md:grid',
            isOnDark ? 'border-white/15 text-white/60' : 'border-separator-border text-text-tertiary',
          )}
        >
          <span>{c.boardRef}</span>
          <span>{c.boardColProject}</span>
          <span>{c.boardStage}</span>
          <span className="text-end">{c.boardCost}</span>
          <span />
        </div>
      ) : null}
      <ol className={cx('divide-y', isOnDark ? 'divide-white/15' : 'divide-separator-border')}>
        {projects.map((p) => {
          const stage = stageIndex(p.status);
          const stageLabel = (t.tax.stages as Record<string, string>)[LIFECYCLE_STAGES[stage]] ?? LIFECYCLE_STAGES[stage];
          const place = [p.village, p.panchayat && p.panchayat !== p.village ? p.panchayat : null, fmt(t.tax.blockSuffix, {name: p.blockName})]
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={p.slug}>
              <Link
                href={`/projects/${p.slug}`}
                className={cx(
                  'grid grid-cols-1 items-center gap-2 px-5 py-3.5 transition-colors md:grid-cols-[120px_minmax(0,1fr)_160px_120px_28px] md:gap-4',
                  isOnDark ? 'hover:bg-white/5' : 'hover:bg-background-secondary-default',
                )}
              >
                <span className={cx('font-mono text-caption-1-medium tabular-nums', isOnDark ? 'text-white/70' : 'text-text-tertiary')}>
                  {p.referenceNumber}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={cx('truncate text-body-medium font-medium', isOnDark ? 'text-white' : 'text-text-primary')}>
                    {p.title}
                  </span>
                  <span className={cx('truncate text-body-2-regular', isOnDark ? 'text-white/70' : 'text-text-secondary')}>
                    {place}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-body-2-medium">
                  <StatusDot color={TONE_DOT[STATUS_META[p.status].tone]} halo={false} />
                  <span>{stageLabel}</span>
                </span>
                <span className="font-mono text-body-medium font-semibold tabular-nums md:text-end">
                  {formatINRCompact(p.estimatedBudget)}
                </span>
                <RiArrowRightLine className="hidden size-4 text-foreground-icon-tertiary md:block" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Project discovery cards built with BoardUI cards and tokens. */
export function ProjectCards({projects, t}: {projects: ProjectCardData[]; t: Dict}) {
  const c = t.explore.projects;
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label={c.title}>
      {projects.map((project) => (
        <li key={project.slug} className="min-w-0">
          <article className="group flex h-full flex-col overflow-hidden rounded-none border border-border-button-default bg-background-primary-default shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-4 py-2.5 text-portal-panel-header-text">
              <span className="truncate font-mono text-caption-1-semibold text-portal-panel-header-text">
                {project.referenceNumber} · {project.departmentName}
              </span>
            </header>
            {project.coverImageUrl ? (
              <Link
                href={`/projects/${project.slug}`}
                className="relative block h-44 w-full overflow-hidden border-b border-separator-border bg-background-secondary-default"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverSrc(project.coverImageUrl)}
                  alt={project.title}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
            ) : null}
            <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectorBadge sector={project.sector} t={t} />
                <Chip color="soft" variant="caption">
                  {t.tax.status[project.status]}
                </Chip>
              </div>
              <h2 className="text-headline-medium text-text-primary">
                <Link href={`/projects/${project.slug}`} className="hover:text-portal-active hover:underline">
                  {project.title}
                </Link>
              </h2>
              <p className="line-clamp-3 text-body-2-regular text-text-secondary">{project.needStatement}</p>
              <dl className="mt-auto grid gap-2 border-y border-separator-border py-3 text-body-2-regular">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">{c.colLocation}</dt>
                  <dd className="text-end font-medium text-text-primary">
                    {[project.village, project.panchayat, project.blockName].filter(Boolean).join(' · ')}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">{c.colCost}</dt>
                  <dd className="font-mono font-semibold text-portal-kpi-accent tabular-nums">{formatINRCompact(project.estimatedBudget)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">{c.colPeople}</dt>
                  <dd className="font-mono font-semibold text-text-primary tabular-nums">
                    {project.targetBeneficiaries === null ? '—' : formatNumber(project.targetBeneficiaries)}
                  </dd>
                </div>
              </dl>
            </div>
            <Link
              href={`/projects/${project.slug}`}
              className="inline-flex items-center justify-between gap-2 border-t border-separator-border bg-portal-surface-tint px-4 py-2.5 text-body-2-semibold text-portal-active hover:bg-background-secondary-default hover:underline"
            >
              <span>{c.viewProject}</span>
              <RiArrowRightUpLine className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
}

/** The seven lifecycle stages as stations on one responsive horizontal/grid line. */
export function LifecycleLine({
  active,
  t = en,
  dates,
  counts,
  hrefFor,
  ariaLabel,
}: {
  active?: number;
  t?: Dict;
  dates?: Map<string, Date | string>;
  counts?: Record<string, number>;
  hrefFor?: (stage: (typeof LIFECYCLE_STAGES)[number]) => string;
  onMuted?: boolean;
  ariaLabel?: string;
}) {
  return (
    <ol
      aria-label={ariaLabel ?? t.explore.home.stepsAria}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7"
    >
      {LIFECYCLE_STAGES.map((stage, i) => {
        const state = active === undefined ? 'overview' : i < active ? 'done' : i === active ? 'current' : 'next';
        const label = (t.tax.stages as Record<string, string>)[stage] ?? stage;
        const body = (
          <div
            className={cx(
              'flex h-full flex-col gap-1 rounded-none border p-3 transition-colors',
              state === 'current'
                ? 'border-accent-500 bg-accent-50/50 dark:bg-accent-950/30'
                : state === 'done'
                  ? 'border-border-button-default bg-background-primary-default'
                  : 'border-separator-border bg-background-secondary-default',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-caption-1-semibold text-text-tertiary">0{i + 1}</span>
              <StatusDot
                color={state === 'done' ? 'green' : state === 'current' ? 'indigo' : 'yellow'}
                halo={state === 'current'}
              />
            </div>
            <span className="text-body-2-medium font-semibold text-text-primary">{label}</span>
            {dates?.get(stage) ? (
              <span className="text-caption-1-regular text-text-tertiary">{formatDate(dates.get(stage)!)}</span>
            ) : null}
            {counts ? (
              <span className="text-caption-1-regular text-text-secondary">
                {fmt(t.explore.home.routeCount, {n: formatNumber(counts[stage] ?? 0)})}
              </span>
            ) : null}
          </div>
        );

        return (
          <li key={stage}>
            {hrefFor ? (
              <Link href={hrefFor(stage)} className="block h-full hover:opacity-90">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}
