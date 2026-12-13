'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {StatusDot} from '@/components/base/badges/status-dot';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {deptTransitionAction} from '@/server/actions/department';

/** Submit / resubmit with the completeness gate (re-checked on the server). */
export function SubmitCard({projectId, isResubmit, gaps}: {projectId: string; isResubmit: boolean; gaps: string[]}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ready = gaps.length === 0 && (!isResubmit || note.trim().length > 0);

  const submit = async () => {
    setSaving(true);
    setError(null);
    const res = await deptTransitionAction({projectId, key: isResubmit ? 'resubmit' : 'submit', reason: isResubmit ? note : null});
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast.success('Submitted. The department reviewer and the District CSR Cell have been notified.');
    router.refresh();
  };

  return (
    <SurfaceCard title={isResubmit ? 'Resubmit after changes' : 'Ready to submit?'}>
      <div className="flex flex-col gap-3">
        {error ? <AlertBanner status="error" title={error} /> : null}
        {gaps.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-body-2-regular text-text-secondary">Complete these fields first:</p>
            <ul className="flex flex-col gap-1.5">
              {gaps.map((g) => (
                <li key={g} className="flex items-center gap-2 text-body-2-regular text-text-primary">
                  <StatusDot color="yellow" halo={false} />
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-body-2-regular text-text-secondary">All required fields are complete. Submission locks the proposal for review.</p>
        )}
        {isResubmit ? (
          <Textarea label="What did you change?" value={note} onChange={setNote} rows={3} isRequired />
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink href={`/department/projects/${projectId}/edit`} variant="secondary">
            Edit proposal
          </ButtonLink>
          <Button variant="primary" isDisabled={!ready} isLoading={saving} onClick={() => void submit()}>
            {isResubmit ? 'Resubmit for review' : 'Submit for review'}
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}
