import type {ReactNode} from 'react';
import {RiAlertLine, RiCheckboxCircleLine, RiErrorWarningLine, RiInformationLine} from '@remixicon/react';
import {Breadcrumb, BreadcrumbItem} from '@/components/base/breadcrumb/breadcrumb';
import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {StatusDot} from '@/components/base/badges/status-dot';
import {EmptyIllustration} from '@/components/illustrations';
import type {ProjectStatus} from '@/server/db/schema';
import {STATUS_META} from '@/server/workflow';
import {cx} from '@/utils/cx';

const TONE_TO_CHIP: Record<'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent', ChipColor> = {
  neutral: 'neutral',
  info: 'blue',
  warning: 'orange',
  success: 'lime',
  danger: 'rose',
  accent: 'purple',
};

const TONE_TO_DOT: Record<'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent', 'green' | 'yellow' | 'indigo'> = {
  neutral: 'indigo',
  info: 'indigo',
  warning: 'yellow',
  success: 'green',
  danger: 'yellow',
  accent: 'indigo',
};

const LEGACY_COLOR_TO_CHIP: Record<string, ChipColor> = {
  neutral: 'neutral',
  info: 'blue',
  warning: 'orange',
  success: 'lime',
  danger: 'rose',
  error: 'rose',
  accent: 'purple',
  blue: 'blue',
  cyan: 'cyan',
  green: 'lime',
  lime: 'lime',
  orange: 'orange',
  pink: 'purple',
  purple: 'purple',
  red: 'rose',
  rose: 'rose',
  teal: 'cyan',
  yellow: 'yellow',
};

export function ToneChip({tone = 'neutral', label}: {tone?: string; label: string}) {
  return (
    <Chip variant="caption" color={LEGACY_COLOR_TO_CHIP[tone] ?? 'neutral'}>
      {label}
    </Chip>
  );
}

/** `label` overrides the English status text (public pages pass the translated label). */
export function ProjectStatusBadge({status, label}: {status: ProjectStatus; label?: string}) {
  const m = STATUS_META[status];
  return (
    <Chip variant="caption" color={TONE_TO_CHIP[m.tone]}>
      {label ?? m.label}
    </Chip>
  );
}

export function ProjectStatusDot({status}: {status: ProjectStatus}) {
  const m = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-body-2-medium text-text-secondary">
      <StatusDot color={TONE_TO_DOT[m.tone]} halo={false} />
      <span>{m.label}</span>
    </span>
  );
}

