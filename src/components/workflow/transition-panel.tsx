'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner} from '@/components/ui/common';
import {transitionProjectAction} from '@/server/actions/projects';
import type {TransitionKey} from '@/server/workflow';

export interface TransitionOption {
  key: TransitionKey;
  label: string;
  to: string;
  toLabel: string;
  tone?: 'primary' | 'secondary' | 'danger';
  requiresReason?: boolean;
  requiresReference?: boolean;
  blockedReason: string | null;
}

const DECISION_KEYS: TransitionKey[] = ['approve_for_listing', 'reject'];

export function TransitionPanel({projectId, transitions, emptyText}: {projectId: string; transitions: TransitionOption[]; emptyText?: string}) {
  const router = useRouter();
  const [active, setActive] = useState<TransitionOption | null>(null);
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (transitions.length === 0) {
    return <p className="text-body-2-regular text-text-secondary">{emptyText ?? 'No workflow action is available to your role at this stage.'}</p>;
  }

  const open = (t: TransitionOption) => {
    setActive(t);
    setReason('');
    setReference('');
    setError(null);
  };

  const confirm = async () => {
    if (!active) return;
    setIsSaving(true);
    setError(null);
    const res = await transitionProjectAction(projectId, active.key, reason || null, reference || null);
    setIsSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success(`${active.label}: project is now “${active.toLabel}”.`);
    setActive(null);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {transitions.map((t) => (
          <Button
            key={t.key}
            variant={t.tone === 'danger' ? 'danger' : t.tone === 'primary' ? 'primary' : 'secondary'}
            size="small"
            disabled={Boolean(t.blockedReason)}
            title={t.blockedReason ?? undefined}
            onClick={() => open(t)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {transitions.some((t) => t.blockedReason) ? (
        <div className="flex flex-col gap-1 text-caption-1-regular text-text-tertiary">
          {transitions
            .filter((t) => t.blockedReason)
            .map((t) => (
              <span key={t.key}>
                {t.label}: {t.blockedReason}
              </span>
            ))}
        </div>
      ) : null}

      <Modal size="md" isOpen={active !== null} onOpenChange={(o) => (!o ? setActive(null) : undefined)}>
        {active ? (
          <>
            <ModalHeader title={active.label} description={`The project will move to “${active.toLabel}”. This is recorded in the audit trail.`} />
            <ModalBody className="flex flex-col gap-4">
              {DECISION_KEYS.includes(active.key) ? (
                <AlertBanner
                  tone="info"
                  title="Formal decision"
                  description="Record only a decision taken by the competent authority. Enter the order / file reference exactly as issued."
                />
              ) : null}
              {error ? <AlertBanner tone="danger" title={error} /> : null}
              <Textarea
                label={active.requiresReason ? 'Reason / remarks' : 'Remarks (optional)'}
                isRequired={active.requiresReason}
                value={reason}
                onChange={setReason}
                rows={4}
                maxLength={4000}
                hint={active.key === 'request_changes' ? 'Tell the department exactly what to correct or attach.' : undefined}
              />
              {active.requiresReference ? (
                <Input
                  label="Decision / agreement reference"
                  isRequired
                  value={reference}
                  onChange={setReference}
                  placeholder="e.g. Order No. / File No. / MoU reference"
                />
              ) : null}
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" size="small" onClick={() => setActive(null)}>
                Cancel
              </Button>
              <Button
                variant={active.tone === 'danger' ? 'danger' : 'primary'}
                size="small"
                disabled={isSaving || (Boolean(active.requiresReason) && !reason.trim()) || (Boolean(active.requiresReference) && !reference.trim())}
                onClick={() => void confirm()}
              >
                {isSaving ? 'Saving…' : `Confirm: ${active.label}`}
              </Button>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
