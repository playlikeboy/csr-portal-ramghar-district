import {ButtonLink} from '@/components/base/buttons/button';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {DEMO_LOGINS} from './pitch-content';

export function DemoLoginsTable() {
  return (
    <SimpleTable headers={['Role', 'Email', 'What this role can do', '']}>
      {DEMO_LOGINS.map((r) => (
        <SimpleRow key={r.id}>
          <SimpleCell>
            <span className="font-semibold text-text-primary">{r.role}</span>
          </SimpleCell>
          <SimpleCell>
            {r.emails.length ? (
              <div className="flex flex-col gap-1">
                {r.emails.map((e) => (
                  <code key={e} className="rounded bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-regular text-text-primary">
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
              <ButtonLink href="/login" size="small" variant="primary">
                Sign in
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