/** Kept for call-site compatibility. */
export function DemoTag(props: {isDemo?: boolean; compact?: boolean}) {
  void props;
  return null;
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  eyebrow,
  className,
  dataTour,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Array<{label: string; href?: string}>;
  eyebrow?: ReactNode;
  className?: string;
  dataTour?: string;
}) {
  const formattedDesc =
    typeof description === 'string'
      ? (() => {
          const first = description.trim().split(/(?<=[.!?])\s+/)[0] ?? description;
          return first.length > 140 ? `${first.slice(0, 137).trimEnd()}…` : first;
        })()
      : description;

  return (
    <header data-tour={dataTour} className={cx('flex min-w-0 max-w-full flex-col gap-2 border-b border-separator-border pb-4', className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <div className="min-w-0 max-w-full overflow-x-auto">
          <Breadcrumb>
            {breadcrumbs.map((b, idx) => (
              <BreadcrumbItem key={`${b.label}-${idx}`} href={b.href} current={idx === breadcrumbs.length - 1 && !b.href}>
                {b.label}
              </BreadcrumbItem>
            ))}
          </Breadcrumb>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="flex min-w-0 w-full flex-1 flex-col gap-1 sm:w-auto">
          {eyebrow ? <div className="flex min-w-0 max-w-full">{eyebrow}</div> : null}
          <h1 className="break-words text-title-2-medium text-text-primary">{title}</h1>
          {formattedDesc ? <p className="max-w-3xl break-words text-body-regular text-text-secondary">{formattedDesc}</p> : null}
        </div>
        {actions ? (
          <div data-tour="dash-actions" className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}

/** KPI tile with a definition line, built with BoardUI card surface tokens. */
export function KpiTile({
  label,
  value,
  definition,
  tone = 'default',
  className,
}: {
  label: string;
  value: ReactNode;
  definition?: string;
  tone?: 'default' | 'muted';
  className?: string;
}) {
  return (
    <div
      className={cx(
        'group flex min-w-0 max-w-full flex-col justify-between gap-1 overflow-hidden rounded-none border border-border-button-default border-t-2 border-t-portal-panel-header p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:border-t-portal-active hover:shadow-sm sm:p-4',
        tone === 'muted' ? 'bg-background-secondary-default' : 'bg-background-primary-default',
        className,
      )}
    >
      <span className="line-clamp-2 text-body-2-medium text-text-secondary">{label}</span>
      <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">{value}</span>
      {definition ? <span className="truncate text-caption-1-regular text-text-tertiary">{definition}</span> : null}
    </div>
  );
}

export function SurfaceCard({
  id,
  children,
  title,
  subtitle,
  action,
  tone = 'default',
  padding = 'md',
  className,
  dataTour,
}: {
  id?: string;
  children: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  tone?: 'default' | 'muted';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  dataTour?: string;
}) {
  const pad = {none: '', sm: 'p-3', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-6'}[padding];
  return (
    <div
      id={id}
      data-tour={dataTour}
      className={cx(
        'min-w-0 max-w-full rounded-none border border-border-button-default shadow-2xs',
        tone === 'muted' ? 'bg-background-secondary-default' : 'bg-background-primary-default',
        pad,
        className,
      )}
    >
      {title || subtitle || action ? (
        <div className={cx('flex min-w-0 flex-col gap-2 pb-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between', padding === 'none' && 'px-3 pt-4 sm:px-4')}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            {title ? <h2 className="break-words text-headline-medium text-text-primary">{title}</h2> : null}
            {subtitle ? <p className="break-words text-body-2-regular text-text-secondary">{subtitle}</p> : null}
          </div>
          {action ? <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function AlertBanner({
  tone,
  status,
  title,
  description,
  action,
  className,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  status?: 'info' | 'success' | 'warning' | 'danger' | 'error';
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const resolvedTone: 'info' | 'success' | 'warning' | 'danger' =
    tone ?? (status === 'error' ? 'danger' : status) ?? 'info';
  const styles = {
    info: {
      box: 'border-border-button-default bg-background-secondary-default text-text-primary',
      icon: 'text-accent-600',
      Icon: RiInformationLine,
    },
    success: {
      box: 'border-border-button-default bg-status-lime-background/40 text-text-primary',
      icon: 'text-status-lime-text',
      Icon: RiCheckboxCircleLine,
    },
    warning: {
      box: 'border-border-button-default bg-status-orange-background/40 text-text-primary',
      icon: 'text-status-orange-text',
      Icon: RiAlertLine,
    },
    danger: {
      box: 'border-border-error-default/40 bg-background-tertiary-error text-text-primary',
      icon: 'text-text-error-primary',
      Icon: RiErrorWarningLine,
    },
  }[resolvedTone];

  const Icon = styles.Icon;
  return (
    <div
      role={resolvedTone === 'danger' ? 'alert' : 'status'}
      className={cx('flex min-w-0 max-w-full flex-wrap items-start justify-between gap-3 rounded-none border px-3 py-3 sm:px-4', styles.box, className)}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className={cx('mt-0.5 size-4.5 shrink-0', styles.icon)} aria-hidden />
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="break-words text-body-medium text-text-primary">{title}</div>
          {description ? <div className="break-words text-body-2-regular text-text-secondary">{description}</div> : null}
        </div>
      </div>
      {action ? <div className="min-w-0 max-w-full">{action}</div> : null}
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  action,
  className,
  illustration = 'cityscape',
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  illustration?: 'cityscape' | 'growth' | false;
}) {
  return (
    <div
      className={cx(
        'flex min-w-0 max-w-full flex-col items-center justify-center gap-2 rounded-none border border-dashed border-border-button-default bg-background-secondary-default px-4 py-8 text-center sm:px-6 sm:py-10',
        className,
      )}
    >
      {illustration !== false ? (
        <EmptyIllustration scene={illustration} className="mb-1 max-w-[220px] sm:max-w-xs" />
      ) : null}
      <p className="break-words text-headline-medium text-text-primary">{title}</p>
      {description ? <p className="max-w-md break-words text-body-regular text-text-secondary">{description}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

type MetadataItem = {label: string; value: ReactNode};

/** Leaves out the fields nobody filled in, so a page shows no empty boxes. */
export const filledItems = (items: MetadataItem[]): MetadataItem[] =>
  items.filter((item) => item.value !== null && item.value !== undefined && item.value !== '' && item.value !== '—');

export function MetadataGrid({
  items,
  className,
}: {
  items: MetadataItem[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <dl className={cx('grid min-w-0 max-w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col gap-0.5 rounded-none border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
          <dt className="break-words text-caption-1-medium text-text-tertiary">{item.label}</dt>
          <dd className="break-words text-body-medium text-text-primary">{item.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Crisp csr.gov.in style rectangular panel with steel-blue header bar. */
export function PortalPanel({
  id,
  title,
  subtitle,
  action,
  tinted = false,
  padding = 'md',
  className,
  children,
}: {
  id?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  tinted?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  children: ReactNode;
}) {
  const pad = {none: '', sm: 'p-3', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-6'}[padding];
  return (
    <section
      id={id}
      className={cx(
        'min-w-0 max-w-full overflow-hidden rounded-none border border-border-button-default shadow-xs',
        tinted ? 'bg-portal-surface-tint' : 'bg-background-primary-default',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-3 py-3 text-portal-panel-header-text sm:px-5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="break-words text-body-medium font-semibold text-portal-panel-header-text">{title}</h2>
          {subtitle ? <span className="break-words text-caption-1-regular text-portal-panel-header-text/85">{subtitle}</span> : null}
        </div>
        {action ? <div className="min-w-0 max-w-full">{action}</div> : null}
      </div>
      <div className={cx('min-w-0 max-w-full', pad)}>{children}</div>
    </section>
  );
}
