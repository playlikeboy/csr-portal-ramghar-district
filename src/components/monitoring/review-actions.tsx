'use client';

import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {TextArea} from '@astryxdesign/core/TextArea';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {formatINR} from '@/lib/format';
import {reviewFinancialAction, reviewObservationAction, reviewProgressAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

type Decision = 'ACCEPTED' | 'RETURNED' | 'FLAGGED';
const DECISION_COPY: Record<Decision, {label: string; title: string; variant: 'primary' | 'secondary' | 'destructive'; needsComment: boolean}> = {
  ACCEPTED: {label: 'Accept', title: 'Accept this report', variant: 'primary', needsComment: false},
  RETURNED: {label: 'Return', title: 'Return for correction', variant: 'secondary', needsComment: true},
  FLAGGED: {label: 'Flag', title: 'Flag a discrepancy', variant: 'destructive', needsComment: true},
};

function DecisionDialog({
  decision,
  context,
  onClose,
  onSubmit,
  isPending,
  error,
}: {
  decision: Decision;
  context: string;
  onClose: () => void;
  onSubmit: (comment: string) => void;
  isPending: boolean;
  error: string | null;
}) {
  const [comment, setComment] = useState('');
  const copy = DECISION_COPY[decision];
  return (
    <Dialog isOpen onOpenChange={(o) => (o ? undefined : onClose())} width={520} purpose="form" padding={5}>
      <VStack gap={4}>
        <DialogHeader title={copy.title} subtitle={context} onOpenChange={(o) => (o ? undefined : onClose())} />
        {error ? <Banner status="error" title={error} /> : null}
        <TextArea
          label={copy.needsComment ? 'What must be corrected / why' : 'Review remarks'}
          value={comment}
          onChange={setComment}
          rows={4}
          isRequired={copy.needsComment}
          isOptional={!copy.needsComment}
          description="Shared with the submitting organization and kept in the audit trail."
        />
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button label={copy.label} variant={copy.variant} isLoading={isPending} isDisabled={copy.needsComment && !comment.trim()} onClick={() => onSubmit(comment)} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

/** Accept / return / flag a progress update. */
export function ProgressReviewButtons({updateId, context}: {updateId: string; context: string}) {
  const {run, isPending, error} = useActionRunner();
  const [decision, setDecision] = useState<Decision | null>(null);
  return (
    <HStack gap={1} wrap="wrap">
      <Button size="sm" variant="primary" label="Accept" onClick={() => setDecision('ACCEPTED')} />
      <Button size="sm" label="Return" onClick={() => setDecision('RETURNED')} />
      <Button size="sm" variant="ghost" label="Flag" onClick={() => setDecision('FLAGGED')} />
      {decision ? (
        <DecisionDialog
          decision={decision}
          context={context}
          isPending={isPending}
          error={error}
          onClose={() => setDecision(null)}
          onSubmit={async (comment) => {
            const res = await run(() => reviewProgressAction({updateId, decision, comment}));
            if (res.ok) setDecision(null);
          }}
        />
      ) : null}
    </HStack>
  );
}

/** Accept / return / flag an impact observation. */
export function ObservationReviewButtons({observationId, context}: {observationId: string; context: string}) {
  const {run, isPending, error} = useActionRunner();
  const [decision, setDecision] = useState<Decision | null>(null);
  return (
    <HStack gap={1} wrap="wrap">
      <Button size="sm" variant="primary" label="Accept" onClick={() => setDecision('ACCEPTED')} />
      <Button size="sm" label="Return" onClick={() => setDecision('RETURNED')} />
      <Button size="sm" variant="ghost" label="Flag" onClick={() => setDecision('FLAGGED')} />
      {decision ? (
        <DecisionDialog
          decision={decision}
          context={context}
          isPending={isPending}
          error={error}
          onClose={() => setDecision(null)}
          onSubmit={async (comment) => {
            const res = await run(() => reviewObservationAction({observationId, decision, comment}));
            if (res.ok) setDecision(null);
          }}
        />
      ) : null}
    </HStack>
  );
}

/**
 * Verify / return a financial report. The reviewer types the verified amount — it is never pre-filled
 * from the reported figure, so verification is a deliberate act.
 */
export function FinancialReviewButtons({reportId, context, reported, released}: {reportId: string; context: string; reported: string | null; released: string | null}) {
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [mode, setMode] = useState<'VERIFIED' | 'RETURNED' | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const close = () => {
    setMode(null);
    setAmount(null);
    setComment('');
  };
  return (
    <HStack gap={1} wrap="wrap">
      <Button size="sm" variant="primary" label="Verify" onClick={() => setMode('VERIFIED')} />
      <Button size="sm" label="Return" onClick={() => setMode('RETURNED')} />
      {mode ? (
        <Dialog isOpen onOpenChange={(o) => (o ? undefined : close())} width={560} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title={mode === 'VERIFIED' ? 'Verify expenditure' : 'Return financial report'} subtitle={context} onOpenChange={(o) => (o ? undefined : close())} />
            {error ? <Banner status="error" title={error} /> : null}
            <MetadataList columns={2}>
              <MetadataListItem label="Funds released (as reported)">{formatINR(released)}</MetadataListItem>
              <MetadataListItem label="Expenditure reported">{formatINR(reported)}</MetadataListItem>
            </MetadataList>
            {mode === 'VERIFIED' ? (
              <>
                <NumberInput
                  label="Expenditure verified (₹)"
                  description="Enter only the amount you have checked against bills, measurement books or site evidence. Cannot exceed the reported amount."
                  value={amount}
                  onChange={setAmount}
                  min={0}
                  max={reported ? Number(reported) : undefined}
                  isRequired
                  status={fieldStatus('expenditureVerified')}
                />
                <Text type="supporting" size="sm">
                  The portal records verification only. It does not transfer or hold any funds.
                </Text>
              </>
            ) : null}
            <TextArea label={mode === 'VERIFIED' ? 'Verification notes' : 'What must be corrected'} value={comment} onChange={setComment} rows={3} isRequired={mode === 'RETURNED'} isOptional={mode === 'VERIFIED'} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={close} />
              <Button
                label={mode === 'VERIFIED' ? 'Record verification' : 'Return report'}
                variant={mode === 'VERIFIED' ? 'primary' : 'secondary'}
                isLoading={isPending}
                isDisabled={mode === 'VERIFIED' ? amount === null : !comment.trim()}
                onClick={async () => {
                  const res = await run(() => reviewFinancialAction({reportId, decision: mode, expenditureVerified: mode === 'VERIFIED' ? amount : null, comment}));
                  if (res.ok) close();
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      ) : null}
    </HStack>
  );
}
