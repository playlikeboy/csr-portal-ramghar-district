import {ButtonLink} from '@/components/base/buttons/button';
import {ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {DEMO_LOGINS} from './pitch-content';

export function DemoLoginsTable() {
  return (
    <SimpleTable headers={['Role', 'Email', 'What this role can do', '']}>
      {DEMO_LOGINS.map((r) => (
        <SimpleRow key={r.id}>
          <SimpleCell>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-text-primary">{r.role}</span>
              {r.id === 'dc' ? <ToneChip tone="accent" label="Executive View" /> : null}
            </div>
          </SimpleCell>
          <SimpleCell>
            {r.emails.length ? (
              <div className="flex flex-col gap-1">
                {r.emails.map((e) => (
                  <code key={e} className="rounded bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-regular text-text-primary" dir="ltr">
                    {e}
                  </code>
                ))}
              </div>
            ) : (
              <span className="text-text-secondary">No login needed</span>
            )}
          </SimpleCell>
          <SimpleCell>
            <span className="text-text-secondary">{r.can}</span>
          </SimpleCell>
          <SimpleCell align="end">
            {r.emails.length ? (
              <ButtonLink href={`/login?demo=${encodeURIComponent(r.id)}`} size="small" variant={r.id === 'dc' ? 'primary' : 'secondary'}>
                {r.id === 'dc' ? 'Quick fill DC login' : 'Quick fill & sign in'}
              </ButtonLink>
            ) : (
              <ButtonLink href="/" size="small" variant="secondary">
                Visit
              </ButtonLink>
            )}
          </SimpleCell>
        </SimpleRow>
      ))}
    </SimpleTable>
  );
}
