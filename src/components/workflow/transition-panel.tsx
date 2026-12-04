'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {useToast} from '@astryxdesign/core/Toast';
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

/**
 * Workflow actions available to the signed-in role for the current status.
 * The list is computed on the server (availableTransitions) and every click is re-validated there.
 */
export function TransitionPanel({projectId, transitions, emptyText}: {projectId: string; transitions: TransitionOption[]; emptyText?: string}) {
  const router = useRouter();
  const showToast = useToast();
  const [active, setActive] = useState<TransitionOption | null>(null);
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (transitions.length === 0) {
    return <Text type="supporting">{emptyText ?? 'No workflow action is available to your role at this stage.'}</Text>;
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
    showToast({body: `${active.label}: project is now “${active.toLabel}”.`});
    setActive(null);
    router.refresh();
  };

  return (
    <>
      <HStack gap={2} wrap="wrap">
        {transitions.map((t) => (
          <Button
            key={t.key}
            label={t.label}
            variant={t.tone === 'danger' ? 'destructive' : t.tone === 'primary' ? 'primary' : 'secondary'}
            isDisabled={Boolean(t.blockedReason)}
            tooltip={t.blockedReason ?? undefined}
            onClick={() => open(t)}
          />
        ))}
      </HStack>
      {transitions.some((t) => t.blockedReason) ? (
        <VStack gap={1}>
          {transitions
            .filter((t) => t.blockedReason)
            .map((t) => (
              <Text key={t.key} type="supporting" size="sm">
                {t.label}: {t.blockedReason}
              </Text>
            ))}
        </VStack>
      ) : null}
      <Dialog isOpen={active !== null} onOpenChange={(o) => (o ? undefined : setActive(null))} width={560} purpose="form" padding={5}>
        {active ? (
          <VStack gap={4}>
            <DialogHeader title={active.label} subtitle={`The project will move to “${active.toLabel}”. This is recorded in the audit trail.`} onOpenChange={(o) => (o ? undefined : setActive(null))} />
            {DECISION_KEYS.includes(active.key) ? (
              <Banner
                status="info"
                title="Formal decision"
                description="Record only a decision taken by the competent authority. Enter the order / file reference exactly as issued."
              />
            ) : null}
            {error ? <Banner status="error" title={error} /> : null}
            <TextArea
              label={active.requiresReason ? 'Reason / remarks' : 'Remarks'}
              isRequired={active.requiresReason}
              isOptional={!active.requiresReason}
              value={reason}
              onChange={setReason}
              rows={4}
              maxLength={4000}
              description={active.key === 'request_changes' ? 'Tell the department exactly what to correct or attach.' : undefined}
            />
            {active.requiresReference ? (
              <TextInput label="Decision / agreement reference" isRequired value={reference} onChange={setReference} placeholder="e.g. Order No. / File No. / MoU reference" />
            ) : null}
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={() => setActive(null)} />
              <Button
                label={`Confirm: ${active.label}`}
                variant={active.tone === 'danger' ? 'destructive' : 'primary'}
                isLoading={isSaving}
                isDisabled={(active.requiresReason && !reason.trim()) || (active.requiresReference && !reference.trim())}
                onClick={() => void confirm()}
              />
            </HStack>
          </VStack>
        ) : null}
      </Dialog>
    </>
  );
}
