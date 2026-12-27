'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner, MetadataGrid} from '@/components/ui/common';
import {formatINR} from '@/lib/format';
import {reviewFinancialAction, reviewObservationAction, reviewProgressAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

type Decision = 'ACCEPTED' | 'RETURNED' | 'FLAGGED';
const DECISION_COPY: Record<Decision, {label: string; title: string; variant: 'primary' | 'secondary' | 'danger'; needsComment: boolean}> = {
  ACCEPTED: {label: 'Accept', title: 'Accept this report', variant: 'primary', needsComment: false},
  RETURNED: {label: 'Return', title: 'Return for correction', variant: 'secondary', needsComment: true},
  FLAGGED: {label: 'Flag', title: 'Flag a discrepancy', variant: 'danger', needsComment: true},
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
    <Modal size="md" isOpen onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <ModalHeader title={copy.title} description={context} />
      <ModalBody className="flex flex-col gap-4">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Textarea
          className="w-full"
          label={copy.needsComment ? 'What must be corrected / why' : 'Review remarks'}
          value={comment}
          onChange={setComment}
          rows={4}
          isRequired={copy.needsComment}
          hint="Shared with the submitting organization and kept in the audit trail."
        />
      </ModalBody>
      <ModalFooter>
        <Button variant="ghost" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={copy.variant}
          size="small"
          disabled={isPending || (copy.needsComment && !comment.trim())}
          onClick={() => onSubmit(comment)}
        >
          {isPending ? 'Saving…' : copy.label}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export function ProgressReviewButtons({updateId, context}: {updateId: string; context: string}) {
  const {run, isPending, error} = useActionRunner();
  const [decision, setDecision] = useState<Decision | null>(null);
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size="small" variant="primary" onClick={() => setDecision('ACCEPTED')}>
        Accept
      </Button>
      <Button size="small" variant="secondary" onClick={() => setDecision('RETURNED')}>
        Return
      </Button>
      <Button size="small" variant="ghost" onClick={() => setDecision('FLAGGED')}>
        Flag
      </Button>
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
    </div>
  );
}

export function ObservationReviewButtons({observationId, context}: {observationId: string; context: string}) {
  const {run, isPending, error} = useActionRunner();
  const [decision, setDecision] = useState<Decision | null>(null);
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size="small" variant="primary" onClick={() => setDecision('ACCEPTED')}>
        Accept
      </Button>
      <Button size="small" variant="secondary" onClick={() => setDecision('RETURNED')}>
        Return
      </Button>
      <Button size="small" variant="ghost" onClick={() => setDecision('FLAGGED')}>
        Flag
      </Button>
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
    </div>
  );
}

export function FinancialReviewButtons({
  reportId,
  context,
  reported,
  released,
}: {
  reportId: string;
  context: string;
  reported: string | null;
  released: string | null;
}) {
  const {run, isPending, error, fieldErrors} = useActionRunner();
  const [mode, setMode] = useState<'VERIFIED' | 'RETURNED' | null>(null);
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [comment, setComment] = useState('');
  const close = () => {
    setMode(null);
    setAmount(undefined);
    setComment('');
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      <Button size="small" variant="primary" onClick={() => setMode('VERIFIED')}>
        Verify
      </Button>
      <Button size="small" variant="secondary" onClick={() => setMode('RETURNED')}>
        Return
      </Button>
      <Modal size="md" isOpen={mode !== null} onOpenChange={(o) => (!o ? close() : undefined)}>
        {mode ? (
          <>
            <ModalHeader title={mode === 'VERIFIED' ? 'Verify expenditure' : 'Return financial report'} description={context} />
            <ModalBody className="flex flex-col gap-4">
              {error ? <AlertBanner tone="danger" title={error} /> : null}
              <MetadataGrid
                className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-2"
                items={[
                  {label: 'Funds released (as reported)', value: formatINR(released)},
                  {label: 'Expenditure reported', value: formatINR(reported)},
                ]}
              />
              {mode === 'VERIFIED' ? (
                <>
                  <NumberField
                    className="w-full"
                    label="Expenditure verified (₹)"
                    hint="Enter only the amount checked against bills, measurement books or site evidence. Cannot exceed the reported amount."
                    value={amount}
                    onChange={(v) => setAmount(Number.isFinite(v) ? v : undefined)}
                    minValue={0}
                    maxValue={reported ? Number(reported) : undefined}
                    isRequired
                  />
                  {fieldErrors.expenditureVerified ? (
                    <p className="text-caption-1-regular text-text-error-primary">{fieldErrors.expenditureVerified}</p>
                  ) : null}
                  <p className="text-caption-1-regular text-text-tertiary">
                    The portal records verification only. It does not transfer or hold any funds.
                  </p>
                </>
              ) : null}
              <Textarea
                className="w-full"
                label={mode === 'VERIFIED' ? 'Verification notes' : 'What must be corrected'}
                value={comment}
                onChange={setComment}
                rows={3}
                isRequired={mode === 'RETURNED'}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" size="small" onClick={close}>
                Cancel
              </Button>
              <Button
                variant={mode === 'VERIFIED' ? 'primary' : 'secondary'}
                size="small"
                disabled={isPending || (mode === 'VERIFIED' ? amount === undefined : !comment.trim())}
                onClick={async () => {
                  const res = await run(() =>
                    reviewFinancialAction({
                      reportId,
                      decision: mode,
                      expenditureVerified: mode === 'VERIFIED' ? amount ?? null : null,
                      comment,
                    }),
                  );
                  if (res.ok) close();
                }}
              >
                {isPending ? 'Saving…' : mode === 'VERIFIED' ? 'Record verification' : 'Return report'}
              </Button>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
