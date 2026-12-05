import {formatINRCompact} from '@/lib/format';
import type {Dict} from '@/lib/i18n/dictionaries';
import {fmt} from '@/lib/i18n/config';

/**
 * "How CSR money is tracked": committed → released → spent → verified.
 * Each bar shows the step as a share of the commitment. The steps are never added together.
 */
export function MoneyFlow({commit, released, reported, verified, t}: {commit: number; released: number; reported: number; verified: number; t: Dict}) {
  const m = t.explore.home.money;
  const pct = (v: number) => (commit > 0 ? Math.min(100, Math.round((v / commit) * 100)) : 0);
  const steps = [
    {key: 'committed', label: m.committed.label, value: commit, def: m.committed.def, share: 100},
    {key: 'released', label: m.released.label, value: released, def: m.released.def, share: pct(released)},
    {key: 'spent', label: m.spent.label, value: reported, def: m.spent.def, share: pct(reported)},
    {key: 'checked', label: m.checked.label, value: verified, def: m.checked.def, share: pct(verified)},
  ];
  return (
    <ol className="money-flow" aria-label={m.ariaLabel}>
      {steps.map((s) => (
        <li key={s.key}>
          <span className="money-step">{s.label}</span>
          <span className="money-amount">{formatINRCompact(s.value)}</span>
          <span className="money-bar" role="img" aria-label={fmt(m.barLabel, {pct: s.share})}>
            <span style={{inlineSize: `${s.share}%`}} />
          </span>
          <p className="money-def">
            {s.def} {s.key !== 'committed' && commit > 0 ? fmt(m.share, {pct: s.share}) : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}
