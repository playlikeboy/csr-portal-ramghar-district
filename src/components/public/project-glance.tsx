import {RiFundsLine, RiGroupLine, RiProgress4Line, RiTimeLine, type RemixiconComponentType} from '@remixicon/react';
import {fmt} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import {formatINRCompact, formatNumber} from '@/lib/format';

type Props = {
  t: Dict;
  estimatedBudget: number;
  targetBeneficiaries: number | null;
  durationMonths: number | null;
  /** Average milestone progress, or null when no milestones are recorded. */
  progressPct: number | null;
};

interface GlanceItem {
  key: string;
  icon: RemixiconComponentType;
  label: string;
  value: string;
}

/** The four numbers most people open a project page for. Unknown ones are left out. */
export function ProjectGlance({t, estimatedBudget, targetBeneficiaries, durationMonths, progressPct}: Props) {
  const d = t.explore.detail;
  const items: GlanceItem[] = [
    ...(estimatedBudget > 0 ? [{key: 'cost', icon: RiFundsLine, label: d.estimated, value: formatINRCompact(estimatedBudget)}] : []),
    ...(targetBeneficiaries ? [{key: 'people', icon: RiGroupLine, label: d.facts.beneficiaries, value: formatNumber(targetBeneficiaries)}] : []),
    ...(durationMonths ? [{key: 'duration', icon: RiTimeLine, label: d.facts.duration, value: fmt(d.facts.durationMonths, {n: durationMonths})}] : []),
    ...(progressPct === null ? [] : [{key: 'progress', icon: RiProgress4Line, label: d.progressTitle, value: `${progressPct}%`}]),
  ];
  if (items.length === 0) return null;
  return (
    <dl className="flex flex-wrap border border-border-button-default bg-background-primary-default shadow-2xs">
      {items.map((item) => (
        <div key={item.key} className="flex min-w-[50%] flex-1 items-center gap-3 border-separator-border px-4 py-3.5 not-last:border-e sm:min-w-0">
          <item.icon className="hidden size-6 shrink-0 text-portal-active sm:block" aria-hidden />
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-caption-1-regular text-text-secondary">{item.label}</dt>
            <dd className="font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
